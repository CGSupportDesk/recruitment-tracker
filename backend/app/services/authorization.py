from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import or_, select

from ..models import Application, Candidate, Client, Role


def ensure_hr(claims: dict) -> dict:
    if claims.get('role') not in {'admin', 'hr_lead', 'hr_executive'}:
        raise HTTPException(status_code=403, detail='HR access required.')
    return claims


def ensure_admin(claims: dict) -> dict:
    if claims.get('role') != 'admin':
        raise HTTPException(status_code=403, detail='Admin access required.')
    return claims


def restrict_candidate_scope(statement, claims: dict):
    if claims.get('role') == 'hr_executive':
        user_id = UUID(claims['id'])
        statement = statement.where(or_(Candidate.owner_id == user_id, Candidate.applications.any(Application.assigned_to == user_id)))
    return statement


def restrict_candidate_or_unlinked_scope(statement, candidate_column, claims: dict):
    """Limit candidate-linked rows while retaining rows that have no candidate."""
    if claims.get('role') == 'hr_executive':
        user_id = UUID(claims['id'])
        statement = statement.where(or_(
            candidate_column.is_(None),
            Candidate.owner_id == user_id,
            Candidate.applications.any(Application.assigned_to == user_id),
        ))
    return statement


def restrict_task_scope(statement, candidate_column, role_column, client_column, claims: dict):
    """Keep executive task views limited to currently visible candidate/role/client records."""
    if claims.get('role') == 'hr_executive':
        user_id = UUID(claims['id'])
        visible_candidate_ids = select(Candidate.id).where(or_(
            Candidate.owner_id == user_id,
            Candidate.applications.any(Application.assigned_to == user_id),
        ))
        visible_role_ids = select(Application.role_id).where(Application.assigned_to == user_id)
        visible_client_ids = select(Role.client_id).join(Application, Application.role_id == Role.id).where(Application.assigned_to == user_id)
        statement = statement.where(
            candidate_column.is_(None) | candidate_column.in_(visible_candidate_ids),
            role_column.is_(None) | role_column.in_(visible_role_ids),
            client_column.is_(None) | client_column.in_(visible_client_ids),
        )
    return statement


def restrict_role_scope(statement, claims: dict):
    """Limit role reads for HR Executives to roles on their assigned applications."""
    if claims.get('role') == 'hr_executive':
        user_id = UUID(claims['id'])
        statement = statement.where(Role.id.in_(select(Application.role_id).where(Application.assigned_to == user_id)))
    return statement


def restrict_client_scope(statement, claims: dict):
    """Limit client reads for HR Executives to clients on their assigned roles."""
    if claims.get('role') == 'hr_executive':
        user_id = UUID(claims['id'])
        statement = statement.where(Client.id.in_(
            select(Role.client_id).join(Application, Application.role_id == Role.id).where(Application.assigned_to == user_id)
        ))
    return statement


def restrict_communication_scope(statement, client_column, claims: dict):
    """Limit communication history to visible candidates or assigned clients."""
    if claims.get('role') == 'hr_executive':
        user_id = UUID(claims['id'])
        visible_candidate = or_(
            Candidate.owner_id == user_id,
            Candidate.applications.any(Application.assigned_to == user_id),
        )
        visible_client = client_column.in_(
            select(Role.client_id).join(Application, Application.role_id == Role.id).where(Application.assigned_to == user_id)
        )
        statement = statement.where(or_(visible_candidate, visible_client))
    return statement
