from datetime import date, datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator


class ChatMessageCreate(BaseModel):
    message: str = Field(min_length=1, max_length=2000)

    @field_validator('message')
    @classmethod
    def message_must_contain_text(cls, value: str) -> str:
        normalized = value.strip()
        if not normalized:
            raise ValueError('Message must contain non-whitespace text.')
        return normalized


class AIAssistRequest(BaseModel):
    mode: Literal['polish_note', 'summarize_note', 'next_actions', 'guidebook', 'cv_match', 'linkedin_post', 'recruiter_quiz', 'guidebook_question']
    content: str = Field(min_length=1, max_length=6000)


class CandidateProfileResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: UUID
    full_name: str | None
    # Resume extraction is intentionally lossless and may contain a malformed
    # address from an existing document. Keep the read model tolerant so one
    # bad extracted value cannot make an entire search page fail with 500.
    # CandidateUpdate and application input remain strict EmailStr fields.
    email: str | None
    phone: str | None
    location: str | None
    skills: str | None
    experience_years: int | None
    job_titles: str | None
    previous_companies: str | None
    education: str | None
    certifications: str | None
    keywords: str | None
    extraction_status: str
    extraction_review_required: bool
    extraction_warnings: str | None
    availability_status: str | None
    resume_id: UUID | None = None
    resume_filename: str | None = None
    resume_mime_type: str | None = None
    created_at: datetime


class CandidateUpdate(BaseModel):
    full_name: str | None = Field(default=None, max_length=255)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=64)
    location: str | None = Field(default=None, max_length=255)
    skills: str | None = None
    experience_years: int | None = Field(default=None, ge=0, le=80)
    job_titles: str | None = None
    previous_companies: str | None = None
    education: str | None = None
    certifications: str | None = None
    keywords: str | None = None


CandidateApplicationStatus = Literal['New', 'Screening', 'Assigned', 'Interview Scheduled', 'Interviewed', 'Pending', 'Selected', 'Rejected', 'On Hold']


class ApplicationUpdate(BaseModel):
    status: CandidateApplicationStatus | None = None
    assigned_to: UUID | None = None
    interview_date: date | None = None
    interview_comments: str | None = None
    date_shared: date | None = None


class ApplicationAssignment(BaseModel):
    assigned_to: UUID | None = None
    auto_assign: bool = False


class ManualApplicationCreate(BaseModel):
    role_id: UUID
    candidate_name: str = Field(min_length=1, max_length=255)
    candidate_email: EmailStr | None = None
    candidate_phone: str | None = Field(default=None, max_length=64)
    status: CandidateApplicationStatus = 'New'
    interview_comments: str | None = None
    date_shared: date | None = None


class ExistingProfileApplicationCreate(BaseModel):
    """Link an already-ingested resume profile to a role without re-uploading it."""
    role_id: UUID
    candidate_id: UUID
    status: CandidateApplicationStatus = 'New'
    interview_comments: str | None = None
    date_shared: date | None = None


class SearchResponse(BaseModel):
    items: list[CandidateProfileResponse]
    # Oracle search is optimized for fast page retrieval and reports whether a
    # following page exists instead of forcing an exact full-result count on
    # every request. Continuity mode may still provide an exact total.
    total: int | None = None
    page: int = 1
    page_size: int = 25
    has_more: bool = False


class RoleCreate(BaseModel):
    client_id: UUID | None = None
    title: str = Field(min_length=1, max_length=255)
    received_date: date | None = None
    budget: str | None = Field(default=None, max_length=128)
    openings: int = Field(default=1, ge=1, le=10000)
    priority: Literal['Low', 'Medium', 'High', 'Urgent'] = 'Medium'
    status: Literal['Open', 'In Progress', 'On Hold', 'Filled', 'Closed', 'Cancelled'] = 'Open'
    required_skills: str | None = None
    min_experience_years: int | None = Field(default=None, ge=0, le=80)
    location: str | None = None
    qualifications: str | None = None
    description: str | None = None
    internal_notes: str | None = None


class RoleUpdate(BaseModel):
    client_id: UUID | None = None
    title: str | None = Field(default=None, min_length=1, max_length=255)
    received_date: date | None = None
    budget: str | None = Field(default=None, max_length=128)
    openings: int | None = Field(default=None, ge=1, le=10000)
    priority: Literal['Low', 'Medium', 'High', 'Urgent'] | None = None
    required_skills: str | None = None
    min_experience_years: int | None = Field(default=None, ge=0, le=80)
    location: str | None = None
    qualifications: str | None = None
    description: str | None = None
    status: Literal['Open', 'In Progress', 'On Hold', 'Filled', 'Closed', 'Cancelled'] | None = None
    internal_notes: str | None = None
    completion_date: date | None = None


class MatchExplanation(BaseModel):
    candidate_id: UUID
    candidate_name: str | None
    score: float
    components: dict[str, float]
    matched_skills: list[str]
    missing_skills: list[str]
    reasons: list[str]
    availability: str | None


class ClientSubmissionCreate(BaseModel):
    candidate_id: UUID
    role_id: UUID
    client_id: UUID | None = None
    candidate_summary: str = Field(min_length=1)
    resume_id: UUID | None = None
    jd_shared: bool = False
    interview_tips_shared: bool = False


class ClientSubmissionUpdate(BaseModel):
    client_response: str | None = None
    response_status: Literal['Awaiting response', 'Interested', 'Interview requested', 'Rejected', 'Selected', 'On hold'] | None = None
    response_at: datetime | None = None


class PlacementCreate(BaseModel):
    candidate_id: UUID
    role_id: UUID
    client_id: UUID | None = None
    status: Literal['Offer extended', 'Offer accepted', 'Joined', 'Placed', 'Replacement required', 'Exited'] = 'Offer extended'
    offer_date: date | None = None
    joining_date: date | None = None
    placement_date: date | None = None
    replacement_until: date | None = None
    salary: float | None = Field(default=None, ge=0)
    fee_amount: float | None = Field(default=None, ge=0)
    invoice_number: str | None = Field(default=None, max_length=128)
    invoice_status: Literal['Not invoiced', 'Draft', 'Sent', 'Partially paid', 'Paid', 'Overdue'] = 'Not invoiced'
    invoice_date: date | None = None
    payment_due_date: date | None = None
    payment_received_date: date | None = None
    payment_amount: float | None = Field(default=None, ge=0)
    notes: str | None = None


class PlacementUpdate(BaseModel):
    status: Literal['Offer extended', 'Offer accepted', 'Joined', 'Placed', 'Replacement required', 'Exited'] | None = None
    offer_date: date | None = None
    joining_date: date | None = None
    placement_date: date | None = None
    replacement_until: date | None = None
    salary: float | None = Field(default=None, ge=0)
    fee_amount: float | None = Field(default=None, ge=0)
    invoice_number: str | None = Field(default=None, max_length=128)
    invoice_status: Literal['Not invoiced', 'Draft', 'Sent', 'Partially paid', 'Paid', 'Overdue'] | None = None
    invoice_date: date | None = None
    payment_due_date: date | None = None
    payment_received_date: date | None = None
    payment_amount: float | None = Field(default=None, ge=0)
    notes: str | None = None


class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
    task_type: str = Field(min_length=1, max_length=64)
    status: Literal['Open', 'In Progress', 'Completed', 'Cancelled', 'On Hold'] = 'Open'
    assignee_id: UUID | None = None
    candidate_id: UUID | None = None
    client_id: UUID | None = None
    role_id: UUID | None = None
    due_at: datetime | None = None
    notes: str | None = None


class TaskUpdate(BaseModel):
    status: Literal['Open', 'In Progress', 'Completed', 'Cancelled', 'On Hold'] | None = None
    assignee_id: UUID | None = None
    due_at: datetime | None = None
    notes: str | None = None


class CommunicationCreate(BaseModel):
    candidate_id: UUID | None = None
    client_id: UUID | None = None
    channel: str = Field(pattern='^(call|whatsapp|email|meeting|note)$')
    direction: str = Field(default='outbound', pattern='^(inbound|outbound|internal)$')
    summary: str = Field(min_length=1)
    contact_at: datetime | None = None
    external_reference: str | None = None


class PublicApplicationCreate(BaseModel):
    role_id: UUID
    candidate_id: UUID
    application_token: str = Field(min_length=20, max_length=2048)
    candidate_name: str = Field(min_length=1, max_length=255)
    candidate_email: EmailStr
    candidate_phone: str = Field(min_length=1, max_length=64)
    resume_url: str


class PublicResumeUpload(BaseModel):
    filename: str
    content_type: str
    data: str


class StaffLogin(BaseModel):
    username: str
    password: str


class StaffUserCreate(BaseModel):
    username: str = Field(min_length=1, max_length=120)
    full_name: str = Field(min_length=1, max_length=255)
    password: str = Field(min_length=1)
    role: str = Field(pattern='^(admin|hr_lead|hr_executive)$')


class StaffUserUpdate(BaseModel):
    username: str | None = Field(default=None, min_length=1, max_length=120)
    full_name: str | None = Field(default=None, min_length=1, max_length=255)
    role: Literal['admin', 'hr_lead', 'hr_executive'] | None = None
    password: str | None = Field(default=None, min_length=1)


class AttendanceUpsert(BaseModel):
    user_id: UUID
    attendance_date: date
    status: Literal['Present', 'Absent', 'Half day - first half', 'Half day - second half', 'Leave']
    remark: str | None = Field(default=None, max_length=2000)


class AttendanceBatch(BaseModel):
    records: list[AttendanceUpsert] = Field(min_length=1, max_length=500)


class AttendanceSelfUpsert(BaseModel):
    attendance_date: date
    status: Literal['Present', 'Absent', 'Half day - first half', 'Half day - second half', 'Leave']
    remark: str | None = Field(default=None, max_length=2000)

    @model_validator(mode='after')
    def require_leave_remark(self):
        if self.status == 'Leave' and not (self.remark or '').strip():
            raise ValueError('Leave remark is required.')
        return self


class AttendanceApproval(BaseModel):
    user_id: UUID
    attendance_date: date
    approval_status: Literal['approved', 'rejected']
    approval_remark: str | None = Field(default=None, max_length=2000)


class AttendanceApprovalBatch(BaseModel):
    records: list[AttendanceApproval] = Field(min_length=1, max_length=500)


class ClientCreate(BaseModel):
    client_name: str = Field(min_length=1, max_length=255)
    onboarding_date: date
    contact_person: str | None = Field(default=None, max_length=255)
    contact_email: EmailStr | None = None
    contact_phone: str | None = Field(default=None, max_length=64)
    client_status: Literal['Active', 'Inactive', 'On Hold'] = 'Active'
    notes: str | None = None


class ClientUpdate(BaseModel):
    client_name: str | None = Field(default=None, min_length=1, max_length=255)
    onboarding_date: date | None = None
    contact_person: str | None = Field(default=None, max_length=255)
    contact_email: EmailStr | None = None
    contact_phone: str | None = Field(default=None, max_length=64)
    client_status: Literal['Active', 'Inactive', 'On Hold'] | None = None
    notes: str | None = None
