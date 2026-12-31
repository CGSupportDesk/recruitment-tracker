import base64
import binascii
import csv
import hashlib
import heapq
import json
import asyncio
import logging
import os
import shutil
from contextlib import asynccontextmanager
from io import BytesIO, StringIO
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from time import monotonic
from urllib.parse import parse_qs
from uuid import UUID, uuid4

import jwt
from fastapi import Depends, FastAPI, File, Form, HTTPException, Query, Request, Response, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from redis.asyncio import Redis
from sqlalchemy import and_, func, or_, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import load_only, selectinload

from .config import get_settings
from .db import get_db, session_factory
from .middleware import JsonCompressionMiddleware
from .models import Application, AuditEvent, Candidate, CandidateEvent, ChatMessage, ChatRead, Client, ClientSubmission, Communication, Placement, RecruiterTask, Resume, Role, StaffAttendance, StaffPresence, StaffUser
from .schemas import AIAssistRequest, ApplicationAssignment, ApplicationUpdate, AttendanceApprovalBatch, AttendanceBatch, AttendanceSelfUpsert, AttendanceUpsert, CandidateProfileResponse, CandidateUpdate, ChatMessageCreate, ClientCreate, ClientSubmissionCreate, ClientSubmissionUpdate, ClientUpdate, CommunicationCreate, ExistingProfileApplicationCreate, ManualApplicationCreate, MatchExplanation, PlacementCreate, PlacementUpdate, PublicApplicationCreate, PublicResumeUpload, RoleCreate, RoleUpdate, SearchResponse, StaffLogin, StaffUserCreate, StaffUserUpdate, TaskCreate, TaskUpdate
from .services.authorization import ensure_admin, ensure_hr, restrict_candidate_or_unlinked_scope, restrict_candidate_scope, restrict_client_scope, restrict_communication_scope, restrict_role_scope, restrict_task_scope
from .services.csv_import import parse_candidate_csv
from .services.matching import explain_match
from .services.rate_limit import clear_staff_login_failures, internal_chat_rate_limit, public_career_rate_limit, record_staff_login_failure, staff_login_rate_limit
from .services.search_cache import candidate_search_cache, candidate_search_locks, invalidate_candidate_search_cache
from .services.search import candidate_search_query
from .services.storage import ALLOWED_EXTENSIONS, ResumeStorageCapacityError, remove_saved_resume, save_resume, validate_filename, validate_resume_content
from .services.presence import effective_presence_status, elapsed_active_seconds, status_after_heartbeat
from .services.passwords import hash_password, needs_rehash, verify_password
from .services.groq import assist_with_groq, local_assist
from .services.extractor import is_displayable_candidate_name, is_plausible_phone
from .worker import process_resume


@asynccontextmanager
async def lifespan(_: FastAPI):
    """Prime the database connection and search index before serving traffic.

    The Oracle Always Free VM has a small page cache. A bounded, read-only
    warm-up keeps the first real HR search from paying connection and index
    page initialization costs. It is deliberately fail-open so a temporary
    database/index issue is still reported by /ready rather than preventing
    the process from starting and exposing the normal health diagnostics.
    """
    try:
        async with session_factory()() as db:
            await db.execute(text('SELECT 1'))
            # Warm both the common ranked search and the exact no-filter page
            # used when HR first opens Smart Resume Database. The 512 MiB VM
            # can otherwise expose a several-second cold disk read to the
            # first user even though the query is fast once its pages are hot.
            for warm_query, warm_text_only in (('engineer', True), (None, False)):
                try:
                    await db.execute(text('SET LOCAL enable_seqscan = off'))
                    warm_statement = candidate_search_query(warm_query, None, None, None, limit=25, offset=0, text_only=warm_text_only).options(
                        selectinload(Candidate.resumes),
                        load_only(
                            Candidate.id, Candidate.full_name, Candidate.email, Candidate.phone,
                            Candidate.location, Candidate.skills, Candidate.experience_years,
                            Candidate.job_titles, Candidate.previous_companies, Candidate.education,
                            Candidate.certifications, Candidate.keywords, Candidate.extraction_status,
                            Candidate.extraction_review_required, Candidate.extraction_warnings,
                            Candidate.availability_status, Candidate.created_at,
                        ),
                    )
                    # Materialize the result and its select-in-loaded resume
                    # relation, matching the first real Resume Database request.
                    (await db.execute(warm_statement)).scalars().all()
                except Exception:
                    logger.warning('Candidate search warm-up skipped for query %r', warm_query, exc_info=True)
    except Exception:
        logger.warning('Candidate search database warm-up was skipped', exc_info=True)
    yield

app = FastAPI(title='truhyre Oracle API', version='1.0.0', lifespan=lifespan)
logger = logging.getLogger(__name__)
settings = get_settings()
planned_resume_volume_bytes = 50 * 1024 * 1024 * 1024
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allow_headers=['Authorization', 'Content-Type', 'Range'],
    expose_headers=['Accept-Ranges', 'Content-Range', 'Content-Length', 'Server-Timing'],
)
app.add_middleware(JsonCompressionMiddleware, minimum_size=1024, compresslevel=5)


@app.middleware('http')
async def security_headers(request: Request, call_next):
    """Apply safe baseline headers at the API boundary.

    TLS/HSTS and the frontend CSP are owned by the hosted edge. These headers
    are safe for local HTTP tests and protect API responses regardless of
    whether the request came through the edge or directly to the service.
    """
    response = await call_next(request)
    response.headers.setdefault('X-Content-Type-Options', 'nosniff')
    response.headers.setdefault('X-Frame-Options', 'DENY')
    response.headers.setdefault('Referrer-Policy', 'strict-origin-when-cross-origin')
    response.headers.setdefault('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
    return response


@app.middleware('http')
async def request_timing(request: Request, call_next):
    """Expose safe request timing and log slow API responses."""
    started = monotonic()
    response = None
    try:
        response = await call_next(request)
        return response
    except Exception:
        elapsed_ms = (monotonic() - started) * 1000
        logger.exception('API request failed method=%s path=%s duration_ms=%.1f', request.method, request.url.path, elapsed_ms)
        raise
    finally:
        elapsed_ms = (monotonic() - started) * 1000
        if response is not None:
            response.headers['Server-Timing'] = f'app;dur={elapsed_ms:.1f}'
        if elapsed_ms >= 1000:
            status_code = response.status_code if response is not None else 500
            logger.warning('Slow API request method=%s path=%s status=%s duration_ms=%.1f', request.method, request.url.path, status_code, elapsed_ms)

bearer = HTTPBearer(auto_error=False)
_candidate_search_cache = candidate_search_cache
_candidate_search_locks = candidate_search_locks
# Search pages are private and keyed by role/user scope. Candidate, resume and
# application mutations invalidate this cache after commit; a modest ten-second
# window keeps repeated dashboard/search loads fast without allowing a write to
# remain visible after the mutation path has completed.
_candidate_search_cache_ttl_seconds = 10.0


def current_claims(credentials: HTTPAuthorizationCredentials | None = Depends(bearer)) -> dict:
    if credentials is None:
        raise HTTPException(status_code=401, detail='Authentication required.')
    try:
        return jwt.decode(credentials.credentials, settings.jwt_secret, algorithms=['HS256'])
    except jwt.PyJWTError as exc:
        raise HTTPException(status_code=401, detail='Invalid or expired session.') from exc


async def _active_claims(claims: dict, db: AsyncSession | None) -> dict:
    """Reject signed tokens for deleted staff accounts or stale role claims."""
    if not isinstance(db, AsyncSession):
        # Keeps dependency-isolated route tests useful; production always supplies
        # an AsyncSession through get_db.
        return claims
    get_user = db.get
    try:
        user_id = UUID(claims['id'])
    except (KeyError, ValueError, TypeError) as exc:
        raise HTTPException(status_code=401, detail='Invalid staff session.') from exc
    user = await get_user(StaffUser, user_id)
    if user is None or user.role != claims.get('role') or (getattr(user, 'session_version', 1) or 1) != (claims.get('session_version', 1) or 1):
        raise HTTPException(status_code=401, detail='Staff account is no longer active.')
    return claims


async def require_hr(claims: dict = Depends(current_claims), db: AsyncSession = Depends(get_db)) -> dict:
    claims = await _active_claims(claims, db)
    return ensure_hr(claims)


async def require_admin(claims: dict = Depends(current_claims), db: AsyncSession = Depends(get_db)) -> dict:
    claims = await _active_claims(claims, db)
    return ensure_admin(claims)


def staff_payload(user: StaffUser) -> dict:
    return {'id': user.id, 'username': user.username, 'full_name': user.full_name, 'role': user.role, 'created_at': user.created_at, 'updated_at': user.updated_at}


def issue_staff_token(user: StaffUser) -> str:
    issued_at = datetime.now(timezone.utc)
    return jwt.encode({'id': str(user.id), 'username': user.username, 'full_name': user.full_name, 'role': user.role, 'session_version': getattr(user, 'session_version', None) or 1, 'iat': issued_at, 'exp': issued_at + timedelta(minutes=settings.jwt_expiry_minutes)}, settings.jwt_secret, algorithm='HS256')


async def write_audit(db: AsyncSession, claims: dict | None, action: str, entity_type: str, entity_id: UUID | None = None, metadata: dict | None = None) -> None:
    db.add(AuditEvent(actor_id=UUID(claims['id']) if claims and claims.get('id') else None, action=action, entity_type=entity_type, entity_id=entity_id, event_metadata=metadata or {}))


async def record_candidate_event(db: AsyncSession, candidate_id: UUID, event_type: str, payload: dict, claims: dict | None = None) -> None:
    db.add(CandidateEvent(candidate_id=candidate_id, event_type=event_type, payload=json.loads(json.dumps(payload, default=str)), created_by=UUID(claims['id']) if claims and claims.get('id') else None))


def append_extraction_warning(candidate: Candidate, warning: str) -> None:
    try:
        warnings = json.loads(candidate.extraction_warnings or '[]')
        if not isinstance(warnings, list):
            warnings = [str(warnings)]
    except (TypeError, ValueError, json.JSONDecodeError):
        warnings = [candidate.extraction_warnings] if candidate.extraction_warnings else []
    if warning not in warnings:
        warnings.append(warning)
    candidate.extraction_warnings = json.dumps(warnings)
    candidate.extraction_review_required = True


def display_extraction_warnings(value: str | None) -> str | None:
    """Return legacy warning storage in a readable, empty-safe form."""
    if not value or not value.strip():
        return None
    raw = value.strip()
    try:
        parsed = json.loads(raw)
    except (TypeError, ValueError, json.JSONDecodeError):
        return raw
    if isinstance(parsed, list):
        warnings = [item.strip() for item in parsed if isinstance(item, str) and item.strip()]
        return ' · '.join(warnings) if warnings else None
    if isinstance(parsed, str):
        return parsed.strip() or None
    return str(parsed)


def missing_core_resume_fields(profile: object) -> list[str]:
    return [
        label for label, value in (
            ('Full name', getattr(profile, 'full_name', None)),
            ('Email', getattr(profile, 'email', None)),
            ('Phone', getattr(profile, 'phone', None)),
            ('Location', getattr(profile, 'location', None)),
            ('Latest designation', getattr(profile, 'job_titles', None)),
        ) if not value
    ]


async def enqueue_resume_processing(db: AsyncSession, candidate: Candidate, storage_key: str, claims: dict | None = None) -> None:
    try:
        process_resume.delay(str(candidate.id), storage_key)
    except Exception as exc:
        logger.exception('Unable to enqueue resume processing for candidate %s', candidate.id)
        candidate.extraction_status = 'failed'
        candidate.extraction_review_required = True
        candidate.extraction_warnings = json.dumps(['Resume processing could not be queued; HR review is required.'])
        await record_candidate_event(db, candidate.id, 'resume.processing_queue_failed', {'status': 'failed', 'review_required': True}, claims)
        await write_audit(db, claims, 'resume.processing_queue_failed', 'candidate', candidate.id)
        await db.commit()
        raise HTTPException(status_code=503, detail='Resume processing is temporarily unavailable. The upload was saved for HR review.') from exc


def profile_response(candidate: Candidate) -> CandidateProfileResponse:
    response = CandidateProfileResponse.model_validate(candidate)
    response.extraction_warnings = display_extraction_warnings(response.extraction_warnings)
    if not is_plausible_phone(response.phone):
        response.phone = None
        response.extraction_review_required = True
    if not is_displayable_candidate_name(response.full_name):
        response.full_name = None
        # A legacy or incomplete extraction can be hidden from identity fields
        # without being flagged in the stored row. Never present that profile
        # as clean: HR must review it before relying on the extracted data.
        response.extraction_review_required = True
    resume = candidate.resumes[0] if candidate.resumes else None
    response.resume_id = resume.id if resume else None
    response.resume_filename = resume.original_filename if resume else None
    response.resume_mime_type = resume.mime_type if resume else None
    if resume:
        missing_fields = missing_core_resume_fields(response)
        if missing_fields:
            response.extraction_review_required = True
            missing_warning = f"Missing structured fields: {', '.join(missing_fields)}. HR review is required."
            response.extraction_warnings = f'{response.extraction_warnings} · {missing_warning}' if response.extraction_warnings else missing_warning
    return response


def read_file_range(path: Path, start: int, end: int) -> bytes:
    with path.open('rb') as handle:
        handle.seek(start)
        return handle.read(end - start + 1)


def parse_byte_range(value: str, size: int) -> tuple[int, int] | None:
    if not value.startswith('bytes=') or ',' in value:
        return None
    bounds = value[6:].strip().split('-', 1)
    if len(bounds) != 2:
        return None
    try:
        if bounds[0] == '':
            suffix_length = int(bounds[1])
            if suffix_length <= 0:
                return None
            return max(size - suffix_length, 0), size - 1
        start = int(bounds[0])
        end = int(bounds[1]) if bounds[1] else size - 1
    except ValueError:
        return None
    if start < 0 or start >= size or end < start:
        return None
    return start, min(end, size - 1)


async def get_visible_candidate(candidate_id: UUID, claims: dict, db: AsyncSession) -> Candidate | None:
    statement = restrict_candidate_scope(select(Candidate).options(selectinload(Candidate.resumes)).where(Candidate.id == candidate_id), claims)
    return await db.scalar(statement)


async def choose_available_recruiter(db: AsyncSession) -> StaffUser:
    executives = list((await db.execute(select(StaffUser).where(StaffUser.role == 'hr_executive'))).scalars().all())
    if not executives:
        raise HTTPException(status_code=409, detail='No HR Executives are available for assignment.')
    today = datetime.now(timezone.utc).date()
    attendance_rows = list((await db.execute(select(StaffAttendance).where(StaffAttendance.user_id.in_([user.id for user in executives]), StaffAttendance.attendance_date == today, StaffAttendance.approval_status == 'approved'))).scalars().all())
    attendance = {row.user_id: row.status for row in attendance_rows}
    available = [user for user in executives if attendance.get(user.id) in {'Present', 'Half day - first half', 'Half day - second half'}]
    if not available:
        raise HTTPException(status_code=409, detail='No available HR Executive is marked present today.')
    counts = dict((await db.execute(select(Application.assigned_to, func.count(Application.id)).where(Application.assigned_to.in_([user.id for user in available]), Application.status.not_in(['Rejected', 'Selected'])).group_by(Application.assigned_to))).all())
    return min(available, key=lambda user: counts.get(user.id, 0))


async def collect_match_recommendations(db: AsyncSession, role: Role, maximum: int) -> list[MatchExplanation]:
    """Stream completed profiles and retain only the highest-scoring matches."""
    stream = await db.stream_scalars(select(Candidate).where(Candidate.extraction_status == 'complete'))
    ranked: list[tuple[float, int, MatchExplanation]] = []
    sequence = 0
    try:
        async for candidate in stream:
            match = explain_match(candidate, role)
            explanation = MatchExplanation(
                candidate_id=candidate.id,
                candidate_name=candidate.full_name if is_displayable_candidate_name(candidate.full_name) else None,
                score=match.score,
                components=match.components,
                matched_skills=match.matched_skills,
                missing_skills=match.missing_skills,
                reasons=match.reasons,
                availability=candidate.availability_status,
            )
            entry = (explanation.score, sequence, explanation)
            if len(ranked) < maximum:
                heapq.heappush(ranked, entry)
            elif (entry[0], entry[1]) > (ranked[0][0], ranked[0][1]):
                heapq.heapreplace(ranked, entry)
            sequence += 1
    finally:
        await stream.close()
    return [entry[2] for entry in sorted(ranked, key=lambda item: (item[0], item[1]), reverse=True)]


def serialize_application(application: Application, candidate: Candidate, role: Role | None = None, assignee: StaffUser | None = None) -> dict[str, object]:
    resume = candidate.resumes[0] if candidate.resumes else None
    return {
        'id': application.id,
        'candidate_id': candidate.id,
        'candidate_name': candidate.full_name if is_displayable_candidate_name(candidate.full_name) else None,
        'candidate_email': candidate.email,
        'candidate_phone': candidate.phone,
        'role_id': application.role_id,
        'role_title': role.title if role else None,
        'source': application.source,
        'status': application.status,
        'assigned_to': application.assigned_to,
        'assigned_name': assignee.full_name if assignee else None,
        'date_shared': application.shared_date,
        'interview_date': application.interview_date,
        'interview_comments': application.interview_comments,
        'created_at': application.created_at,
        'updated_at': application.updated_at,
        # Resume binaries remain private; the client receives only metadata and
        # uses the authenticated resume content endpoint for access.
        'resume_id': resume.id if resume else None,
        'resume_filename': resume.original_filename if resume else None,
        'resume_mime_type': resume.mime_type if resume else None,
    }


async def application_candidate(db: AsyncSession, candidate_id: UUID) -> Candidate | None:
    """Load an application candidate with private resume metadata ready.

    The small fallback keeps dependency-isolated route tests compatible with
    lightweight fake sessions while production always uses AsyncSession.
    """
    if isinstance(db, AsyncSession):
        return await db.scalar(select(Candidate).options(selectinload(Candidate.resumes)).where(Candidate.id == candidate_id))
    return await db.get(Candidate, candidate_id)


@app.get('/health')
async def health() -> dict[str, str]:
    return {'status': 'ok', 'service': 'truhyre-oracle-api'}


@app.get('/ready')
async def readiness() -> JSONResponse:
    """Check dependencies without exposing connection details or requiring auth."""
    checks: dict[str, str] = {'database': 'unknown', 'migrations': 'unknown', 'redis': 'unknown'}
    if settings.require_resume_storage_ready:
        try:
            storage_root = Path(settings.resume_storage_root).resolve()
            usage = shutil.disk_usage(storage_root)
            storage_available = storage_root.is_dir() and os.access(storage_root, os.W_OK)
            checks['resume_storage'] = 'ok' if storage_available and usage.free >= settings.min_resume_free_bytes else 'unavailable'
            checks['resume_storage_capacity'] = 'ok' if storage_available and usage.total >= settings.min_resume_total_bytes else 'unavailable'
        except (OSError, ValueError):
            checks['resume_storage'] = 'unavailable'
            checks['resume_storage_capacity'] = 'unavailable'

    async def check_database() -> None:
        async with session_factory()() as db:
            await db.execute(select(1))
            checks['database'] = 'ok'
            await db.execute(text('select 1 from public.schema_migrations limit 1'))
            checks['migrations'] = 'ok'

    try:
        await asyncio.wait_for(check_database(), timeout=settings.readiness_timeout_seconds)
    except Exception:
        if checks['database'] == 'unknown':
            checks['database'] = 'unavailable'
        if checks['migrations'] == 'unknown':
            checks['migrations'] = 'unavailable'
    redis = Redis.from_url(settings.redis_url, decode_responses=True)
    try:
        await asyncio.wait_for(redis.ping(), timeout=settings.readiness_timeout_seconds)
        checks['redis'] = 'ok'
    except Exception:
        checks['redis'] = 'unavailable'
    finally:
        await redis.aclose()
    if all(value == 'ok' for value in checks.values()):
        return JSONResponse(status_code=200, content={'status': 'ready', 'checks': checks})
    return JSONResponse(status_code=503, content={'status': 'not_ready', 'checks': checks})


@app.get('/api/health')
async def api_health() -> dict[str, str | bool]:
    return {'configured': True, 'provider': 'oracle'}


@app.post('/api/auth/login')
async def staff_login(request: Request, payload: StaffLogin, _: None = Depends(staff_login_rate_limit), db: AsyncSession = Depends(get_db)) -> dict:
    user = await db.scalar(select(StaffUser).where(func.lower(StaffUser.username) == payload.username.strip().lower()))
    if user is None or not verify_password(payload.password, user.password_hash):
        await record_staff_login_failure(request, payload.username)
        raise HTTPException(status_code=401, detail='Invalid username or password.')
    await clear_staff_login_failures(request, payload.username)
    if needs_rehash(user.password_hash):
        user.password_hash = hash_password(payload.password)
        await db.commit()
        # Commit can expire ORM state in alternate session configurations;
        # refresh before serializing so async attribute loading never escapes
        # the greenlet context.
        await db.refresh(user)
    return {'token': issue_staff_token(user), 'profile': staff_payload(user)}


@app.get('/api/auth/me')
async def staff_me(claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict:
    user = await db.get(StaffUser, UUID(claims['id']))
    if user is None: raise HTTPException(status_code=401, detail='Staff account not found.')
    return {'profile': staff_payload(user)}


@app.get('/api/users')
async def list_staff_users(team: int | None = None, limit: int = Query(default=500, ge=1, le=1000), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict:
    if team == 1:
        if claims.get('role') == 'hr_executive':
            raise HTTPException(status_code=403, detail='HR Lead access required.')
    elif claims.get('role') != 'admin':
        raise HTTPException(status_code=403, detail='Admin access required.')
    statement = select(StaffUser).order_by(StaffUser.created_at.asc())
    if team == 1: statement = statement.where(StaffUser.role.in_(['hr_lead', 'hr_executive']))
    statement = statement.limit(limit)
    return {'users': [staff_payload(user) for user in (await db.execute(statement)).scalars().all()]}


@app.post('/api/users')
async def create_staff_user(payload: StaffUserCreate, claims: dict = Depends(require_admin), db: AsyncSession = Depends(get_db)) -> dict:
    username = payload.username.strip().lower()
    full_name = payload.full_name.strip()
    if not username or not all(char.isalnum() or char in '._-' for char in username): raise HTTPException(status_code=400, detail='Invalid username.')
    if not full_name: raise HTTPException(status_code=400, detail='Full name is required.')
    if await db.scalar(select(StaffUser).where(func.lower(StaffUser.username) == username)) is not None: raise HTTPException(status_code=409, detail='That username is already in use.')
    user = StaffUser(username=username, full_name=full_name, password_hash=hash_password(payload.password), role=payload.role)
    db.add(user)
    try:
        # The database unique index is the final authority, protecting against
        # two admins creating the same username between the pre-check and flush.
        await db.flush()
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(status_code=409, detail='That username is already in use.') from exc
    await write_audit(db, claims, 'user.created', 'staff_user', user.id, {'role': user.role}); await db.commit(); await db.refresh(user)
    return {'user': staff_payload(user)}


@app.patch('/api/users/{user_id}')
async def update_staff_user(user_id: UUID, payload: StaffUserUpdate, claims: dict = Depends(require_admin), db: AsyncSession = Depends(get_db)) -> dict:
    user = await db.get(StaffUser, user_id)
    if user is None: raise HTTPException(status_code=404, detail='User not found.')
    fields = payload.model_dump(exclude_unset=True)
    if not fields:
        raise HTTPException(status_code=400, detail='At least one user field is required.')
    if 'username' in fields:
        username = (fields['username'] or '').strip().lower()
        if not username or not all(char.isalnum() or char in '._-' for char in username):
            raise HTTPException(status_code=400, detail='Invalid username.')
        if await db.scalar(select(StaffUser).where(func.lower(StaffUser.username) == username, StaffUser.id != user_id)) is not None:
            raise HTTPException(status_code=409, detail='That username is already in use.')
        fields['username'] = username
    if 'full_name' in fields:
        full_name = (fields['full_name'] or '').strip()
        if not full_name:
            raise HTTPException(status_code=400, detail='Full name is required.')
        fields['full_name'] = full_name
    if 'role' in fields and fields['role'] is None:
        raise HTTPException(status_code=400, detail='Access level is required.')
    if user_id == UUID(claims['id']) and fields.get('role') not in (None, 'admin'):
        raise HTTPException(status_code=400, detail='You cannot remove your own Admin access.')
    if user.role == 'admin' and fields.get('role') and fields['role'] != 'admin':
        admin_count = await db.scalar(select(func.count()).select_from(StaffUser).where(StaffUser.role == 'admin')) or 0
        if admin_count <= 1:
            raise HTTPException(status_code=400, detail='At least one admin account must remain.')
    changed_fields = []
    if 'username' in fields:
        user.username = fields['username']; changed_fields.append('username')
    if 'full_name' in fields:
        user.full_name = fields['full_name']; changed_fields.append('full_name')
    if 'role' in fields:
        user.role = fields['role']; changed_fields.append('role')
    if 'password' in fields:
        user.password_hash = hash_password(fields['password'])
        changed_fields.append('password')
    user.session_version = (user.session_version or 1) + 1
    try:
        await db.flush()
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(status_code=409, detail='That username is already in use.') from exc
    await write_audit(db, claims, 'user.updated', 'staff_user', user.id, {'fields': [field for field in changed_fields if field != 'password'], 'password_updated': 'password' in changed_fields}); await db.commit(); await db.refresh(user)
    return {'user': staff_payload(user)}


@app.delete('/api/users/{user_id}')
async def delete_staff_user(user_id: UUID, claims: dict = Depends(require_admin), db: AsyncSession = Depends(get_db)) -> dict:
    if str(user_id) == claims.get('id'): raise HTTPException(status_code=400, detail='You cannot delete the account you are currently using.')
    user = await db.get(StaffUser, user_id)
    if user is None: raise HTTPException(status_code=404, detail='User not found.')
    if user.role == 'admin' and (await db.scalar(select(func.count()).select_from(StaffUser).where(StaffUser.role == 'admin')) or 0) <= 1: raise HTTPException(status_code=400, detail='At least one admin account must remain.')
    ownership_checks = (
        select(func.count()).select_from(Candidate).where(Candidate.owner_id == user_id),
        select(func.count()).select_from(Application).where(Application.assigned_to == user_id),
        select(func.count()).select_from(RecruiterTask).where(RecruiterTask.assignee_id == user_id),
        select(func.count()).select_from(StaffAttendance).where(StaffAttendance.user_id == user_id),
    )
    for statement in ownership_checks:
        if (await db.scalar(statement) or 0) > 0:
            raise HTTPException(status_code=409, detail='Reassign the user’s candidates, applications and tasks, or preserve attendance history, before deleting this account.')
    await db.delete(user); await write_audit(db, claims, 'user.deleted', 'staff_user', user_id, {'role': user.role}); await db.commit()
    return {'deleted': str(user_id)}


@app.get('/api/v1/audit-events')
async def list_audit_events(limit: int = Query(default=100, ge=1, le=500), _: dict = Depends(require_admin), db: AsyncSession = Depends(get_db)) -> list[dict]:
    events = list((await db.execute(select(AuditEvent).order_by(AuditEvent.created_at.desc()).limit(limit))).scalars().all())
    return [{'id': event.id, 'actor_id': event.actor_id, 'action': event.action, 'entity_type': event.entity_type, 'entity_id': event.entity_id, 'metadata': event.event_metadata, 'created_at': event.created_at} for event in events]


@app.get('/api/v1/retention/audit')
async def retention_audit(_: dict = Depends(require_admin), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    """Report potentially stale candidate data without deleting or anonymizing anything."""
    cutoff = datetime.now(timezone.utc) - timedelta(days=settings.candidate_retention_days)
    event_latest = select(CandidateEvent.candidate_id, func.max(CandidateEvent.created_at).label('last_event_at')).group_by(CandidateEvent.candidate_id).subquery()
    application_latest = select(Application.candidate_id, func.max(Application.updated_at).label('last_application_at')).group_by(Application.candidate_id).subquery()
    communication_latest = select(Communication.candidate_id, func.max(Communication.contact_at).label('last_contact_at')).where(Communication.candidate_id.is_not(None)).group_by(Communication.candidate_id).subquery()
    latest_activity = func.greatest(
        Candidate.updated_at,
        func.coalesce(event_latest.c.last_event_at, Candidate.updated_at),
        func.coalesce(application_latest.c.last_application_at, Candidate.updated_at),
        func.coalesce(communication_latest.c.last_contact_at, Candidate.updated_at),
    )
    retention_counts = (await db.execute(
        select(
            func.count(Candidate.id).label('candidate_count'),
            func.count(Candidate.id).filter(latest_activity < cutoff).label('stale_candidate_count'),
        )
        .outerjoin(event_latest, event_latest.c.candidate_id == Candidate.id)
        .outerjoin(application_latest, application_latest.c.candidate_id == Candidate.id)
        .outerjoin(communication_latest, communication_latest.c.candidate_id == Candidate.id)
    )).one()
    stale_activity = latest_activity.label('last_activity_at')
    stale_rows = (await db.execute(
        select(Candidate.id, Candidate.full_name, Candidate.extraction_status, stale_activity)
        .outerjoin(event_latest, event_latest.c.candidate_id == Candidate.id)
        .outerjoin(application_latest, application_latest.c.candidate_id == Candidate.id)
        .outerjoin(communication_latest, communication_latest.c.candidate_id == Candidate.id)
        .where(latest_activity < cutoff)
        .order_by(latest_activity.asc())
        .limit(100)
    )).all()
    resume_bytes = int(await db.scalar(select(func.coalesce(func.sum(Resume.size_bytes), 0))) or 0)
    try:
        storage_usage = shutil.disk_usage(Path(settings.resume_storage_root).resolve())
        storage_total_bytes: int | None = int(storage_usage.total)
        storage_free_bytes: int | None = int(storage_usage.free)
    except (OSError, ValueError):
        storage_total_bytes = None
        storage_free_bytes = None
    return {
        'retention_days': settings.candidate_retention_days,
        'cutoff_at': cutoff,
        'candidate_count': int(retention_counts.candidate_count or 0),
        'stale_candidate_count': int(retention_counts.stale_candidate_count or 0),
        'stale_candidates': [
            {
                'id': candidate_id,
                'full_name': full_name,
                'extraction_status': extraction_status,
                'last_activity_at': last_activity_at,
            }
            for candidate_id, full_name, extraction_status, last_activity_at in stale_rows
        ],
        'resume_bytes': resume_bytes,
        'storage_total_bytes': storage_total_bytes,
        'storage_free_bytes': storage_free_bytes,
        'storage_capacity_required_bytes': settings.min_resume_total_bytes or planned_resume_volume_bytes,
        'storage_capacity_compliant': storage_total_bytes is not None and storage_total_bytes >= (settings.min_resume_total_bytes or planned_resume_volume_bytes),
        'action': 'review_only',
        'deletion_enabled': False,
    }


@app.get('/api/v1/retention/audit.csv')
async def retention_audit_csv(_: dict = Depends(require_admin), db: AsyncSession = Depends(get_db)) -> Response:
    """Export the read-only retention review queue without changing candidate data."""
    audit = await retention_audit({}, db)
    output = StringIO(newline='')
    writer = csv.writer(output)
    writer.writerow(['candidate_id', 'full_name', 'extraction_status', 'last_activity_at'])
    for candidate in audit['stale_candidates']:
        writer.writerow([
            candidate['id'],
            candidate['full_name'] or '',
            candidate['extraction_status'],
            candidate['last_activity_at'].isoformat() if candidate['last_activity_at'] else '',
        ])
    return Response(
        content=output.getvalue(),
        media_type='text/csv',
        headers={'Content-Disposition': 'attachment; filename="retention-review.csv"'},
    )


@app.get('/api/v1/applications')
async def list_applications(
    status: str | None = None,
    query: str | None = Query(default=None, max_length=200),
    limit: int = Query(default=500, ge=1, le=1000),
    page: int | None = Query(default=None, ge=1, le=10000),
    page_size: int | None = Query(default=None, ge=1, le=500),
    claims: dict = Depends(require_hr),
    db: AsyncSession = Depends(get_db),
) -> dict[str, object]:
    statement = select(Application, Candidate, Role, StaffUser).options(selectinload(Candidate.resumes)).join(Candidate, Candidate.id == Application.candidate_id).outerjoin(Role, Role.id == Application.role_id).outerjoin(StaffUser, StaffUser.id == Application.assigned_to).order_by(Application.created_at.desc())
    if claims.get('role') == 'hr_executive':
        statement = statement.where(Application.assigned_to == UUID(claims['id']))
    if status:
        statement = statement.where(Application.status == status)
    query_text = query.strip() if isinstance(query, str) else ''
    search_pattern = f'%{query_text}%' if query_text else None
    if search_pattern:
        statement = statement.where(or_(
            Candidate.full_name.ilike(search_pattern),
            Candidate.email.ilike(search_pattern),
            Candidate.phone.ilike(search_pattern),
            Role.title.ilike(search_pattern),
            StaffUser.full_name.ilike(search_pattern),
        ))
    pagination_requested = page is not None or page_size is not None
    if pagination_requested:
        resolved_page = page or 1
        resolved_page_size = page_size or 100
        total_statement = select(func.count(Application.id))
        if search_pattern:
            total_statement = total_statement.join(Candidate, Candidate.id == Application.candidate_id).outerjoin(Role, Role.id == Application.role_id).outerjoin(StaffUser, StaffUser.id == Application.assigned_to).where(or_(
                Candidate.full_name.ilike(search_pattern),
                Candidate.email.ilike(search_pattern),
                Candidate.phone.ilike(search_pattern),
                Role.title.ilike(search_pattern),
                StaffUser.full_name.ilike(search_pattern),
            ))
        if claims.get('role') == 'hr_executive':
            total_statement = total_statement.where(Application.assigned_to == UUID(claims['id']))
        if status:
            total_statement = total_statement.where(Application.status == status)
        total = int(await db.scalar(total_statement) or 0)
        statement = statement.limit(resolved_page_size).offset((resolved_page - 1) * resolved_page_size)
    else:
        resolved_page = None
        resolved_page_size = None
        total = None
        statement = statement.limit(limit)
    rows = (await db.execute(statement)).all()
    response: dict[str, object] = {'applications': [serialize_application(application, candidate, role, assignee) for application, candidate, role, assignee in rows]}
    if pagination_requested:
        response.update({'total': total, 'page': resolved_page, 'page_size': resolved_page_size})
    return response


def _legacy_query_value(raw_query: str, key: str) -> str | None:
    return (parse_qs(raw_query, keep_blank_values=True).get(key) or [None])[0]


def _legacy_query_int(raw_query: str, key: str) -> int | None:
    value = _legacy_query_value(raw_query, key)
    try:
        return int(value) if value is not None and value != '' else None
    except ValueError:
        return None


@app.get('/api/v1/applications&{legacy_query:path}')
async def legacy_application_pagination_path(legacy_query: str, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    """Compatibility for one older frontend bundle that emitted '&' as the first query separator."""
    return await list_applications(
        status=_legacy_query_value(legacy_query, 'status'),
        query=_legacy_query_value(legacy_query, 'query'),
        page=_legacy_query_int(legacy_query, 'page'),
        page_size=_legacy_query_int(legacy_query, 'page_size'),
        claims=claims,
        db=db,
    )


@app.get('/api/v1/applications/{application_id}')
async def get_application(application_id: UUID, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, dict[str, object]]:
    application = await db.get(Application, application_id)
    if application is None:
        raise HTTPException(status_code=404, detail='Application not found.')
    if claims.get('role') == 'hr_executive' and application.assigned_to != UUID(claims['id']):
        raise HTTPException(status_code=403, detail='You can only view applications assigned to you.')
    candidate = await application_candidate(db, application.candidate_id)
    if candidate is None:
        raise HTTPException(status_code=404, detail='Candidate not found.')
    role = await db.get(Role, application.role_id) if application.role_id else None
    assignee = await db.get(StaffUser, application.assigned_to) if application.assigned_to else None
    return {'application': serialize_application(application, candidate, role, assignee)}


@app.post('/api/v1/applications/manual')
async def create_manual_application(payload: ManualApplicationCreate, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    role = await db.get(Role, payload.role_id)
    if role is None:
        raise HTTPException(status_code=400, detail='Role not found.')
    if claims.get('role') == 'hr_executive' and await db.scalar(restrict_role_scope(select(Role).where(Role.id == payload.role_id), claims)) is None:
        raise HTTPException(status_code=403, detail='You do not have access to this role.')
    email = str(payload.candidate_email).lower() if payload.candidate_email else None
    phone = payload.candidate_phone.strip() if payload.candidate_phone else None
    phone_normalized = ''.join(char for char in phone if char.isdigit()) if phone else None
    candidate_name = payload.candidate_name.strip()
    duplicate_filters = []
    if email:
        duplicate_filters.append(Candidate.email_normalized == email)
    if phone_normalized:
        duplicate_filters.append(Candidate.phone_normalized == phone_normalized)
    if duplicate_filters:
        candidate = await db.scalar(select(Candidate).where(or_(*duplicate_filters)))
    else:
        # Legacy/manual imports may have no contact fields. In that case, use an
        # exact normalized name match to prevent the same candidate being added
        # repeatedly for one role without guessing that two similar names are
        # the same person when contact data is available.
        candidate = await db.scalar(select(Candidate).where(func.lower(func.trim(Candidate.full_name)) == candidate_name.lower()))
    if candidate is not None:
        if claims.get('role') == 'hr_executive' and await get_visible_candidate(candidate.id, claims, db) is None:
            raise HTTPException(status_code=403, detail='This candidate is assigned to another HR Executive.')
        if await db.scalar(select(Application).where(Application.candidate_id == candidate.id, Application.role_id == role.id)) is not None:
            raise HTTPException(status_code=409, detail='This candidate has already been added for this role.')
    else:
        fingerprint = hashlib.sha256(f'manual|{payload.candidate_name.strip().lower()}|{email or ""}|{phone_normalized or ""}|{uuid4()}'.encode()).hexdigest()
        candidate = Candidate(full_name=candidate_name, email=email, email_normalized=email, phone=phone, phone_normalized=phone_normalized, extraction_status='manual_review', extraction_review_required=True, extraction_warnings='Created manually; review profile details.', resume_fingerprint=fingerprint, owner_id=UUID(claims['id']) if claims.get('role') == 'hr_executive' else None)
        db.add(candidate)
        await db.flush()
    application = Application(candidate_id=candidate.id, role_id=role.id, source='hr_lead', status=payload.status, assigned_to=UUID(claims['id']) if claims.get('role') == 'hr_executive' else None, interview_comments=payload.interview_comments, shared_date=payload.date_shared or datetime.now(timezone.utc).date())
    try:
        db.add(application)
        await db.flush()
        await record_candidate_event(db, candidate.id, 'application.created', {'application_id': application.id, 'role_id': role.id, 'source': 'hr_lead'}, claims)
        await write_audit(db, claims, 'application.created', 'application', application.id, {'source': 'hr_lead', 'role_id': str(role.id)})
        await db.commit()
        invalidate_candidate_search_cache()
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(status_code=409, detail='This candidate has already been added for this role.') from exc
    return {'application_id': application.id, 'candidate_id': candidate.id, 'status': application.status}


@app.post('/api/v1/applications/from-profile')
async def create_application_from_profile(payload: ExistingProfileApplicationCreate, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    """Attach a searchable resume profile to a role without duplicating its file."""
    role = await db.get(Role, payload.role_id)
    if role is None:
        raise HTTPException(status_code=400, detail='Role not found.')
    if claims.get('role') == 'hr_executive' and await db.scalar(restrict_role_scope(select(Role).where(Role.id == payload.role_id), claims)) is None:
        raise HTTPException(status_code=403, detail='You do not have access to this role.')

    candidate = await db.scalar(select(Candidate).options(selectinload(Candidate.resumes)).where(Candidate.id == payload.candidate_id))
    if candidate is None:
        raise HTTPException(status_code=404, detail='Candidate profile not found.')
    if not candidate.resumes:
        raise HTTPException(status_code=409, detail='This candidate has no resume attached. Upload a resume to create the profile first.')
    if claims.get('role') == 'hr_executive' and await get_visible_candidate(candidate.id, claims, db) is None:
        raise HTTPException(status_code=403, detail='This candidate is assigned to another HR Executive.')
    if await db.scalar(select(Application).where(Application.candidate_id == candidate.id, Application.role_id == payload.role_id)) is not None:
        raise HTTPException(status_code=409, detail='This candidate has already been added for this role.')

    application = Application(
        candidate_id=candidate.id,
        role_id=role.id,
        source='hr_database',
        status=payload.status,
        assigned_to=UUID(claims['id']) if claims.get('role') == 'hr_executive' else None,
        interview_comments=payload.interview_comments.strip() if payload.interview_comments and payload.interview_comments.strip() else None,
        shared_date=payload.date_shared or datetime.now(timezone.utc).date(),
    )
    try:
        db.add(application)
        await db.flush()
        await record_candidate_event(db, candidate.id, 'application.created', {'application_id': application.id, 'role_id': role.id, 'source': 'hr_database', 'resume_reused': True}, claims)
        await write_audit(db, claims, 'application.created', 'application', application.id, {'source': 'hr_database', 'role_id': str(role.id), 'resume_reused': True})
        await db.commit()
        invalidate_candidate_search_cache()
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(status_code=409, detail='This candidate has already been added for this role.') from exc
    return {'application_id': application.id, 'candidate_id': candidate.id, 'status': application.status, 'resume_status': 'existing'}


@app.patch('/api/v1/applications/{application_id}')
async def update_application(application_id: UUID, payload: ApplicationUpdate, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, dict[str, object]]:
    application = await db.get(Application, application_id)
    if application is None:
        raise HTTPException(status_code=404, detail='Application not found.')
    if claims.get('role') == 'hr_executive' and application.assigned_to != UUID(claims['id']):
        raise HTTPException(status_code=403, detail='You can only update applications assigned to you.')
    fields = payload.model_dump(exclude_unset=True)
    if 'date_shared' in fields:
        fields['shared_date'] = fields.pop('date_shared')
    if 'assigned_to' in fields:
        if claims.get('role') == 'hr_executive':
            raise HTTPException(status_code=403, detail='Use the assignment workflow to reassign applications.')
        if fields['assigned_to']:
            assignee = await db.get(StaffUser, fields['assigned_to'])
            if assignee is None or assignee.role != 'hr_executive':
                raise HTTPException(status_code=400, detail='Applications can only be assigned to an HR Executive.')
        if 'status' not in fields:
            if fields['assigned_to'] and application.status == 'New':
                fields['status'] = 'Assigned'
            elif fields['assigned_to'] is None and application.status == 'Assigned':
                fields['status'] = 'New'
    for key, value in fields.items():
        setattr(application, key, value)
    await record_candidate_event(db, application.candidate_id, 'application.updated', {'application_id': application.id, 'fields': sorted(fields)}, claims)
    await write_audit(db, claims, 'application.updated', 'application', application.id, {'fields': sorted(fields)})
    await db.commit()
    await db.refresh(application)
    candidate = await application_candidate(db, application.candidate_id)
    role = await db.get(Role, application.role_id) if application.role_id else None
    assignee = await db.get(StaffUser, application.assigned_to) if application.assigned_to else None
    return {'application': serialize_application(application, candidate, role, assignee)}


@app.post('/api/v1/applications/{application_id}/assign')
async def assign_application(application_id: UUID, payload: ApplicationAssignment, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, dict[str, object]]:
    if claims.get('role') == 'hr_executive':
        raise HTTPException(status_code=403, detail='HR Lead access required.')
    application = await db.get(Application, application_id)
    if application is None:
        raise HTTPException(status_code=404, detail='Application not found.')
    if payload.auto_assign and payload.assigned_to:
        raise HTTPException(status_code=400, detail='Choose a specific assignee or automatic assignment, not both.')
    if payload.auto_assign:
        assignee = await choose_available_recruiter(db)
    elif payload.assigned_to:
        assignee = await db.get(StaffUser, payload.assigned_to)
        if assignee is None or assignee.role != 'hr_executive':
            raise HTTPException(status_code=400, detail='Applications can only be assigned to an HR Executive.')
    else:
        application.assigned_to = None
        if application.status == 'Assigned':
            application.status = 'New'
        assignee = None
    if assignee:
        application.assigned_to = assignee.id
        if application.status == 'New':
            application.status = 'Assigned'
    await record_candidate_event(db, application.candidate_id, 'application.assigned', {'application_id': application.id, 'assigned_to': application.assigned_to, 'automatic': payload.auto_assign}, claims)
    await write_audit(db, claims, 'application.assigned', 'application', application.id, {'assigned_to': str(application.assigned_to) if application.assigned_to else None, 'automatic': payload.auto_assign})
    await db.commit()
    await db.refresh(application)
    candidate = await application_candidate(db, application.candidate_id)
    role = await db.get(Role, application.role_id) if application.role_id else None
    return {'application': serialize_application(application, candidate, role, assignee)}


@app.get('/api/v1/attendance')
async def list_attendance(attendance_date: date | None = Query(default=None, alias='date'), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, list[dict]]:
    if claims.get('role') == 'hr_executive':
        raise HTTPException(status_code=403, detail='HR Lead access required.')
    target_date = attendance_date or datetime.now(timezone.utc).date()
    statement = (
        select(StaffUser, StaffAttendance)
        .outerjoin(StaffAttendance, and_(StaffAttendance.user_id == StaffUser.id, StaffAttendance.attendance_date == target_date))
        .where(StaffUser.role.in_(['hr_lead', 'hr_executive']))
        .order_by(StaffUser.full_name.asc())
    )
    rows = []
    for user, attendance in (await db.execute(statement)).all():
        rows.append({
            'id': attendance.id if attendance else None,
            'user_id': user.id,
            'full_name': user.full_name,
            'username': user.username,
            'role': user.role,
            'attendance_date': target_date,
            'status': attendance.status if attendance else 'Absent',
            'remark': attendance.remark if attendance else None,
            'approval_status': attendance.approval_status if attendance else 'approved',
            'approval_remark': attendance.approval_remark if attendance else None,
        })
    return {'attendance': rows}


@app.post('/api/v1/attendance')
async def upsert_attendance(payload: AttendanceUpsert, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    if claims.get('role') != 'admin':
        raise HTTPException(status_code=403, detail='Only Admin may use direct attendance overrides; HR Executives self-submit and HR Leads approve.')
    if payload.status == 'Leave' and not (payload.remark or '').strip():
        raise HTTPException(status_code=400, detail='A leave remark is required.')
    member = await db.scalar(select(StaffUser).where(StaffUser.id == payload.user_id, StaffUser.role.in_(['hr_lead', 'hr_executive'])))
    if member is None:
        raise HTTPException(status_code=400, detail='Attendance can only be recorded for HR team members.')
    attendance = await db.scalar(select(StaffAttendance).where(StaffAttendance.user_id == payload.user_id, StaffAttendance.attendance_date == payload.attendance_date))
    if attendance is None:
        attendance = StaffAttendance(user_id=payload.user_id, attendance_date=payload.attendance_date, marked_by=UUID(claims['id']))
        db.add(attendance)
    attendance.status = payload.status
    attendance.remark = payload.remark.strip() if payload.remark else None
    attendance.marked_by = UUID(claims['id'])
    attendance.approval_status = 'approved'
    attendance.approved_by = UUID(claims['id'])
    attendance.approved_at = datetime.now(timezone.utc)
    attendance.approval_remark = 'Recorded by HR.'
    await db.flush()
    await write_audit(db, claims, 'attendance.upserted', 'staff_attendance', attendance.id, {'user_id': str(payload.user_id), 'date': payload.attendance_date.isoformat(), 'status': payload.status})
    await db.commit()
    await db.refresh(attendance)
    return {'attendance': {'id': attendance.id, 'user_id': attendance.user_id, 'attendance_date': attendance.attendance_date, 'status': attendance.status, 'remark': attendance.remark, 'approval_status': attendance.approval_status, 'approval_remark': attendance.approval_remark}}


@app.post('/api/v1/attendance/batch')
async def upsert_attendance_batch(payload: AttendanceBatch, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    if claims.get('role') != 'admin':
        raise HTTPException(status_code=403, detail='Only Admin may use direct attendance overrides; HR Executives self-submit and HR Leads approve.')
    user_ids = [item.user_id for item in payload.records]
    if len(user_ids) != len(set(user_ids)):
        raise HTTPException(status_code=400, detail='Attendance records must contain each team member only once.')
    members = {member.id: member for member in (await db.execute(select(StaffUser).where(StaffUser.id.in_(user_ids), StaffUser.role.in_(['hr_lead', 'hr_executive'])))).scalars().all()}
    if len(members) != len(user_ids):
        raise HTTPException(status_code=400, detail='Attendance can only be recorded for HR team members.')
    missing_leave_remark = next((item for item in payload.records if item.status == 'Leave' and not (item.remark or '').strip()), None)
    if missing_leave_remark is not None:
        raise HTTPException(status_code=400, detail='A leave remark is required for every employee marked on leave.')
    for item in payload.records:
        attendance = await db.scalar(select(StaffAttendance).where(StaffAttendance.user_id == item.user_id, StaffAttendance.attendance_date == item.attendance_date))
        if attendance is None:
            attendance = StaffAttendance(user_id=item.user_id, attendance_date=item.attendance_date, marked_by=UUID(claims['id']))
            db.add(attendance)
        attendance.status = item.status
        attendance.remark = item.remark.strip() if item.remark else None
        attendance.marked_by = UUID(claims['id'])
        attendance.approval_status = 'approved'
        attendance.approved_by = UUID(claims['id'])
        attendance.approved_at = datetime.now(timezone.utc)
        attendance.approval_remark = 'Recorded by HR.'
        await db.flush()
        await write_audit(db, claims, 'attendance.upserted', 'staff_attendance', attendance.id, {'user_id': str(item.user_id), 'date': item.attendance_date.isoformat(), 'status': item.status, 'batch': True})
    await db.commit()
    return {'saved': len(payload.records)}


def _month_bounds(year: int, month: int) -> tuple[date, date]:
    first = date(year, month, 1)
    next_month = date(year + (month == 12), 1 if month == 12 else month + 1, 1)
    return first, next_month


@app.get('/api/v1/attendance/self')
async def list_self_attendance(year: int = Query(..., ge=2020, le=2100), month: int = Query(..., ge=1, le=12), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    if claims.get('role') != 'hr_executive':
        raise HTTPException(status_code=403, detail='This calendar is for HR Executive self-marking.')
    start, end = _month_bounds(year, month)
    rows = list((await db.execute(select(StaffAttendance).where(StaffAttendance.user_id == UUID(claims['id']), StaffAttendance.attendance_date >= start, StaffAttendance.attendance_date < end).order_by(StaffAttendance.attendance_date.asc()))).scalars().all())
    return {'attendance': [{'id': row.id, 'user_id': row.user_id, 'attendance_date': row.attendance_date, 'status': row.status, 'remark': row.remark, 'approval_status': row.approval_status, 'approval_remark': row.approval_remark} for row in rows]}


@app.post('/api/v1/attendance/self')
async def upsert_self_attendance(payload: AttendanceSelfUpsert, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    if claims.get('role') != 'hr_executive':
        raise HTTPException(status_code=403, detail='Only HR Executives can self-mark attendance.')
    if payload.status == 'Leave' and not (payload.remark or '').strip():
        raise HTTPException(status_code=400, detail='A leave remark is required.')
    user_id = UUID(claims['id'])
    attendance = await db.scalar(select(StaffAttendance).where(StaffAttendance.user_id == user_id, StaffAttendance.attendance_date == payload.attendance_date).with_for_update())
    if attendance is None:
        attendance = StaffAttendance(user_id=user_id, attendance_date=payload.attendance_date, marked_by=user_id)
        db.add(attendance)
    attendance.status = payload.status
    attendance.remark = payload.remark.strip() if payload.remark else None
    attendance.marked_by = user_id
    attendance.approval_status = 'pending'
    attendance.approved_by = None
    attendance.approved_at = None
    attendance.approval_remark = None
    await db.flush()
    await write_audit(db, claims, 'attendance.self_submitted', 'staff_attendance', attendance.id, {'date': payload.attendance_date.isoformat(), 'status': payload.status})
    await db.commit()
    await db.refresh(attendance)
    return {'attendance': {'id': attendance.id, 'user_id': attendance.user_id, 'attendance_date': attendance.attendance_date, 'status': attendance.status, 'remark': attendance.remark, 'approval_status': attendance.approval_status, 'approval_remark': attendance.approval_remark}}


@app.get('/api/v1/attendance/review')
async def list_attendance_review(year: int = Query(..., ge=2020, le=2100), month: int = Query(..., ge=1, le=12), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    if claims.get('role') not in {'admin', 'hr_lead'}:
        raise HTTPException(status_code=403, detail='HR Lead access required.')
    start, end = _month_bounds(year, month)
    review_roles = ['hr_lead', 'hr_executive'] if claims.get('role') == 'admin' else ['hr_executive']
    members = list((await db.execute(select(StaffUser).where(StaffUser.role.in_(review_roles)).order_by(StaffUser.full_name.asc()))).scalars().all())
    member_ids = [member.id for member in members]
    rows = list((await db.execute(select(StaffAttendance).where(StaffAttendance.user_id.in_(member_ids), StaffAttendance.attendance_date >= start, StaffAttendance.attendance_date < end).order_by(StaffAttendance.attendance_date.asc()))).scalars().all())
    return {'members': [{'user_id': member.id, 'full_name': member.full_name, 'username': member.username, 'role': member.role} for member in members], 'attendance': [{'id': row.id, 'user_id': row.user_id, 'attendance_date': row.attendance_date, 'status': row.status, 'remark': row.remark, 'approval_status': row.approval_status, 'approval_remark': row.approval_remark} for row in rows]}


@app.post('/api/v1/attendance/approve-batch')
async def approve_attendance_batch(payload: AttendanceApprovalBatch, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    if claims.get('role') not in {'admin', 'hr_lead'}:
        raise HTTPException(status_code=403, detail='HR Lead access required.')
    seen: set[tuple[UUID, date]] = set()
    for item in payload.records:
        key = (item.user_id, item.attendance_date)
        if key in seen:
            raise HTTPException(status_code=400, detail='Attendance approval records must be unique.')
        seen.add(key)
    for item in payload.records:
        member = await db.scalar(select(StaffUser).where(StaffUser.id == item.user_id, StaffUser.role.in_(['hr_lead', 'hr_executive'])))
        if member is None:
            raise HTTPException(status_code=404, detail='Attendance team member not found.')
        if claims.get('role') == 'hr_lead' and member.role != 'hr_executive':
            raise HTTPException(status_code=403, detail='HR Leads can only approve HR Executive attendance.')
        attendance = await db.scalar(select(StaffAttendance).where(StaffAttendance.user_id == item.user_id, StaffAttendance.attendance_date == item.attendance_date).with_for_update())
        if attendance is None:
            raise HTTPException(status_code=404, detail='Attendance record not found for approval.')
        attendance.approval_status = item.approval_status
        attendance.approved_by = UUID(claims['id'])
        attendance.approved_at = datetime.now(timezone.utc)
        attendance.approval_remark = item.approval_remark.strip() if item.approval_remark else None
        await write_audit(db, claims, 'attendance.approved', 'staff_attendance', attendance.id, {'date': item.attendance_date.isoformat(), 'approval_status': item.approval_status})
    await db.commit()
    return {'saved': len(payload.records)}


def serialize_client(client: Client, include_private: bool = True) -> dict[str, object]:
    return {
        'id': client.id,
        'client_name': client.client_name,
        'onboarding_date': client.onboarding_date,
        'contact_person': client.contact_person if include_private else None,
        'contact_email': client.contact_email if include_private else None,
        'contact_phone': client.contact_phone if include_private else None,
        'client_status': client.client_status,
        'notes': client.notes if include_private else None,
        'created_at': client.created_at,
        'updated_at': client.updated_at,
    }


def career_application_token(candidate: Candidate) -> str:
    return jwt.encode(
        {
            'sub': str(candidate.id),
            'fingerprint': candidate.resume_fingerprint,
            'purpose': 'career_application',
            'exp': datetime.now(timezone.utc) + timedelta(minutes=30),
        },
        settings.jwt_secret,
        algorithm='HS256',
    )


def verify_career_application_token(payload: PublicApplicationCreate) -> dict[str, object]:
    try:
        claims = jwt.decode(payload.application_token, settings.jwt_secret, algorithms=['HS256'])
    except jwt.PyJWTError as exc:
        raise HTTPException(status_code=400, detail='The resume upload token is invalid or expired.') from exc
    if claims.get('purpose') != 'career_application' or claims.get('sub') != str(payload.candidate_id):
        raise HTTPException(status_code=400, detail='The application is not linked to this resume upload.')
    return claims


@app.get('/api/v1/clients')
async def list_clients(limit: int = Query(default=500, ge=1, le=1000), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, list[dict[str, object]]]:
    statement = restrict_client_scope(select(Client).order_by(Client.onboarding_date.desc(), Client.client_name.asc()).limit(limit), claims)
    clients = list((await db.execute(statement)).scalars().all())
    return {'clients': [serialize_client(client, claims.get('role') != 'hr_executive') for client in clients]}


@app.get('/api/v1/recruitment-data')
async def recruitment_data(limit: int = Query(default=500, ge=1, le=1000), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    """Load bounded compatibility data plus exact client roll-up counts.

    The high-volume Candidates screen uses its own paginated endpoint. Keep this
    bootstrap payload bounded for the legacy shared workspace contract, while
    calculating client totals with grouped database counts so the Clients page
    never displays totals based only on the latest payload slice.
    """
    client_statement = restrict_client_scope(select(Client).order_by(Client.onboarding_date.desc(), Client.client_name.asc()).limit(limit), claims)
    clients = list((await db.execute(client_statement)).scalars().all())
    role_statement = restrict_role_scope(select(Role, Client.client_name).outerjoin(Client, Client.id == Role.client_id).order_by(Role.received_date.desc(), Role.created_at.desc()).limit(limit), claims)
    role_rows = (await db.execute(role_statement)).all()
    application_statement = select(Application, Candidate, Role, StaffUser).join(Candidate, Candidate.id == Application.candidate_id).outerjoin(Role, Role.id == Application.role_id).outerjoin(StaffUser, StaffUser.id == Application.assigned_to).order_by(Application.created_at.desc()).limit(limit)
    if claims.get('role') == 'hr_executive':
        application_statement = application_statement.where(Application.assigned_to == UUID(claims['id']))
    applications = (await db.execute(application_statement)).all()
    role_counts_statement = restrict_role_scope(
        select(
            Role.client_id,
            func.count(Role.id).label('total_roles'),
            func.count(Role.id).filter(Role.status.in_(['Open', 'In Progress', 'On Hold'])).label('active_roles'),
        ).group_by(Role.client_id),
        claims,
    )
    role_counts = (await db.execute(role_counts_statement)).all()
    candidate_counts_statement = select(Role.client_id, func.count(Application.id).label('candidates_shared')).join(Application, Application.role_id == Role.id).group_by(Role.client_id)
    if claims.get('role') == 'hr_executive':
        candidate_counts_statement = candidate_counts_statement.where(Application.assigned_to == UUID(claims['id']))
    candidate_counts = (await db.execute(candidate_counts_statement)).all()
    client_stats: dict[str, dict[str, int]] = {
        str(client_id): {'total_roles': int(total_roles or 0), 'active_roles': int(active_roles or 0), 'candidates_shared': 0}
        for client_id, total_roles, active_roles in role_counts
        if client_id
    }
    for client_id, candidates_shared in candidate_counts:
        if client_id:
            client_stats.setdefault(str(client_id), {'total_roles': 0, 'active_roles': 0, 'candidates_shared': 0})['candidates_shared'] = int(candidates_shared or 0)
    roles = [{'id': role.id, 'client_id': role.client_id, 'job_title': role.title, 'role_received_date': role.received_date, 'budget': role.budget, 'openings': role.openings, 'experience_required': f'{role.min_experience_years}+ years' if role.min_experience_years is not None else None, 'required_skills': role.required_skills, 'job_location': role.location, 'priority': role.priority, 'role_status': role.status, 'qualifications': role.qualifications, 'job_description': role.description, 'internal_notes': role.internal_notes if claims.get('role') != 'hr_executive' else None, 'completion_date': role.completion_date, 'client_name': client_name, 'created_at': role.created_at, 'updated_at': role.created_at} for role, client_name in role_rows]
    candidates = [{'id': application.id, 'candidate_entity_id': candidate.id, 'role_id': application.role_id, 'candidate_name': (candidate.full_name if is_displayable_candidate_name(candidate.full_name) else None) or 'Name needs review', 'date_shared': application.shared_date, 'status': application.status, 'remarks': application.interview_comments, 'candidate_email': candidate.email, 'candidate_phone': candidate.phone, 'resume_url': None, 'source': application.source, 'assigned_to': application.assigned_to, 'assigned_name': assignee.full_name if assignee else None, 'interview_comments': application.interview_comments, 'interview_date': application.interview_date, 'created_at': application.created_at, 'updated_at': application.updated_at} for application, candidate, role, assignee in applications]
    return {'clients': [serialize_client(client, claims.get('role') != 'hr_executive') for client in clients], 'roles': roles, 'candidates': candidates, 'client_stats': client_stats, 'limit': limit}


@app.post('/api/v1/import/candidates')
async def import_candidates(file: UploadFile = File(...), dry_run: bool = Query(default=True), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    if claims.get('role') == 'hr_executive':
        raise HTTPException(status_code=403, detail='Only Admin or HR Lead can import candidates.')
    if not (file.filename or '').lower().endswith('.csv'):
        raise HTTPException(status_code=415, detail='Only UTF-8 CSV files are supported.')
    raw = await file.read(settings.max_resume_bytes + 1)
    if len(raw) > settings.max_resume_bytes:
        raise HTTPException(status_code=413, detail='CSV import exceeds the configured size limit.')
    try:
        rows, errors = parse_candidate_csv(raw)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    preview: list[dict[str, object]] = []
    created = 0
    duplicates = 0
    for row in rows:
        duplicate_filters = [Candidate.resume_fingerprint == row['resume_fingerprint']]
        if row['email']:
            duplicate_filters.append(Candidate.email_normalized == row['email'])
        if row['phone']:
            duplicate_filters.append(Candidate.phone_normalized == row['phone'])
        duplicate = await db.scalar(select(Candidate).where(or_(*duplicate_filters)))
        item = {'row': row['source_row'], 'full_name': row['full_name'] or None, 'email': row['email'], 'phone': row['phone'], 'duplicate': duplicate is not None}
        preview.append(item)
        if duplicate:
            duplicates += 1
            continue
        if not dry_run:
            candidate = Candidate(full_name=row['full_name'] or None, email=row['email'], email_normalized=row['email'], phone=row['phone'], phone_normalized=row['phone'], location=row['location'] or None, skills=row['skills'] or None, experience_years=row['experience_years'], job_titles=row['job_titles'] or None, previous_companies=row['previous_companies'] or None, education=row['education'] or None, certifications=row['certifications'] or None, keywords=row['keywords'] or None, extraction_status='manual_review', extraction_review_required=True, extraction_warnings='Imported from CSV; review fields before relying on this profile.', resume_fingerprint=row['resume_fingerprint'], owner_id=UUID(claims['id']) if claims.get('role') == 'hr_executive' else None)
            db.add(candidate)
            created += 1
    if not dry_run:
        await db.flush()
        await write_audit(db, claims, 'candidate.csv_imported', 'candidate', None, {'created': created, 'duplicates': duplicates, 'errors': len(errors)})
        await db.commit()
        if created:
            invalidate_candidate_search_cache()
    return {'dry_run': dry_run, 'considered': len(rows), 'created': created, 'duplicates': duplicates, 'errors': errors, 'preview': preview}


@app.post('/api/v1/clients')
async def create_client(payload: ClientCreate, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, dict[str, object]]:
    if claims.get('role') == 'hr_executive':
        raise HTTPException(status_code=403, detail='HR Lead access required.')
    client = Client(**payload.model_dump())
    db.add(client)
    await db.flush()
    await write_audit(db, claims, 'client.created', 'client', client.id)
    await db.commit()
    await db.refresh(client)
    return {'client': serialize_client(client)}


@app.patch('/api/v1/clients/{client_id}')
async def update_client(client_id: UUID, payload: ClientUpdate, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, dict[str, object]]:
    if claims.get('role') == 'hr_executive':
        raise HTTPException(status_code=403, detail='HR Lead access required.')
    client = await db.get(Client, client_id)
    if client is None:
        raise HTTPException(status_code=404, detail='Client not found.')
    fields = payload.model_dump(exclude_unset=True)
    for key, value in fields.items():
        setattr(client, key, value)
    await write_audit(db, claims, 'client.updated', 'client', client.id, {'fields': sorted(fields)})
    await db.commit()
    await db.refresh(client)
    return {'client': serialize_client(client)}


@app.delete('/api/v1/clients/{client_id}')
async def delete_client(client_id: UUID, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, str]:
    if claims.get('role') == 'hr_executive':
        raise HTTPException(status_code=403, detail='HR Lead access required.')
    client = await db.get(Client, client_id)
    if client is None:
        raise HTTPException(status_code=404, detail='Client not found.')
    linked_roles = await db.scalar(select(func.count()).select_from(Role).where(Role.client_id == client_id)) or 0
    linked_submissions = await db.scalar(select(func.count()).select_from(ClientSubmission).where(ClientSubmission.client_id == client_id)) or 0
    linked_placements = await db.scalar(select(func.count()).select_from(Placement).where(Placement.client_id == client_id)) or 0
    linked_tasks = await db.scalar(select(func.count()).select_from(RecruiterTask).where(RecruiterTask.client_id == client_id)) or 0
    linked_communications = await db.scalar(select(func.count()).select_from(Communication).where(Communication.client_id == client_id)) or 0
    if linked_roles or linked_submissions or linked_placements or linked_tasks or linked_communications:
        raise HTTPException(status_code=409, detail='A client with linked recruitment history cannot be deleted. Mark it inactive instead.')
    await db.delete(client)
    await write_audit(db, claims, 'client.deleted', 'client', client_id)
    await db.commit()
    return {'deleted': str(client_id)}


@app.get('/api/careers')
async def public_career_roles(limit: int = Query(default=100, ge=1, le=200), _: None = Depends(public_career_rate_limit), db: AsyncSession = Depends(get_db)) -> dict[str, list[dict]]:
    roles = list((await db.execute(select(Role).where(Role.status.in_(['Open', 'In Progress'])).order_by(Role.received_date.desc(), Role.created_at.desc()).limit(limit))).scalars().all())
    return {'roles': [serialize_public_role(role) for role in roles]}


def serialize_public_role(role: Role) -> dict[str, object]:
    return {
        'id': role.id,
        'job_title': role.title,
        'job_location': role.location,
        'experience_required': f'{role.min_experience_years}+ years' if role.min_experience_years is not None else None,
        'required_skills': role.required_skills,
        'qualifications': role.qualifications,
        'job_description': role.description,
        'openings': role.openings,
        'client_name': 'Confidential client',
    }


@app.post('/api/careers')
async def public_career_application(payload: PublicApplicationCreate, _: None = Depends(public_career_rate_limit), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    token_claims = verify_career_application_token(payload)
    role = await db.get(Role, payload.role_id)
    candidate = await db.get(Candidate, payload.candidate_id)
    if role is None or role.status not in {'Open', 'In Progress'}:
        raise HTTPException(status_code=400, detail='That role is no longer accepting applications.')
    if candidate is None:
        raise HTTPException(status_code=400, detail='Resume upload could not be linked to a candidate profile.')
    if token_claims.get('fingerprint') != candidate.resume_fingerprint:
        raise HTTPException(status_code=400, detail='The application is not linked to this resume upload.')
    existing_application = await db.scalar(select(Application).where(Application.candidate_id == candidate.id, Application.role_id == role.id))
    if existing_application is not None:
        raise HTTPException(status_code=409, detail='This candidate has already applied for this role.')
    incoming_email = str(payload.candidate_email).strip().lower()
    incoming_phone = payload.candidate_phone.strip()
    incoming_phone_normalized = ''.join(char for char in incoming_phone if char.isdigit()) or None
    if candidate.email_normalized or candidate.phone_normalized:
        if candidate.email_normalized and candidate.email_normalized != incoming_email:
            raise HTTPException(status_code=409, detail='This resume is already linked to another candidate identity.')
        if candidate.phone_normalized and candidate.phone_normalized != incoming_phone_normalized:
            raise HTTPException(status_code=409, detail='This resume is already linked to another candidate identity.')
    candidate.full_name = candidate.full_name or payload.candidate_name.strip()
    candidate.email = candidate.email or incoming_email
    candidate.email_normalized = candidate.email_normalized or incoming_email
    candidate.phone = candidate.phone or incoming_phone
    candidate.phone_normalized = candidate.phone_normalized or incoming_phone_normalized
    duplicate_filters = [Candidate.email_normalized == candidate.email_normalized]
    if candidate.phone_normalized:
        duplicate_filters.append(Candidate.phone_normalized == candidate.phone_normalized)
    duplicate = await db.scalar(select(Candidate).where(Candidate.id != candidate.id, or_(*duplicate_filters)))
    if duplicate is not None:
        append_extraction_warning(candidate, f'Possible duplicate candidate: {duplicate.id}')
        await record_candidate_event(db, candidate.id, 'candidate.duplicate_detected', {'possible_duplicate_id': duplicate.id, 'match_fields': ['email', 'phone']}, None)
        await write_audit(db, None, 'candidate.duplicate_detected', 'candidate', candidate.id, {'possible_duplicate_id': str(duplicate.id), 'source': 'career_portal'})
    application = Application(candidate_id=candidate.id, role_id=role.id, source='career_portal', status='New', shared_date=datetime.now(timezone.utc).date())
    try:
        db.add(application)
        await db.flush()
        await record_candidate_event(db, candidate.id, 'application.created', {'application_id': application.id, 'role_id': role.id, 'source': 'career_portal'})
        await write_audit(db, None, 'application.created', 'application', application.id, {'source': 'career_portal', 'role_id': str(role.id)})
        await db.commit()
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(status_code=409, detail='This candidate has already applied for this role.') from exc
    return {'candidate_id': candidate.id, 'status': 'received'}


@app.post('/api/careers/upload')
async def public_career_upload(payload: PublicResumeUpload, _: None = Depends(public_career_rate_limit), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    try:
        extension = validate_filename(payload.filename, payload.content_type)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    try:
        header, encoded_body = payload.data.split(',', 1)
        if not header.startswith('data:'):
            raise ValueError
        max_encoded_bytes = ((settings.max_resume_bytes + 2) // 3) * 4
        if len(encoded_body) > max_encoded_bytes:
            raise HTTPException(status_code=413, detail='Resume exceeds the configured size limit.')
        raw = base64.b64decode(encoded_body, validate=True)
    except HTTPException:
        raise
    except (ValueError, binascii.Error) as exc:
        raise HTTPException(status_code=400, detail='Invalid resume file.') from exc
    if len(raw) > settings.max_resume_bytes:
        raise HTTPException(status_code=413, detail='Resume exceeds the configured size limit.')
    try:
        validate_resume_content(raw, extension)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return await _persist_public_resume(payload.filename, payload.content_type, raw, db)


async def _persist_public_resume(filename: str, content_type: str, raw: bytes, db: AsyncSession) -> dict[str, object]:
    """Persist a validated public resume and enqueue extraction once.

    This shared path keeps the legacy data-URL endpoint compatible while also
    allowing the public portal to use multipart uploads without base64 memory
    overhead or an extra browser-side copy.
    """
    fingerprint = hashlib.sha256(raw).hexdigest()
    existing = await db.scalar(select(Candidate).where(Candidate.resume_fingerprint == fingerprint))
    if existing:
        raise HTTPException(status_code=409, detail='This resume is already in the candidate database; please contact recruitment.')
    candidate = Candidate(resume_fingerprint=fingerprint, extraction_status='queued')
    db.add(candidate)
    await db.flush()
    upload = UploadFile(file=BytesIO(raw), filename=filename, headers={'content-type': content_type})
    try:
        storage_key, _, size, mime_type = await save_resume(upload, candidate.id)
    except ResumeStorageCapacityError as exc:
        rollback = getattr(db, 'rollback', None)
        if callable(rollback):
            await rollback()
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except IntegrityError as exc:
        rollback = getattr(db, 'rollback', None)
        if callable(rollback):
            await rollback()
        remove_saved_resume(storage_key)
        raise HTTPException(status_code=409, detail='This resume is already in the candidate database.') from exc
    except Exception:
        rollback = getattr(db, 'rollback', None)
        if callable(rollback):
            await rollback()
        raise
    try:
        resume = Resume(candidate_id=candidate.id, original_filename=filename, storage_key=storage_key, mime_type=mime_type, size_bytes=size, fingerprint=fingerprint)
        db.add(resume); await db.flush(); await write_audit(db, None, 'resume.uploaded', 'resume', resume.id, {'source': 'career_portal', 'mime_type': mime_type})
        await db.commit()
    except IntegrityError as exc:
        rollback = getattr(db, 'rollback', None)
        if callable(rollback):
            await rollback()
        remove_saved_resume(storage_key)
        raise HTTPException(status_code=409, detail='This resume is already in the candidate database; please contact recruitment.') from exc
    except Exception:
        rollback = getattr(db, 'rollback', None)
        if callable(rollback):
            await rollback()
        remove_saved_resume(storage_key)
        raise
    invalidate_candidate_search_cache()
    await enqueue_resume_processing(db, candidate, storage_key)
    return {'url': f'{settings.api_public_url}/api/v1/candidates/{candidate.id}', 'candidate_id': candidate.id, 'application_token': career_application_token(candidate), 'duplicate': False}


@app.post('/api/careers/upload-multipart')
async def public_career_upload_multipart(file: UploadFile = File(...), _: None = Depends(public_career_rate_limit), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    """Accept a public resume as multipart/form-data.

    The upload is read in bounded chunks so the endpoint does not rely on a
    base64 data URL. The byte cap is enforced before validation and storage.
    """
    filename = file.filename or 'resume'
    try:
        extension = validate_filename(filename, file.content_type)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    raw = bytearray()
    while chunk := await file.read(1024 * 1024):
        raw.extend(chunk)
        if len(raw) > settings.max_resume_bytes:
            raise HTTPException(status_code=413, detail='Resume exceeds the configured size limit.')
    try:
        validate_resume_content(bytes(raw), extension)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return await _persist_public_resume(filename, file.content_type or 'application/octet-stream', bytes(raw), db)


@app.get('/api/v1/candidates/search', response_model=SearchResponse)
async def search_candidates(query: str | None = Query(default=None, max_length=200), role_id: UUID | None = None, skill: str | None = Query(default=None, max_length=120), location: str | None = Query(default=None, max_length=120), min_experience: int | None = Query(default=None, ge=0, le=80), review_required: bool | None = None, page: int = Query(default=1, ge=1, le=10000), page_size: int = Query(default=25, ge=1, le=100), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> SearchResponse:
    if not isinstance(location, str):
        location = None
    cache_key = (claims.get('role'), claims.get('id'), query or '', str(role_id or ''), skill or '', location or '', min_experience, review_required, page, page_size)
    now = monotonic()
    cached = _candidate_search_cache.get(cache_key)
    if cached and now - cached[0] < _candidate_search_cache_ttl_seconds:
        return cached[1]
    lock = _candidate_search_locks.setdefault(cache_key, asyncio.Lock())
    async with lock:
        now = monotonic()
        cached = _candidate_search_cache.get(cache_key)
        if cached and now - cached[0] < _candidate_search_cache_ttl_seconds:
            return cached[1]
        offset = (page - 1) * page_size
        role_filter = role_id
        # The Always Free VM has limited CPU. PostgreSQL's cost model prefers a
        # sequential scan for broad text matches even though the GIN/trigram
        # indexes are materially faster on this workload. Keep the planner hint
        # transaction-local so unrelated API queries retain their normal plan.
        if (query and query.strip()) or (skill and skill.strip()) or (location and location.strip()):
            await db.execute(text('SET LOCAL enable_seqscan = off'))
        text_only = bool(query and query.strip())
        search_options = (
            selectinload(Candidate.resumes),
            load_only(
                Candidate.id, Candidate.full_name, Candidate.email, Candidate.phone,
                Candidate.location, Candidate.skills, Candidate.experience_years,
                Candidate.job_titles, Candidate.previous_companies, Candidate.education,
                Candidate.certifications, Candidate.keywords, Candidate.extraction_status,
                Candidate.extraction_review_required, Candidate.extraction_warnings,
                Candidate.availability_status, Candidate.created_at,
            ),
        )
        # Fetch one extra row so pagination can be decided without forcing
        # PostgreSQL to count the entire filtered relation for every page.
        fetch_limit = page_size + 1
        statement = restrict_candidate_scope(candidate_search_query(query, role_filter, skill, min_experience, limit=fetch_limit, offset=offset, text_only=text_only, review_required=review_required, location=location).options(*search_options), claims)
        rows = (await db.execute(statement)).all()
        if not rows and text_only:
            # Preserve partial-name/structured-field search when full-text
            # tokenization finds no match, without penalizing normal searches.
            fallback = restrict_candidate_scope(candidate_search_query(query, role_filter, skill, min_experience, limit=fetch_limit, offset=offset, text_only=False, review_required=review_required, location=location).options(*search_options), claims)
            rows = (await db.execute(fallback)).all()
        has_more = len(rows) > page_size
        items = [row[0] for row in rows[:page_size]]
        response = SearchResponse(items=[profile_response(item) for item in items], page=page, page_size=page_size, has_more=has_more)
        _candidate_search_cache[cache_key] = (monotonic(), response)
        if len(_candidate_search_cache) > 256:
            oldest_key = min(_candidate_search_cache, key=lambda key: _candidate_search_cache[key][0])
            _candidate_search_cache.pop(oldest_key, None)
            _candidate_search_locks.pop(oldest_key, None)
        return response


@app.get('/api/v1/candidates/{candidate_id}', response_model=CandidateProfileResponse)
async def get_candidate(candidate_id: UUID, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> CandidateProfileResponse:
    candidate = await get_visible_candidate(candidate_id, claims, db)
    if candidate is None:
        raise HTTPException(status_code=404, detail='Candidate not found.')
    return profile_response(candidate)


@app.get('/api/v1/candidates/{candidate_id}/history')
async def candidate_history(candidate_id: UUID, limit: int = Query(default=100, ge=1, le=500), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    if await get_visible_candidate(candidate_id, claims, db) is None:
        raise HTTPException(status_code=404, detail='Candidate not found.')
    events = list((await db.execute(select(CandidateEvent).where(CandidateEvent.candidate_id == candidate_id).order_by(CandidateEvent.created_at.desc()).limit(limit))).scalars().all())
    return {'candidate_id': candidate_id, 'limit': limit, 'events': [{'id': event.id, 'event_type': event.event_type, 'payload': event.payload if isinstance(event.payload, dict) else json.loads(event.payload), 'created_by': event.created_by, 'created_at': event.created_at} for event in events]}


@app.patch('/api/v1/candidates/{candidate_id}', response_model=CandidateProfileResponse)
async def update_candidate(candidate_id: UUID, payload: CandidateUpdate, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> CandidateProfileResponse:
    candidate = await get_visible_candidate(candidate_id, claims, db)
    if candidate is None:
        raise HTTPException(status_code=404, detail='Candidate not found.')
    values = payload.model_dump(exclude_unset=True)
    if 'email' in values:
        values['email_normalized'] = values['email'].strip().lower() if values['email'] else None
    if 'phone' in values:
        values['phone_normalized'] = ''.join(char for char in (values['phone'] or '') if char.isdigit()) or None
    duplicate_filters = []
    if values.get('email_normalized'):
        duplicate_filters.append(Candidate.email_normalized == values['email_normalized'])
    if values.get('phone_normalized'):
        duplicate_filters.append(Candidate.phone_normalized == values['phone_normalized'])
    if duplicate_filters:
        duplicate = await db.scalar(select(Candidate).where(Candidate.id != candidate.id, or_(*duplicate_filters)))
        if duplicate is not None:
            raise HTTPException(status_code=409, detail='Another candidate already uses that email or phone number.')
    for key, value in values.items():
        setattr(candidate, key, value)
    candidate.extraction_review_required = bool(candidate.resumes and missing_core_resume_fields(candidate))
    await record_candidate_event(db, candidate.id, 'profile.updated', {'fields': sorted(values.keys())}, claims)
    await write_audit(db, claims, 'candidate.updated', 'candidate', candidate.id, {'fields': sorted(values.keys())})
    await db.commit()
    invalidate_candidate_search_cache()
    await db.refresh(candidate)
    return profile_response(candidate)


@app.post('/api/v1/resumes')
async def upload_resume(upload: UploadFile = File(...), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict:
    filename = upload.filename or 'resume'
    try:
        extension = validate_filename(filename, upload.content_type)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    raw = await upload.read(settings.max_resume_bytes + 1)
    if len(raw) > settings.max_resume_bytes:
        raise HTTPException(status_code=413, detail='Resume exceeds the configured size limit.')
    try:
        validate_resume_content(raw, extension)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    fingerprint = hashlib.sha256(raw).hexdigest()
    await upload.seek(0)
    existing = await db.scalar(select(Candidate).where(Candidate.resume_fingerprint == fingerprint))
    if existing:
        if claims.get('role') == 'hr_executive' and await get_visible_candidate(existing.id, claims, db) is None:
            return {'duplicate': True, 'message': 'This resume already exists in the candidate database.'}
        return {'duplicate': True, 'candidate_id': str(existing.id), 'message': 'This resume already exists in the candidate database.'}
    candidate = Candidate(resume_fingerprint=fingerprint, extraction_status='queued', owner_id=UUID(claims['id']) if claims.get('role') == 'hr_executive' else None)
    db.add(candidate)
    await db.flush()
    try:
        storage_key, _, size, mime_type = await save_resume(upload, candidate.id)
    except ResumeStorageCapacityError as exc:
        rollback = getattr(db, 'rollback', None)
        if callable(rollback):
            await rollback()
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception:
        rollback = getattr(db, 'rollback', None)
        if callable(rollback):
            await rollback()
        raise
    try:
        resume = Resume(candidate_id=candidate.id, original_filename=filename, storage_key=storage_key, mime_type=mime_type, size_bytes=size, fingerprint=fingerprint)
        db.add(resume); await db.flush(); await write_audit(db, claims, 'resume.uploaded', 'resume', resume.id, {'mime_type': mime_type})
        await db.commit()
    except IntegrityError as exc:
        rollback = getattr(db, 'rollback', None)
        if callable(rollback):
            await rollback()
        remove_saved_resume(storage_key)
        raise HTTPException(status_code=409, detail='This resume is already in the candidate database.') from exc
    except Exception:
        rollback = getattr(db, 'rollback', None)
        if callable(rollback):
            await rollback()
        remove_saved_resume(storage_key)
        raise
    invalidate_candidate_search_cache()
    await enqueue_resume_processing(db, candidate, storage_key, claims)
    return {'candidate_id': str(candidate.id), 'status': 'queued', 'duplicate': False}


@app.post('/api/v1/resumes/bulk')
async def upload_resumes_bulk(uploads: list[UploadFile] = File(...), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict:
    if len(uploads) > settings.max_bulk_resume_count:
        raise HTTPException(status_code=413, detail=f'Bulk resume uploads are limited to {settings.max_bulk_resume_count} files per request.')
    results: list[dict[str, str | bool]] = []
    for upload in uploads:
        try:
            result = await upload_resume(upload, claims, db)
            results.append(result)
        except (HTTPException, ValueError) as exc:
            results.append({'filename': upload.filename or 'resume', 'error': str(exc.detail if isinstance(exc, HTTPException) else exc)})
        except Exception:
            logger.exception('Unexpected bulk resume failure for %s', upload.filename or 'resume')
            results.append({'filename': upload.filename or 'resume', 'error': 'Resume upload failed unexpectedly. HR can retry this file.'})
    return {'results': results}


@app.post('/api/v1/applications/with-resume')
async def create_application_with_resume(
    file: UploadFile = File(...),
    role_id: UUID = Form(...),
    candidate_name: str | None = Form(default=None),
    candidate_email: str | None = Form(default=None),
    candidate_phone: str | None = Form(default=None),
    status: str = Form(default='New'),
    interview_comments: str | None = Form(default=None),
    date_shared: date | None = Form(default=None),
    claims: dict = Depends(require_hr),
    db: AsyncSession = Depends(get_db),
) -> dict[str, object]:
    """Add a candidate to a role and the resume database in one operation.

    The resume is the durable identity source. A duplicate fingerprint reuses
    the existing candidate profile and only creates the missing role link;
    otherwise the upload creates a queued profile and background extraction.
    Candidate selection is intentionally separate from intake, so every
    sourced profile remains searchable for future roles.
    """
    allowed_statuses = {'New', 'Screening', 'Assigned', 'Interview Scheduled', 'Interviewed', 'Pending', 'Selected', 'Rejected', 'On Hold'}
    if status not in allowed_statuses:
        raise HTTPException(status_code=400, detail='Invalid candidate status.')
    role = await db.get(Role, role_id)
    if role is None:
        raise HTTPException(status_code=400, detail='Role not found.')
    if claims.get('role') == 'hr_executive' and await db.scalar(restrict_role_scope(select(Role).where(Role.id == role_id), claims)) is None:
        raise HTTPException(status_code=403, detail='You do not have access to this role.')

    upload_result = await upload_resume(file, claims, db)
    candidate_id_value = upload_result.get('candidate_id')
    if not candidate_id_value:
        raise HTTPException(status_code=403, detail='This resume is already linked to a candidate outside your scope.')
    candidate = await db.get(Candidate, UUID(str(candidate_id_value)))
    if candidate is None:
        raise HTTPException(status_code=404, detail='Candidate profile could not be loaded after resume intake.')
    if claims.get('role') == 'hr_executive' and await get_visible_candidate(candidate.id, claims, db) is None:
        raise HTTPException(status_code=403, detail='This candidate is assigned to another HR Executive.')

    duplicate_application = await db.scalar(select(Application).where(Application.candidate_id == candidate.id, Application.role_id == role_id))
    if duplicate_application is not None:
        raise HTTPException(status_code=409, detail='This candidate has already been added for this role.')

    normalized_email = candidate_email.strip().lower() if candidate_email and candidate_email.strip() else None
    normalized_phone = candidate_phone.strip() if candidate_phone and candidate_phone.strip() else None
    if candidate_name and candidate_name.strip():
        candidate.full_name = candidate_name.strip()
    if normalized_email:
        candidate.email = normalized_email
        candidate.email_normalized = normalized_email
    if normalized_phone:
        candidate.phone = normalized_phone
        candidate.phone_normalized = ''.join(char for char in normalized_phone if char.isdigit()) or None
    if any((candidate_name and candidate_name.strip(), normalized_email, normalized_phone)):
        candidate.extraction_review_required = True
        candidate.extraction_warnings = candidate.extraction_warnings or 'Initial HR intake details supplied; review the extracted profile.'

    application = Application(
        candidate_id=candidate.id,
        role_id=role_id,
        source='hr_lead',
        status=status,
        assigned_to=UUID(claims['id']) if claims.get('role') == 'hr_executive' else None,
        interview_comments=interview_comments.strip() if interview_comments and interview_comments.strip() else None,
        shared_date=date_shared or datetime.now(timezone.utc).date(),
    )
    try:
        db.add(application)
        await db.flush()
        await record_candidate_event(db, candidate.id, 'application.created', {'application_id': application.id, 'role_id': role_id, 'source': 'hr_lead', 'resume_intake': True}, claims)
        await write_audit(db, claims, 'application.created', 'application', application.id, {'source': 'hr_lead', 'role_id': str(role_id), 'resume_intake': True})
        await db.commit()
        invalidate_candidate_search_cache()
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(status_code=409, detail='This candidate has already been added for this role.') from exc
    return {'application_id': application.id, 'candidate_id': candidate.id, 'status': application.status, 'resume_status': upload_result.get('status', 'existing')}


@app.post('/api/v1/resumes/{resume_id}/retry')
async def retry_resume_processing(resume_id: UUID, reprocess_review: bool = Query(default=False), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    # Serialize retries for the same resume so concurrent requests cannot both
    # observe `failed` and enqueue duplicate extraction jobs.
    statement = select(Resume).options(selectinload(Resume.candidate)).where(Resume.id == resume_id).with_for_update()
    if claims.get('role') == 'hr_executive':
        statement = statement.join(Candidate, Resume.candidate_id == Candidate.id).where(or_(Candidate.owner_id == UUID(claims['id']), Candidate.applications.any(Application.assigned_to == UUID(claims['id']))))
    resume = await db.scalar(statement)
    if resume is None or resume.candidate is None:
        raise HTTPException(status_code=404, detail='Resume not found.')
    candidate = resume.candidate
    can_reprocess_review = reprocess_review and candidate.extraction_status == 'complete' and candidate.extraction_review_required
    if candidate.extraction_status != 'failed' and not can_reprocess_review:
        raise HTTPException(status_code=409, detail='Only failed resumes can be retried.')
    root = Path(settings.resume_storage_root).resolve()
    path = (root / resume.storage_key).resolve()
    if root not in path.parents or not path.is_file():
        raise HTTPException(status_code=404, detail='Resume file not found.')
    candidate.extraction_status = 'queued'
    candidate.extraction_review_required = False
    candidate.extraction_warnings = 'Retry requested by HR.'
    await write_audit(db, claims, 'resume.processing_retry_requested', 'resume', resume.id)
    await db.commit()
    await enqueue_resume_processing(db, candidate, resume.storage_key, claims)
    return {'resume_id': resume.id, 'candidate_id': candidate.id, 'status': 'queued'}


@app.post('/api/v1/resumes/reprocess-review')
async def reprocess_review_resumes(limit: int = Query(default=25, ge=1, le=100), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    """Queue a bounded batch of completed profiles that still need HR review.

    This intentionally excludes HR Executives and never clears profile fields;
    the worker only fills missing extracted values, preserving HR edits.
    """
    if claims.get('role') == 'hr_executive':
        raise HTTPException(status_code=403, detail='HR Lead access required.')
    statement = (
        select(Resume)
        .join(Candidate, Resume.candidate_id == Candidate.id)
        .options(selectinload(Resume.candidate))
        .where(Candidate.extraction_status == 'complete', Candidate.extraction_review_required.is_(True))
        .order_by(Candidate.created_at.asc())
        .limit(limit)
        .with_for_update(skip_locked=True)
    )
    resumes = list((await db.execute(statement)).scalars().all())
    root = Path(settings.resume_storage_root).resolve()
    queued: list[Resume] = []
    skipped = 0
    for resume in resumes:
        path = (root / resume.storage_key).resolve()
        if root not in path.parents or not path.is_file() or resume.candidate is None:
            skipped += 1
            continue
        resume.candidate.extraction_status = 'queued'
        resume.candidate.extraction_review_required = False
        resume.candidate.extraction_warnings = 'Bulk resume reprocessing requested by HR.'
        queued.append(resume)
        await write_audit(db, claims, 'resume.bulk_reprocess_requested', 'resume', resume.id)
    await db.commit()
    if queued:
        invalidate_candidate_search_cache()
    enqueue_failures = 0
    for resume in queued:
        try:
            await enqueue_resume_processing(db, resume.candidate, resume.storage_key, claims)
        except Exception:
            enqueue_failures += 1
    if enqueue_failures:
        await db.commit()
    return {'requested': len(resumes), 'queued': len(queued) - enqueue_failures, 'skipped': skipped, 'enqueue_failures': enqueue_failures}


@app.get('/api/v1/resumes/{resume_id}/content', response_model=None)
async def resume_content(resume_id: UUID, request: Request, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> Response:
    statement = select(Resume).where(Resume.id == resume_id)
    if claims.get('role') == 'hr_executive':
        statement = statement.join(Candidate, Resume.candidate_id == Candidate.id).where(or_(Candidate.owner_id == UUID(claims['id']), Candidate.applications.any(Application.assigned_to == UUID(claims['id']))))
    resume = await db.scalar(statement)
    if resume is None:
        raise HTTPException(status_code=404, detail='Resume not found.')
    root = Path(settings.resume_storage_root).resolve()
    path = (root / resume.storage_key).resolve()
    if root not in path.parents or not path.is_file():
        raise HTTPException(status_code=404, detail='Resume file not found.')
    common_headers = {'Accept-Ranges': 'bytes', 'Cache-Control': 'private, no-store'}
    range_header = request.headers.get('range')
    if not range_header:
        return FileResponse(path, media_type=resume.mime_type, filename=resume.original_filename, headers=common_headers)
    size = path.stat().st_size
    selected_range = parse_byte_range(range_header, size)
    if selected_range is None:
        return JSONResponse(status_code=416, content={'detail': 'Requested byte range is not satisfiable.'}, headers={**common_headers, 'Content-Range': f'bytes */{size}'})
    start, end = selected_range
    content = await asyncio.to_thread(read_file_range, path, start, end)
    return Response(
        status_code=206,
        content=content,
        headers={**common_headers, 'Content-Range': f'bytes {start}-{end}/{size}', 'Content-Length': str(len(content)), 'Content-Type': resume.mime_type},
    )


@app.post('/api/v1/roles')
async def create_role(payload: RoleCreate, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict:
    if claims.get('role') == 'hr_executive':
        raise HTTPException(status_code=403, detail='HR Lead access required.')
    if payload.client_id and await db.get(Client, payload.client_id) is None:
        raise HTTPException(status_code=400, detail='Client not found.')
    role_values = payload.model_dump()
    role_values['received_date'] = role_values['received_date'] or datetime.now(timezone.utc).date()
    role = Role(**role_values)
    db.add(role); await db.flush(); await write_audit(db, claims, 'role.created', 'role', role.id)
    await db.flush()
    recommendations = await collect_match_recommendations(db, role, 50)
    await db.commit()
    return {'role_id': role.id, 'role': serialize_role(role), 'recommendations': recommendations}


def serialize_role(role: Role, client_name: str | None = None, include_private: bool = True) -> dict[str, object]:
    return {
        'id': role.id,
        'client_id': role.client_id,
        'client_name': client_name,
        'title': role.title,
        'received_date': role.received_date,
        'budget': role.budget,
        'openings': role.openings,
        'priority': role.priority,
        'required_skills': role.required_skills,
        'min_experience_years': role.min_experience_years,
        'location': role.location,
        'qualifications': role.qualifications,
        'description': role.description,
        'status': role.status,
        'internal_notes': role.internal_notes if include_private else None,
        'completion_date': role.completion_date,
        'created_at': role.created_at,
    }


@app.get('/api/v1/roles')
async def list_roles(limit: int = Query(default=500, ge=1, le=1000), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, list[dict[str, object]]]:
    statement = restrict_role_scope(select(Role, Client.client_name).outerjoin(Client, Client.id == Role.client_id).order_by(Role.received_date.desc(), Role.created_at.desc()).limit(limit), claims)
    return {'roles': [serialize_role(role, client_name, claims.get('role') != 'hr_executive') for role, client_name in (await db.execute(statement)).all()]}


@app.patch('/api/v1/roles/{role_id}')
async def update_role(role_id: UUID, payload: RoleUpdate, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, dict[str, object]]:
    if claims.get('role') == 'hr_executive':
        raise HTTPException(status_code=403, detail='HR Lead access required.')
    role = await db.get(Role, role_id)
    if role is None:
        raise HTTPException(status_code=404, detail='Role not found.')
    fields = payload.model_dump(exclude_unset=True)
    if fields.get('client_id') and await db.get(Client, fields['client_id']) is None:
        raise HTTPException(status_code=400, detail='Client not found.')
    if 'client_id' in fields and fields['client_id'] != role.client_id:
        linked_applications = await db.scalar(select(func.count()).select_from(Application).where(Application.role_id == role_id)) or 0
        linked_submissions = await db.scalar(select(func.count()).select_from(ClientSubmission).where(ClientSubmission.role_id == role_id)) or 0
        if linked_applications or linked_submissions:
            raise HTTPException(status_code=409, detail='A role with application or client-submission history cannot be moved to another client.')
    if fields.get('status') in {'Filled', 'Closed', 'Cancelled'} and 'completion_date' not in fields:
        fields['completion_date'] = datetime.now(timezone.utc).date()
    if fields.get('status') in {'Open', 'In Progress', 'On Hold'}:
        fields['completion_date'] = None
    for key, value in fields.items():
        setattr(role, key, value)
    await write_audit(db, claims, 'role.updated', 'role', role.id, {'fields': sorted(fields)})
    await db.commit()
    await db.refresh(role)
    return {'role': serialize_role(role)}


@app.delete('/api/v1/roles/{role_id}')
async def delete_role(role_id: UUID, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, str]:
    if claims.get('role') == 'hr_executive':
        raise HTTPException(status_code=403, detail='HR Lead access required.')
    role = await db.get(Role, role_id)
    if role is None:
        raise HTTPException(status_code=404, detail='Role not found.')
    linked_applications = await db.scalar(select(func.count()).select_from(Application).where(Application.role_id == role_id)) or 0
    linked_submissions = await db.scalar(select(func.count()).select_from(ClientSubmission).where(ClientSubmission.role_id == role_id)) or 0
    linked_placements = await db.scalar(select(func.count()).select_from(Placement).where(Placement.role_id == role_id)) or 0
    if linked_applications or linked_submissions or linked_placements:
        raise HTTPException(status_code=409, detail='A role with applications, client submissions or placements cannot be deleted.')
    await db.delete(role)
    await write_audit(db, claims, 'role.deleted', 'role', role_id)
    await db.commit()
    return {'deleted': str(role_id)}


@app.get('/api/v1/roles/{role_id}/matches', response_model=list[MatchExplanation])
async def role_matches(role_id: UUID, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> list[MatchExplanation]:
    if claims.get('role') == 'hr_executive':
        raise HTTPException(status_code=403, detail='HR Lead access required.')
    role = await db.get(Role, role_id)
    if role is None:
        raise HTTPException(status_code=404, detail='Role not found.')
    return await collect_match_recommendations(db, role, 100)


@app.post('/api/v1/client-submissions')
async def create_client_submission(payload: ClientSubmissionCreate, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict:
    if not payload.jd_shared or not payload.interview_tips_shared:
        raise HTTPException(status_code=400, detail='Confirm that the JD and interview tips were shared before submitting the candidate.')
    if await get_visible_candidate(payload.candidate_id, claims, db) is None:
        raise HTTPException(status_code=403, detail='You do not have access to this candidate.')
    role = await db.get(Role, payload.role_id)
    if role is None:
        raise HTTPException(status_code=400, detail='Role not found.')
    if claims.get('role') == 'hr_executive' and await db.scalar(restrict_role_scope(select(Role).where(Role.id == payload.role_id), claims)) is None:
        raise HTTPException(status_code=403, detail='You do not have access to this role.')
    if payload.client_id:
        client = await db.get(Client, payload.client_id)
        if client is None:
            raise HTTPException(status_code=400, detail='Client not found.')
        if role.client_id and role.client_id != payload.client_id:
            raise HTTPException(status_code=400, detail='The selected client does not match the role.')
        if claims.get('role') == 'hr_executive' and await db.scalar(restrict_client_scope(select(Client).where(Client.id == payload.client_id), claims)) is None:
            raise HTTPException(status_code=403, detail='You do not have access to this client.')
    if payload.resume_id:
        resume = await db.get(Resume, payload.resume_id)
        if resume is None or resume.candidate_id != payload.candidate_id:
            raise HTTPException(status_code=400, detail='The selected resume does not belong to this candidate.')
    submission_values = payload.model_dump()
    if submission_values.get('client_id') is None and role.client_id is not None:
        submission_values['client_id'] = role.client_id
    submission = ClientSubmission(**submission_values, submitted_by=UUID(claims['id']))
    db.add(submission); await db.flush(); await record_candidate_event(db, payload.candidate_id, 'client_submission.created', {'submission_id': submission.id, 'role_id': payload.role_id}, claims); await write_audit(db, claims, 'client_submission.created', 'client_submission', submission.id, {'candidate_id': str(payload.candidate_id), 'role_id': str(payload.role_id)})
    try:
        await db.commit()
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(status_code=409, detail='This candidate has already been submitted for this role.') from exc
    return {'id': submission.id, 'status': submission.response_status}


@app.get('/api/v1/client-submissions')
async def list_client_submissions(candidate_id: UUID | None = None, role_id: UUID | None = None, limit: int = Query(default=500, ge=1, le=1000), page: int | None = Query(default=None, ge=1, le=10000), page_size: int | None = Query(default=None, ge=1, le=500), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> list[dict] | dict[str, object]:
    statement = select(ClientSubmission).order_by(ClientSubmission.submitted_at.desc())
    if candidate_id: statement = statement.where(ClientSubmission.candidate_id == candidate_id)
    if role_id: statement = statement.where(ClientSubmission.role_id == role_id)
    if claims.get('role') == 'hr_executive':
        statement = restrict_candidate_scope(statement.join(Candidate, ClientSubmission.candidate_id == Candidate.id), claims)
        statement = restrict_role_scope(statement.join(Role, ClientSubmission.role_id == Role.id), claims)
    pagination_requested = page is not None or page_size is not None
    if pagination_requested:
        resolved_page = page or 1
        resolved_page_size = page_size or 100
        total_statement = select(func.count(ClientSubmission.id))
        if candidate_id: total_statement = total_statement.where(ClientSubmission.candidate_id == candidate_id)
        if role_id: total_statement = total_statement.where(ClientSubmission.role_id == role_id)
        if claims.get('role') == 'hr_executive':
            total_statement = restrict_candidate_scope(total_statement.join(Candidate, ClientSubmission.candidate_id == Candidate.id), claims)
            total_statement = restrict_role_scope(total_statement.join(Role, ClientSubmission.role_id == Role.id), claims)
        total = int(await db.scalar(total_statement) or 0)
        statement = statement.limit(resolved_page_size).offset((resolved_page - 1) * resolved_page_size)
    else:
        resolved_page = None
        resolved_page_size = None
        total = None
        statement = statement.limit(limit)
    items = [
        {'id': item.id, 'candidate_id': item.candidate_id, 'role_id': item.role_id, 'client_id': item.client_id, 'submitted_by': item.submitted_by, 'submitted_at': item.submitted_at, 'candidate_summary': item.candidate_summary, 'resume_id': item.resume_id, 'jd_shared': item.jd_shared, 'interview_tips_shared': item.interview_tips_shared, 'client_response': item.client_response, 'response_status': item.response_status}
        for item in (await db.execute(statement)).scalars().all()
    ]
    if pagination_requested:
        return {'submissions': items, 'total': total, 'page': resolved_page, 'page_size': resolved_page_size}
    return items


@app.get('/api/v1/client-submissions&{legacy_query:path}')
async def legacy_submission_pagination_path(legacy_query: str, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> list[dict] | dict[str, object]:
    return await list_client_submissions(page=_legacy_query_int(legacy_query, 'page'), page_size=_legacy_query_int(legacy_query, 'page_size'), claims=claims, db=db)


@app.patch('/api/v1/client-submissions/{submission_id}')
async def update_client_submission(submission_id: UUID, payload: ClientSubmissionUpdate, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    if claims.get('role') == 'hr_executive':
        raise HTTPException(status_code=403, detail='Only Admin or HR Lead can record client responses.')
    submission = await db.get(ClientSubmission, submission_id)
    if submission is None:
        raise HTTPException(status_code=404, detail='Client submission not found.')
    fields = payload.model_dump(exclude_unset=True)
    if 'response_status' in fields and fields['response_status'] != 'Awaiting response' and 'response_at' not in fields:
        fields['response_at'] = datetime.now(timezone.utc)
    for key, value in fields.items():
        setattr(submission, key, value)
    await record_candidate_event(db, submission.candidate_id, 'client_submission.updated', {'submission_id': submission.id, 'fields': sorted(fields)}, claims)
    await write_audit(db, claims, 'client_submission.updated', 'client_submission', submission.id, {'fields': sorted(fields)})
    await db.commit()
    await db.refresh(submission)
    return {'submission': {'id': submission.id, 'candidate_id': submission.candidate_id, 'role_id': submission.role_id, 'client_id': submission.client_id, 'candidate_summary': submission.candidate_summary, 'resume_id': submission.resume_id, 'jd_shared': submission.jd_shared, 'interview_tips_shared': submission.interview_tips_shared, 'client_response': submission.client_response, 'response_status': submission.response_status, 'response_at': submission.response_at}}


def serialize_placement(placement: Placement) -> dict[str, object]:
    return {
        'id': placement.id,
        'candidate_id': placement.candidate_id,
        'role_id': placement.role_id,
        'client_id': placement.client_id,
        'status': placement.status,
        'offer_date': placement.offer_date,
        'joining_date': placement.joining_date,
        'placement_date': placement.placement_date,
        'replacement_until': placement.replacement_until,
        'salary': float(placement.salary) if placement.salary is not None else None,
        'fee_amount': float(placement.fee_amount) if placement.fee_amount is not None else None,
        'invoice_number': placement.invoice_number,
        'invoice_status': placement.invoice_status,
        'invoice_date': placement.invoice_date,
        'payment_due_date': placement.payment_due_date,
        'payment_received_date': placement.payment_received_date,
        'payment_amount': float(placement.payment_amount) if placement.payment_amount is not None else None,
        'notes': placement.notes,
        'created_by': placement.created_by,
        'created_at': placement.created_at,
        'updated_at': placement.updated_at,
    }


@app.get('/api/v1/placements')
async def list_placements(limit: int = Query(default=500, ge=1, le=1000), page: int | None = Query(default=None, ge=1, le=10000), page_size: int | None = Query(default=None, ge=1, le=500), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    statement = select(Placement).join(Candidate, Placement.candidate_id == Candidate.id).join(Role, Placement.role_id == Role.id).order_by(Placement.created_at.desc())
    if claims.get('role') == 'hr_executive':
        statement = restrict_candidate_scope(statement, claims)
        statement = restrict_role_scope(statement, claims)
    pagination_requested = page is not None or page_size is not None
    if pagination_requested:
        resolved_page = page or 1
        resolved_page_size = page_size or 100
        total_statement = select(func.count(Placement.id)).join(Candidate, Placement.candidate_id == Candidate.id).join(Role, Placement.role_id == Role.id)
        if claims.get('role') == 'hr_executive':
            total_statement = restrict_candidate_scope(total_statement, claims)
            total_statement = restrict_role_scope(total_statement, claims)
        total = int(await db.scalar(total_statement) or 0)
        statement = statement.limit(resolved_page_size).offset((resolved_page - 1) * resolved_page_size)
    else:
        resolved_page = None
        resolved_page_size = None
        total = None
        statement = statement.limit(limit)
    placements = list((await db.execute(statement)).scalars().all())
    response: dict[str, object] = {'placements': [serialize_placement(placement) for placement in placements]}
    if pagination_requested:
        response.update({'total': total, 'page': resolved_page, 'page_size': resolved_page_size})
    return response


@app.get('/api/v1/placements&{legacy_query:path}')
async def legacy_placement_pagination_path(legacy_query: str, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    return await list_placements(page=_legacy_query_int(legacy_query, 'page'), page_size=_legacy_query_int(legacy_query, 'page_size'), claims=claims, db=db)


@app.post('/api/v1/placements')
async def create_placement(payload: PlacementCreate, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, dict[str, object]]:
    if await get_visible_candidate(payload.candidate_id, claims, db) is None:
        raise HTTPException(status_code=403, detail='You do not have access to this candidate.')
    role = await db.get(Role, payload.role_id)
    if role is None:
        raise HTTPException(status_code=400, detail='Role not found.')
    if claims.get('role') == 'hr_executive' and await db.scalar(restrict_role_scope(select(Role).where(Role.id == payload.role_id), claims)) is None:
        raise HTTPException(status_code=403, detail='You do not have access to this role.')
    if payload.client_id:
        client = await db.get(Client, payload.client_id)
        if client is None:
            raise HTTPException(status_code=400, detail='Client not found.')
        if role.client_id and role.client_id != payload.client_id:
            raise HTTPException(status_code=400, detail='The selected client does not match the role.')
        if claims.get('role') == 'hr_executive' and await db.scalar(restrict_client_scope(select(Client).where(Client.id == payload.client_id), claims)) is None:
            raise HTTPException(status_code=403, detail='You do not have access to this client.')
    if await db.scalar(select(Placement).where(Placement.candidate_id == payload.candidate_id, Placement.role_id == payload.role_id)) is not None:
        raise HTTPException(status_code=409, detail='A placement record already exists for this candidate and role.')
    placement_values = payload.model_dump()
    if placement_values.get('client_id') is None and role.client_id is not None:
        placement_values['client_id'] = role.client_id
    placement = Placement(**placement_values, created_by=UUID(claims['id']))
    db.add(placement)
    await db.flush()
    await write_audit(db, claims, 'placement.created', 'placement', placement.id, {'candidate_id': str(payload.candidate_id), 'role_id': str(payload.role_id), 'status': payload.status})
    await db.commit()
    await db.refresh(placement)
    return {'placement': serialize_placement(placement)}


@app.patch('/api/v1/placements/{placement_id}')
async def update_placement(placement_id: UUID, payload: PlacementUpdate, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, dict[str, object]]:
    placement = await db.get(Placement, placement_id)
    if placement is None:
        raise HTTPException(status_code=404, detail='Placement not found.')
    if await get_visible_candidate(placement.candidate_id, claims, db) is None:
        raise HTTPException(status_code=403, detail='You do not have access to this candidate.')
    if claims.get('role') == 'hr_executive' and await db.scalar(restrict_role_scope(select(Role).where(Role.id == placement.role_id), claims)) is None:
        raise HTTPException(status_code=403, detail='You do not have access to this role.')
    fields = payload.model_dump(exclude_unset=True)
    for key, value in fields.items():
        setattr(placement, key, value)
    await write_audit(db, claims, 'placement.updated', 'placement', placement.id, {'fields': sorted(fields)})
    await db.commit()
    await db.refresh(placement)
    return {'placement': serialize_placement(placement)}


@app.get('/api/v1/tasks')
async def list_tasks(status: str | None = None, limit: int = Query(default=100, ge=1, le=500), _: dict = Depends(require_hr), claims: dict = Depends(current_claims), db: AsyncSession = Depends(get_db)) -> list[dict[str, object]]:
    statement = select(RecruiterTask).outerjoin(Candidate, RecruiterTask.candidate_id == Candidate.id).order_by(RecruiterTask.due_at.asc().nulls_last())
    if claims.get('role') == 'hr_executive':
        statement = statement.where(RecruiterTask.assignee_id == UUID(claims['id']))
        statement = restrict_task_scope(statement, RecruiterTask.candidate_id, RecruiterTask.role_id, RecruiterTask.client_id, claims)
    if status: statement = statement.where(RecruiterTask.status == status)
    statement = statement.limit(limit)
    return [serialize_task_record(task) for task in (await db.execute(statement)).scalars().all()]


def serialize_task_record(task: RecruiterTask) -> dict[str, object]:
    return {'id': task.id, 'title': task.title, 'task_type': task.task_type, 'assignee_id': task.assignee_id, 'candidate_id': task.candidate_id, 'client_id': task.client_id, 'role_id': task.role_id, 'due_at': task.due_at, 'status': task.status, 'notes': task.notes, 'created_by': task.created_by, 'created_at': task.created_at, 'updated_at': task.updated_at}


@app.post('/api/v1/tasks')
async def create_task(payload: TaskCreate, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    if claims.get('role') == 'hr_executive' and payload.assignee_id not in (None, UUID(claims['id'])):
        raise HTTPException(status_code=403, detail='You can only create tasks for yourself.')
    if payload.candidate_id and await db.get(Candidate, payload.candidate_id) is None:
        raise HTTPException(status_code=400, detail='Candidate not found.')
    selected_role = None
    if payload.role_id:
        selected_role = await db.get(Role, payload.role_id)
        if selected_role is None:
            raise HTTPException(status_code=400, detail='Role not found.')
    if payload.client_id:
        if await db.get(Client, payload.client_id) is None:
            raise HTTPException(status_code=400, detail='Client not found.')
        if selected_role and selected_role.client_id and selected_role.client_id != payload.client_id:
            raise HTTPException(status_code=400, detail='The selected client does not match the role.')
    if payload.assignee_id:
        assignee = await db.get(StaffUser, payload.assignee_id)
        if assignee is None or assignee.role not in {'hr_lead', 'hr_executive'}:
            raise HTTPException(status_code=400, detail='Tasks can only be assigned to an active HR Lead or HR Executive.')
    if claims.get('role') == 'hr_executive' and payload.candidate_id and await get_visible_candidate(payload.candidate_id, claims, db) is None:
        raise HTTPException(status_code=403, detail='You do not have access to this candidate.')
    if claims.get('role') == 'hr_executive' and payload.role_id:
        visible_role = await db.scalar(restrict_role_scope(select(Role).where(Role.id == payload.role_id), claims))
        if visible_role is None:
            raise HTTPException(status_code=403, detail='You do not have access to this role.')
    if claims.get('role') == 'hr_executive' and payload.client_id:
        visible_client = await db.scalar(restrict_client_scope(select(Client).where(Client.id == payload.client_id), claims))
        if visible_client is None:
            raise HTTPException(status_code=403, detail='You do not have access to this client.')
    if claims.get('role') == 'hr_executive':
        payload.assignee_id = UUID(claims['id'])
    task = RecruiterTask(**payload.model_dump(), created_by=UUID(claims['id']))
    db.add(task); await db.flush(); await write_audit(db, claims, 'task.created', 'task', task.id, {'task_type': task.task_type})
    await db.commit()
    await db.refresh(task)
    return serialize_task_record(task)


@app.patch('/api/v1/tasks/{task_id}')
async def update_task(task_id: UUID, payload: TaskUpdate, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    task = await db.get(RecruiterTask, task_id)
    if task is None: raise HTTPException(status_code=404, detail='Task not found.')
    if claims.get('role') == 'hr_executive' and task.assignee_id != UUID(claims['id']): raise HTTPException(status_code=403, detail='You can only update your own tasks.')
    if claims.get('role') == 'hr_executive':
        visible_task = await db.scalar(restrict_task_scope(select(RecruiterTask).where(RecruiterTask.id == task_id), RecruiterTask.candidate_id, RecruiterTask.role_id, RecruiterTask.client_id, claims))
        if visible_task is None:
            raise HTTPException(status_code=403, detail='You do not have access to this task context.')
    fields = payload.model_dump(exclude_unset=True)
    if claims.get('role') == 'hr_executive' and 'assignee_id' in fields and fields['assignee_id'] != UUID(claims['id']):
        raise HTTPException(status_code=403, detail='You cannot reassign or unassign your own task.')
    if fields.get('assignee_id'):
        assignee = await db.get(StaffUser, fields['assignee_id'])
        if assignee is None or assignee.role not in {'hr_lead', 'hr_executive'}:
            raise HTTPException(status_code=400, detail='Tasks can only be assigned to an active HR Lead or HR Executive.')
    for key, value in fields.items(): setattr(task, key, value)
    await write_audit(db, claims, 'task.updated', 'task', task.id, {'fields': sorted(fields.keys())})
    await db.commit()
    await db.refresh(task)
    return serialize_task_record(task)


@app.get('/api/v1/communications')
async def list_communications(candidate_id: UUID | None = None, client_id: UUID | None = None, limit: int = Query(default=100, ge=1, le=500), offset: int = Query(default=0, ge=0, le=100000), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> list[dict[str, object]]:
    statement = select(Communication).outerjoin(Candidate, Communication.candidate_id == Candidate.id).order_by(Communication.contact_at.desc())
    if candidate_id: statement = statement.where(Communication.candidate_id == candidate_id)
    if client_id: statement = statement.where(Communication.client_id == client_id)
    statement = restrict_communication_scope(statement, Communication.client_id, claims)
    statement = statement.offset(offset).limit(limit)
    return [serialize_communication(item) for item in (await db.execute(statement)).scalars().all()]


@app.get('/api/v1/communications&{legacy_query:path}')
async def legacy_communication_pagination_path(legacy_query: str, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> list[dict[str, object]]:
    return await list_communications(limit=_legacy_query_int(legacy_query, 'limit') or 100, offset=_legacy_query_int(legacy_query, 'offset') or 0, claims=claims, db=db)


def serialize_communication(item: Communication) -> dict[str, object]:
    return {'id': item.id, 'candidate_id': item.candidate_id, 'client_id': item.client_id, 'channel': item.channel, 'direction': item.direction, 'summary': item.summary, 'contact_at': item.contact_at, 'external_reference': item.external_reference, 'created_by': item.created_by, 'created_at': item.created_at}


@app.post('/api/v1/communications')
async def create_communication(payload: CommunicationCreate, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    if not payload.candidate_id and not payload.client_id: raise HTTPException(status_code=400, detail='A candidate or client is required.')
    if payload.candidate_id and await db.get(Candidate, payload.candidate_id) is None:
        raise HTTPException(status_code=400, detail='Candidate not found.')
    if payload.client_id and await db.get(Client, payload.client_id) is None:
        raise HTTPException(status_code=400, detail='Client not found.')
    if claims.get('role') == 'hr_executive' and payload.candidate_id and await get_visible_candidate(payload.candidate_id, claims, db) is None:
        raise HTTPException(status_code=403, detail='You do not have access to this candidate.')
    if claims.get('role') == 'hr_executive' and payload.client_id:
        visible_client = await db.scalar(restrict_client_scope(select(Client).where(Client.id == payload.client_id), claims))
        if visible_client is None:
            raise HTTPException(status_code=403, detail='You do not have access to this client.')
    communication = Communication(**payload.model_dump(), created_by=UUID(claims['id']))
    db.add(communication); await db.flush()
    if communication.candidate_id:
        await record_candidate_event(db, communication.candidate_id, 'communication.created', {'communication_id': communication.id, 'channel': communication.channel, 'direction': communication.direction}, claims)
    await write_audit(db, claims, 'communication.created', 'communication', communication.id, {'channel': communication.channel})
    await db.commit()
    await db.refresh(communication)
    return serialize_communication(communication)


@app.get('/api/v1/notifications')
async def notifications(limit: int = Query(default=500, ge=1, le=1000), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    """Return personal in-app reminders without sending external messages."""
    user_id = UUID(claims['id'])
    now = datetime.now(timezone.utc)
    day_end = now.replace(hour=0, minute=0, second=0, microsecond=0) + timedelta(days=1)
    task_scope = select(RecruiterTask).where(
        RecruiterTask.assignee_id == user_id,
        RecruiterTask.status != 'Completed',
        RecruiterTask.due_at.is_not(None),
        RecruiterTask.due_at <= day_end,
    ).order_by(RecruiterTask.due_at.asc())
    task_scope = restrict_task_scope(task_scope, RecruiterTask.candidate_id, RecruiterTask.role_id, RecruiterTask.client_id, claims).limit(limit)
    tasks = list((await db.execute(task_scope)).scalars().all())
    interview_scope = select(Application, Candidate).join(Candidate, Application.candidate_id == Candidate.id).where(
        Application.assigned_to == user_id,
        Application.interview_date == now.date(),
    ).order_by(Application.interview_date.asc()).limit(limit)
    interviews = list((await db.execute(interview_scope)).all())
    items: list[dict[str, object]] = [
        {
            'id': f'task-{task.id}',
            'kind': 'task',
            'title': task.title,
            'detail': 'Overdue task' if task.due_at and task.due_at < now else 'Due today',
            'due_at': task.due_at,
            'severity': 'urgent' if task.due_at and task.due_at < now else 'normal',
            'link': '/command-centre',
        }
        for task in tasks
    ]
    items.extend({
        'id': f'interview-{application.id}',
        'kind': 'interview',
        'title': f'Interview: {(candidate.full_name if is_displayable_candidate_name(candidate.full_name) else None) or "Candidate needs review"}',
        'detail': 'Scheduled today',
        'due_at': now,
        'severity': 'normal',
        'link': '/command-centre',
    } for application, candidate in interviews)
    return {'notifications': items, 'count': len(items)}


@app.get('/api/v1/chat')
async def list_chat(limit: int = Query(default=100, ge=1, le=200), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    user_id = UUID(claims['id'])
    rows = (await db.execute(select(ChatMessage, StaffUser.full_name).join(StaffUser, StaffUser.id == ChatMessage.sender_id).order_by(ChatMessage.created_at.desc()).limit(limit))).all()
    read = await db.get(ChatRead, user_id)
    unread_statement = select(func.count()).select_from(ChatMessage).where(ChatMessage.sender_id != user_id)
    if read:
        unread_statement = unread_statement.where(ChatMessage.created_at > read.last_read_at)
    unread = await db.scalar(unread_statement) or 0
    messages = [{
        'id': message.id,
        'sender_id': message.sender_id,
        'sender_name': full_name,
        'body': message.body,
        'created_at': message.created_at,
        'is_unread': message.sender_id != user_id and (read is None or message.created_at > read.last_read_at),
    } for message, full_name in reversed(rows)]
    return {'messages': messages, 'unread_count': unread}


@app.post('/api/v1/chat')
async def create_chat_message(payload: ChatMessageCreate, claims: dict = Depends(require_hr), _: None = Depends(internal_chat_rate_limit), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    user_id = UUID(claims['id'])
    message = ChatMessage(sender_id=user_id, body=payload.message.strip())
    db.add(message)
    await db.flush()
    await write_audit(db, claims, 'chat.message_created', 'chat_message', message.id, {})
    await db.commit()
    await db.refresh(message)
    user = await db.get(StaffUser, user_id)
    return {'message': {'id': message.id, 'sender_id': message.sender_id, 'sender_name': user.full_name if user else None, 'body': message.body, 'created_at': message.created_at}}


@app.post('/api/v1/chat/read')
async def mark_chat_read(claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, bool]:
    user_id = UUID(claims['id'])
    read = await db.get(ChatRead, user_id)
    if read:
        read.last_read_at = datetime.now(timezone.utc)
    else:
        db.add(ChatRead(user_id=user_id, last_read_at=datetime.now(timezone.utc)))
    await db.commit()
    return {'read': True}


@app.post('/api/v1/ai/assist')
async def ai_assist(payload: AIAssistRequest, _: dict = Depends(require_hr)) -> dict[str, str]:
    try:
        result = await assist_with_groq(settings, payload.mode, payload.content.strip())
    except RuntimeError as exc:
        logger.warning('Groq unavailable; using deterministic local assistance: %s', str(exc))
        return {'result': local_assist(payload.mode, payload.content.strip()), 'provider': 'local-fallback'}
    except Exception:
        # Keep a provider or prompt-contract regression from becoming an
        # unhandled 500 response. The local response is deterministic and
        # fact-preserving, and the API remains CORS-capable for the browser.
        logger.exception('Unexpected AI assistance failure; using local assistance.')
        return {'result': local_assist(payload.mode, payload.content.strip()), 'provider': 'local-fallback'}
    return {'result': result, 'provider': 'groq'}


def serialize_presence(user: StaffUser, presence: StaffPresence | None, now: datetime) -> dict[str, object]:
    last_seen = presence.last_seen_at if presence else None
    status = presence.status if presence else 'available'
    effective_status = effective_presence_status(status, last_seen, now)
    active_seconds = presence.active_seconds_today if presence and presence.active_date == now.date() else 0
    return {
        'id': user.id,
        'username': user.username,
        'full_name': user.full_name,
        'role': user.role,
        'status': status,
        'effective_status': effective_status,
        'last_seen_at': last_seen,
        'platform_minutes_today': active_seconds // 60,
        'laptop_minutes_today': None,
        'laptop_tracking_available': False,
    }


@app.post('/api/v1/presence')
async def heartbeat_presence(payload: dict[str, object] | None = None, claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, bool]:
    user_id = UUID(claims['id'])
    now = datetime.now(timezone.utc)
    # The browser sends active=false when the page is visible but has had no
    # recent interaction. That keeps platform minutes honest without needing a
    # desktop agent or counting an abandoned tab as work time.
    active = not payload or payload.get('active') is not False
    presence = await db.get(StaffPresence, user_id)
    if presence is None:
        presence = StaffPresence(user_id=user_id, status='available', manual_status=None, last_seen_at=now if active else None, active_seconds_today=0, active_date=now.date())
        db.add(presence)
    else:
        previous_seen = presence.last_seen_at
        if active and presence.active_date != now.date():
            presence.active_seconds_today = 0
            presence.active_date = now.date()
        elif active and previous_seen is not None:
            presence.active_seconds_today += elapsed_active_seconds(previous_seen, now)
        presence.status = status_after_heartbeat(presence.status, presence.manual_status, active)
        if active:
            presence.last_seen_at = now
        presence.updated_at = now
    await db.commit()
    return {'ok': True}


@app.get('/api/v1/presence')
async def list_presence(claims: dict = Depends(require_admin), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    now = datetime.now(timezone.utc)
    rows = (await db.execute(select(StaffUser, StaffPresence).outerjoin(StaffPresence, StaffPresence.user_id == StaffUser.id).order_by(StaffUser.full_name.asc()))).all()
    return {'users': [serialize_presence(user, presence, now) for user, presence in rows]}


@app.patch('/api/v1/presence/{user_id}')
async def update_presence(user_id: UUID, payload: dict[str, str], claims: dict = Depends(require_admin), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    status = payload.get('status')
    if status not in {'available', 'away', 'ooo'}:
        raise HTTPException(status_code=400, detail='Status must be available, away or ooo.')
    user = await db.get(StaffUser, user_id)
    if user is None:
        raise HTTPException(status_code=404, detail='User not found.')
    now = datetime.now(timezone.utc)
    presence = await db.get(StaffPresence, user_id)
    if presence is None:
        presence = StaffPresence(user_id=user_id, status=status, manual_status=status if status in {'away', 'ooo'} else None, last_seen_at=now if status == 'available' else None, active_seconds_today=0, active_date=now.date())
        db.add(presence)
    else:
        presence.status = status
        presence.manual_status = status if status in {'away', 'ooo'} else None
        presence.last_seen_at = now if status == 'available' else presence.last_seen_at
        presence.updated_at = now
    await write_audit(db, claims, 'presence.updated', 'staff_presence', user_id, {'status': status})
    await db.commit()
    await db.refresh(presence)
    return {'presence': serialize_presence(user, presence, now)}


@app.get('/api/v1/command-centre')
async def command_centre(limit: int = Query(default=500, ge=1, le=1000), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict:
    """Return the signed-in recruiter's daily work queue and measurable activity."""
    user_id = UUID(claims['id'])
    now = datetime.now(timezone.utc)
    day_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    day_end = day_start + timedelta(days=1)
    task_scope = select(RecruiterTask).where(RecruiterTask.assignee_id == user_id, RecruiterTask.status != 'Completed').order_by(RecruiterTask.due_at.asc().nulls_last())
    task_scope = restrict_task_scope(task_scope, RecruiterTask.candidate_id, RecruiterTask.role_id, RecruiterTask.client_id, claims).limit(limit)
    tasks = list((await db.execute(task_scope)).scalars().all())
    interview_scope = select(Application, Candidate).join(Candidate, Application.candidate_id == Candidate.id).where(Application.assigned_to == user_id, Application.interview_date >= day_start.date(), Application.interview_date < day_end.date()).order_by(Application.interview_date.asc()).limit(limit)
    interviews = [
        {'application_id': application.id, 'candidate_id': candidate.id, 'candidate_name': candidate.full_name if is_displayable_candidate_name(candidate.full_name) else None, 'status': application.status, 'interview_date': application.interview_date}
        for application, candidate in (await db.execute(interview_scope)).all()
    ]
    completed_today = await db.scalar(select(func.count()).select_from(RecruiterTask).where(RecruiterTask.assignee_id == user_id, RecruiterTask.status == 'Completed', RecruiterTask.updated_at >= day_start, RecruiterTask.updated_at < day_end)) or 0
    assigned_candidates = await db.scalar(select(func.count()).select_from(Application).where(Application.assigned_to == user_id, Application.status.not_in(['Rejected', 'Selected']))) or 0
    submissions_today = await db.scalar(select(func.count()).select_from(ClientSubmission).where(ClientSubmission.submitted_by == user_id, ClientSubmission.submitted_at >= day_start, ClientSubmission.submitted_at < day_end)) or 0
    overdue = [task for task in tasks if task.due_at and task.due_at < now]
    def serialize_task(task: RecruiterTask) -> dict:
        return {'id': task.id, 'title': task.title, 'task_type': task.task_type, 'due_at': task.due_at, 'status': task.status, 'notes': task.notes}
    return {
        'date': day_start.date(),
        'tasks': [serialize_task(task) for task in tasks],
        'overdue_tasks': [serialize_task(task) for task in overdue],
        'scheduled_interviews': interviews,
        'pending_calls': [serialize_task(task) for task in tasks if task.task_type in {'candidate_call', 'client_follow_up', 'feedback_collection', 'interview_confirmation'}],
        'performance': {'open_tasks': len(tasks), 'overdue_tasks': len(overdue), 'assigned_candidates': assigned_candidates, 'completed_tasks_today': completed_today, 'submissions_today': submissions_today},
        'scope': 'personal',
    }


@app.get('/api/v1/team-command-centre')
async def team_command_centre(limit: int = Query(default=250, ge=1, le=500), claims: dict = Depends(require_hr), db: AsyncSession = Depends(get_db)) -> dict[str, object]:
    if claims.get('role') == 'hr_executive':
        raise HTTPException(status_code=403, detail='HR Lead access required.')
    task_scope = select(RecruiterTask, StaffUser).outerjoin(StaffUser, StaffUser.id == RecruiterTask.assignee_id).where(RecruiterTask.status != 'Completed').order_by(RecruiterTask.due_at.asc().nulls_last()).limit(limit)
    task_rows = (await db.execute(task_scope)).all()
    team = list((await db.execute(select(StaffUser).where(StaffUser.role.in_(['hr_lead', 'hr_executive'])).order_by(StaffUser.full_name.asc()))).scalars().all())
    task_count_rows = (await db.execute(select(RecruiterTask.assignee_id, func.count(RecruiterTask.id)).where(RecruiterTask.status != 'Completed').group_by(RecruiterTask.assignee_id))).all()
    task_counts = {assignee_id: count for assignee_id, count in task_count_rows if assignee_id}
    return {
        'tasks': [{'id': task.id, 'title': task.title, 'task_type': task.task_type, 'assignee_id': task.assignee_id, 'assignee_name': assignee.full_name if assignee else None, 'due_at': task.due_at, 'status': task.status, 'notes': task.notes} for task, assignee in task_rows],
        'workload': [{'user_id': user.id, 'full_name': user.full_name, 'role': user.role, 'open_tasks': task_counts.get(user.id, 0)} for user in team],
        'scope': 'team',
    }


@app.get('/api/v1/reports/productivity')
async def productivity_report(
    from_date: date | None = Query(default=None),
    to_date: date | None = Query(default=None),
    claims: dict = Depends(require_hr),
    db: AsyncSession = Depends(get_db),
) -> dict[str, object]:
    if claims.get('role') == 'hr_executive':
        raise HTTPException(status_code=403, detail='HR Lead access required.')
    today = datetime.now(timezone.utc).date()
    period_start = from_date or today.replace(day=1)
    period_end = to_date or today
    if period_start > period_end:
        raise HTTPException(status_code=400, detail='from_date must not be after to_date.')
    period_end_exclusive = datetime.combine(period_end + timedelta(days=1), datetime.min.time(), tzinfo=timezone.utc)
    period_start_at = datetime.combine(period_start, datetime.min.time(), tzinfo=timezone.utc)
    members = list((await db.execute(select(StaffUser).where(StaffUser.role.in_(['hr_lead', 'hr_executive'])).order_by(StaffUser.full_name.asc()))).scalars().all())
    rows: list[dict[str, object]] = []
    for member in members:
        completed_tasks = await db.scalar(select(func.count()).select_from(RecruiterTask).where(RecruiterTask.assignee_id == member.id, RecruiterTask.status == 'Completed', RecruiterTask.updated_at >= period_start_at, RecruiterTask.updated_at < period_end_exclusive)) or 0
        open_tasks = await db.scalar(select(func.count()).select_from(RecruiterTask).where(RecruiterTask.assignee_id == member.id, RecruiterTask.status != 'Completed')) or 0
        overdue_tasks = await db.scalar(select(func.count()).select_from(RecruiterTask).where(RecruiterTask.assignee_id == member.id, RecruiterTask.status != 'Completed', RecruiterTask.due_at < datetime.now(timezone.utc))) or 0
        active_candidates = await db.scalar(select(func.count()).select_from(Application).where(Application.assigned_to == member.id, Application.status.not_in(['Rejected', 'Selected']))) or 0
        submissions = await db.scalar(select(func.count()).select_from(ClientSubmission).where(ClientSubmission.submitted_by == member.id, ClientSubmission.submitted_at >= period_start_at, ClientSubmission.submitted_at < period_end_exclusive)) or 0
        rows.append({'user_id': member.id, 'full_name': member.full_name, 'role': member.role, 'completed_tasks': completed_tasks, 'open_tasks': open_tasks, 'overdue_tasks': overdue_tasks, 'active_candidates': active_candidates, 'submissions': submissions})
    return {'from_date': period_start, 'to_date': period_end, 'rows': rows}
