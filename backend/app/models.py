from datetime import date, datetime
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Index, Integer, Numeric, String, Text, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import JSONB, UUID as PGUUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    pass


class StaffUser(Base):
    __tablename__ = 'staff_users'
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    username: Mapped[str] = mapped_column(String(120), nullable=False)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False)
    session_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1, server_default='1')
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class ChatMessage(Base):
    __tablename__ = 'chat_messages'
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    sender_id: Mapped[UUID] = mapped_column(ForeignKey('staff_users.id', ondelete='RESTRICT'), nullable=False, index=True)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), index=True)


class ChatRead(Base):
    __tablename__ = 'chat_reads'
    user_id: Mapped[UUID] = mapped_column(ForeignKey('staff_users.id', ondelete='CASCADE'), primary_key=True)
    last_read_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), nullable=False)


class StaffPresence(Base):
    __tablename__ = 'staff_presence'
    user_id: Mapped[UUID] = mapped_column(ForeignKey('staff_users.id', ondelete='CASCADE'), primary_key=True)
    status: Mapped[str] = mapped_column(String(16), nullable=False, default='available')
    # Null means the status is heartbeat-driven. Away/OOO set by an Admin are
    # explicit overrides and must not be erased by the next browser heartbeat.
    manual_status: Mapped[str | None] = mapped_column(String(16))
    last_seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    active_seconds_today: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    active_date: Mapped[date] = mapped_column(Date, nullable=False, server_default=func.current_date())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class StaffAttendance(Base):
    __tablename__ = 'staff_attendance'
    __table_args__ = (UniqueConstraint('user_id', 'attendance_date', name='uq_staff_attendance_user_date'),)
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(ForeignKey('staff_users.id', ondelete='RESTRICT'), nullable=False, index=True)
    attendance_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(32), nullable=False)
    remark: Mapped[str | None] = mapped_column(Text)
    marked_by: Mapped[UUID | None] = mapped_column(ForeignKey('staff_users.id', ondelete='SET NULL'))
    approval_status: Mapped[str] = mapped_column(String(16), nullable=False, default='approved')
    approved_by: Mapped[UUID | None] = mapped_column(ForeignKey('staff_users.id', ondelete='SET NULL'))
    approved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    approval_remark: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class Client(Base):
    __tablename__ = 'clients'
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    client_name: Mapped[str] = mapped_column(String(255), nullable=False)
    onboarding_date: Mapped[date] = mapped_column(Date, nullable=False)
    contact_person: Mapped[str | None] = mapped_column(String(255))
    contact_email: Mapped[str | None] = mapped_column(String(320))
    contact_phone: Mapped[str | None] = mapped_column(String(64))
    client_status: Mapped[str] = mapped_column(String(32), default='Active')
    notes: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class AuditEvent(Base):
    __tablename__ = 'audit_events'
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    actor_id: Mapped[UUID | None] = mapped_column(ForeignKey('staff_users.id', ondelete='SET NULL'), index=True)
    action: Mapped[str] = mapped_column(String(80), nullable=False)
    entity_type: Mapped[str] = mapped_column(String(80), nullable=False)
    entity_id: Mapped[UUID | None] = mapped_column(PGUUID(as_uuid=True), index=True)
    event_metadata: Mapped[dict] = mapped_column('metadata', JSONB, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), index=True)


class Candidate(Base):
    __tablename__ = 'candidates'
    __table_args__ = (
        UniqueConstraint('resume_fingerprint', name='uq_candidates_resume_fingerprint'),
        Index('ix_candidates_email_normalized', 'email_normalized'),
        Index('ix_candidates_phone_normalized', 'phone_normalized'),
    )

    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    full_name: Mapped[str | None] = mapped_column(String(255))
    email: Mapped[str | None] = mapped_column(String(320))
    email_normalized: Mapped[str | None] = mapped_column(String(320))
    phone: Mapped[str | None] = mapped_column(String(64))
    phone_normalized: Mapped[str | None] = mapped_column(String(64))
    location: Mapped[str | None] = mapped_column(String(255))
    skills: Mapped[str | None] = mapped_column(Text)
    experience_years: Mapped[int | None] = mapped_column(Integer)
    job_titles: Mapped[str | None] = mapped_column(Text)
    previous_companies: Mapped[str | None] = mapped_column(Text)
    education: Mapped[str | None] = mapped_column(Text)
    certifications: Mapped[str | None] = mapped_column(Text)
    keywords: Mapped[str | None] = mapped_column(Text)
    extracted_text: Mapped[str | None] = mapped_column(Text)
    extraction_status: Mapped[str] = mapped_column(String(32), default='queued')
    extraction_review_required: Mapped[bool] = mapped_column(default=False)
    extraction_warnings: Mapped[str | None] = mapped_column(Text)
    availability_status: Mapped[str | None] = mapped_column(String(32), default='Unknown')
    owner_id: Mapped[UUID | None] = mapped_column(ForeignKey('staff_users.id', ondelete='RESTRICT'), index=True)
    resume_fingerprint: Mapped[str] = mapped_column(String(64), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    resumes: Mapped[list['Resume']] = relationship(back_populates='candidate', cascade='all, delete-orphan')
    applications: Mapped[list['Application']] = relationship(back_populates='candidate', cascade='all, delete-orphan')


class Resume(Base):
    __tablename__ = 'resumes'
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    candidate_id: Mapped[UUID] = mapped_column(ForeignKey('candidates.id', ondelete='CASCADE'), nullable=False)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    storage_key: Mapped[str] = mapped_column(String(512), nullable=False, unique=True)
    mime_type: Mapped[str] = mapped_column(String(128), nullable=False)
    size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)
    fingerprint: Mapped[str] = mapped_column(String(64), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    candidate: Mapped[Candidate] = relationship(back_populates='resumes')


class Application(Base):
    __tablename__ = 'applications'
    __table_args__ = (
        UniqueConstraint('candidate_id', 'role_id', name='uq_applications_candidate_role'),
        Index('ix_applications_assigned_status', 'assigned_to', 'status'),
        Index('ix_applications_assigned_interview', 'assigned_to', 'interview_date'),
        Index('ix_applications_created', 'created_at'),
    )
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    candidate_id: Mapped[UUID] = mapped_column(ForeignKey('candidates.id', ondelete='CASCADE'), nullable=False)
    role_id: Mapped[UUID | None] = mapped_column(ForeignKey('roles.id', ondelete='RESTRICT'))
    source: Mapped[str] = mapped_column(String(32), default='career_portal')
    status: Mapped[str] = mapped_column(String(64), default='New')
    assigned_to: Mapped[UUID | None] = mapped_column(ForeignKey('staff_users.id', ondelete='RESTRICT'))
    interview_comments: Mapped[str | None] = mapped_column(Text)
    interview_date: Mapped[date | None] = mapped_column(Date)
    shared_date: Mapped[date] = mapped_column(Date, server_default=func.current_date())
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    candidate: Mapped[Candidate] = relationship(back_populates='applications')


class CandidateEvent(Base):
    __tablename__ = 'candidate_events'
    __table_args__ = (Index('ix_candidate_events_candidate_created', 'candidate_id', 'created_at'),)
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    candidate_id: Mapped[UUID] = mapped_column(ForeignKey('candidates.id', ondelete='CASCADE'), nullable=False)
    event_type: Mapped[str] = mapped_column(String(64), nullable=False)
    payload: Mapped[dict] = mapped_column(JSONB, nullable=False)
    created_by: Mapped[UUID | None] = mapped_column(ForeignKey('staff_users.id', ondelete='SET NULL'))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Role(Base):
    __tablename__ = 'roles'
    __table_args__ = (
        Index('ix_roles_status_received', 'status', 'received_date'),
    )
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    client_id: Mapped[UUID | None] = mapped_column(ForeignKey('clients.id', ondelete='RESTRICT'), index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    received_date: Mapped[date] = mapped_column(Date, default=date.today)
    budget: Mapped[str | None] = mapped_column(String(128))
    openings: Mapped[int] = mapped_column(Integer, default=1)
    priority: Mapped[str] = mapped_column(String(16), default='Medium')
    required_skills: Mapped[str | None] = mapped_column(Text)
    min_experience_years: Mapped[int | None] = mapped_column(Integer)
    location: Mapped[str | None] = mapped_column(String(255))
    qualifications: Mapped[str | None] = mapped_column(Text)
    description: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(32), default='Open')
    internal_notes: Mapped[str | None] = mapped_column(Text)
    completion_date: Mapped[date | None] = mapped_column(Date)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class ClientSubmission(Base):
    __tablename__ = 'client_submissions'
    __table_args__ = (
        UniqueConstraint('candidate_id', 'role_id', name='uq_client_submissions_candidate_role'),
        Index('ix_client_submissions_submitted_at', 'submitted_at'),
    )

    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    candidate_id: Mapped[UUID] = mapped_column(ForeignKey('candidates.id', ondelete='CASCADE'), nullable=False)
    role_id: Mapped[UUID] = mapped_column(ForeignKey('roles.id', ondelete='RESTRICT'), nullable=False)
    client_id: Mapped[UUID | None] = mapped_column(ForeignKey('clients.id', ondelete='RESTRICT'), index=True)
    submitted_by: Mapped[UUID | None] = mapped_column(ForeignKey('staff_users.id', ondelete='SET NULL'))
    submitted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    candidate_summary: Mapped[str | None] = mapped_column(Text)
    resume_id: Mapped[UUID | None] = mapped_column(ForeignKey('resumes.id', ondelete='set null'))
    jd_shared: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default='false')
    interview_tips_shared: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, server_default='false')
    client_response: Mapped[str | None] = mapped_column(Text)
    response_status: Mapped[str] = mapped_column(String(64), default='Awaiting response')
    response_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Placement(Base):
    __tablename__ = 'placements'
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    candidate_id: Mapped[UUID] = mapped_column(ForeignKey('candidates.id', ondelete='CASCADE'), nullable=False, index=True)
    role_id: Mapped[UUID] = mapped_column(ForeignKey('roles.id', ondelete='RESTRICT'), nullable=False, index=True)
    client_id: Mapped[UUID | None] = mapped_column(ForeignKey('clients.id', ondelete='RESTRICT'), index=True)
    status: Mapped[str] = mapped_column(String(32), default='Offer extended')
    offer_date: Mapped[date | None] = mapped_column(Date)
    joining_date: Mapped[date | None] = mapped_column(Date)
    placement_date: Mapped[date | None] = mapped_column(Date)
    replacement_until: Mapped[date | None] = mapped_column(Date)
    salary: Mapped[Decimal | None] = mapped_column(Numeric(14, 2))
    fee_amount: Mapped[Decimal | None] = mapped_column(Numeric(14, 2))
    invoice_number: Mapped[str | None] = mapped_column(String(128))
    invoice_status: Mapped[str] = mapped_column(String(32), default='Not invoiced')
    invoice_date: Mapped[date | None] = mapped_column(Date)
    payment_due_date: Mapped[date | None] = mapped_column(Date)
    payment_received_date: Mapped[date | None] = mapped_column(Date)
    payment_amount: Mapped[Decimal | None] = mapped_column(Numeric(14, 2))
    notes: Mapped[str | None] = mapped_column(Text)
    created_by: Mapped[UUID | None] = mapped_column(ForeignKey('staff_users.id', ondelete='SET NULL'))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class RecruiterTask(Base):
    __tablename__ = 'recruiter_tasks'
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    task_type: Mapped[str] = mapped_column(String(64), nullable=False)
    assignee_id: Mapped[UUID | None] = mapped_column(ForeignKey('staff_users.id', ondelete='RESTRICT'))
    candidate_id: Mapped[UUID | None] = mapped_column(ForeignKey('candidates.id', ondelete='set null'))
    client_id: Mapped[UUID | None] = mapped_column(ForeignKey('clients.id', ondelete='RESTRICT'), index=True)
    role_id: Mapped[UUID | None] = mapped_column(ForeignKey('roles.id', ondelete='set null'))
    due_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    status: Mapped[str] = mapped_column(String(32), default='Open')
    notes: Mapped[str | None] = mapped_column(Text)
    created_by: Mapped[UUID | None] = mapped_column(ForeignKey('staff_users.id', ondelete='SET NULL'))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())


class Communication(Base):
    __tablename__ = 'communications'
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    candidate_id: Mapped[UUID | None] = mapped_column(ForeignKey('candidates.id', ondelete='set null'))
    client_id: Mapped[UUID | None] = mapped_column(ForeignKey('clients.id', ondelete='RESTRICT'), index=True)
    channel: Mapped[str] = mapped_column(String(32), nullable=False)
    direction: Mapped[str] = mapped_column(String(16), default='outbound')
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    contact_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    external_reference: Mapped[str | None] = mapped_column(String(255))
    created_by: Mapped[UUID | None] = mapped_column(ForeignKey('staff_users.id', ondelete='SET NULL'))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
