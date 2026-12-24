export type ClientStatus = 'Active' | 'Inactive' | 'On Hold';
export type RolePriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type RoleStatus = 'Open' | 'In Progress' | 'On Hold' | 'Filled' | 'Closed' | 'Cancelled';
export type CandidateStatus = 'New' | 'Screening' | 'Assigned' | 'Interview Scheduled' | 'Interviewed' | 'Pending' | 'Selected' | 'Rejected' | 'On Hold';
export type StaffRole = 'admin' | 'hr_lead' | 'hr_executive';

export interface Client {
  id: string;
  client_name: string;
  onboarding_date: string;
  contact_person: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  client_status: ClientStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Role {
  id: string;
  client_id: string;
  job_title: string;
  role_received_date: string;
  budget: string | null;
  openings: number;
  experience_required: string | null;
  required_skills: string | null;
  job_location: string | null;
  qualifications: string | null;
  priority: RolePriority;
  role_status: RoleStatus;
  job_description: string | null;
  internal_notes: string | null;
  completion_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface CandidateSubmission {
  id: string;
  candidate_entity_id?: string;
  role_id: string;
  candidate_name: string;
  date_shared: string;
  status: CandidateStatus;
  remarks: string | null;
  candidate_email?: string | null;
  candidate_phone?: string | null;
  resume_url?: string | null;
  resume_id?: string | null;
  resume_filename?: string | null;
  resume_mime_type?: string | null;
  source?: 'career_portal' | 'hr_lead' | 'role_submission';
  assigned_to?: string | null;
  assigned_name?: string | null;
  interview_comments?: string | null;
  interview_date?: string | null;
  created_at: string;
  updated_at: string;
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Half day - first half' | 'Half day - second half' | 'Leave';

export interface StaffAttendance {
  id: string;
  user_id: string;
  attendance_date: string;
  status: AttendanceStatus;
  remark: string | null;
  full_name?: string;
  username?: string;
}

export interface Profile {
  id: string;
  username: string;
  full_name: string | null;
  role: StaffRole;
  created_at: string;
  updated_at: string;
}

export interface ClientStats {
  activeRoles: number;
  totalRoles: number;
  candidatesShared: number;
}

export interface CandidateCounts {
  total: number;
  pending: number;
  selected: number;
  rejected: number;
}
