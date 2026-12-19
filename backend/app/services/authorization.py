from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import or_

from ..models import Application, Candidate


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
