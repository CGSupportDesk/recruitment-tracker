import { continuityId, db, ensureContinuityTables, handleApiError, isMissingColumnError, legacyApiDisabled, methodNotAllowed, readBody, send, setPublicCors, type ApiRequest, type ApiResponse } from '../server/_shared.js';
import { extractResumeProfile } from '../server/resumeExtraction.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  setPublicCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).json({});
  if (legacyApiDisabled(req, res)) return;
  try {
    if (req.method === 'POST') {
      const body = readBody<Record<string, unknown>>(req);
      const required = ['role_id', 'candidate_name', 'candidate_email', 'candidate_phone'];
      if (required.some((field) => typeof body[field] !== 'string' || !String(body[field]).trim())) {
        return send(res, 400, { error: 'Role, name, email and phone are required.' });
      }
      const sql = db();
      const roles = await sql.query("select id from public.roles where id = $1 and role_status in ('Open', 'In Progress')", [body.role_id]);
      if (!roles.length) return send(res, 404, { error: 'This role is no longer accepting applications.' });
      const resumeUrl = typeof body.resume_url === 'string' ? body.resume_url : '';
      const rows = await sql.query(
        `insert into public.candidate_submissions
          (role_id, candidate_name, candidate_email, candidate_phone, resume_url, source, status, remarks)
         values ($1, $2, $3, $4, $5, 'career_portal', 'New', 'Application submitted through the careers portal')
         returning id`,
        [body.role_id, body.candidate_name, body.candidate_email, body.candidate_phone, resumeUrl || null],
      );
      if (resumeUrl.startsWith('data:')) {
        const continuitySql = await ensureContinuityTables();
        const mimeType = /^data:([^;]+);/i.exec(resumeUrl)?.[1] || 'application/octet-stream';
        const filename = typeof body.filename === 'string' && body.filename.trim() ? body.filename.trim() : (mimeType === 'application/pdf' ? 'career-resume.pdf' : 'career-resume.docx');
        const resumeId = continuityId();
        let extracted: Awaited<ReturnType<typeof extractResumeProfile>> | null = null;
        let extractionStatus = 'complete';
        let warnings: string[] = [];
        try {
          extracted = await extractResumeProfile(resumeUrl, mimeType);
          warnings = extracted.warnings;
        } catch (reason) {
          extractionStatus = 'failed';
          warnings = [reason instanceof Error ? reason.message : 'Resume extraction failed; HR review is required.'];
        }
        const email = extracted?.email || String(body.candidate_email);
        const phone = extracted?.phone || String(body.candidate_phone);
        const duplicateRows = await continuitySql.query('select id from public.continuity_resume_intake where (email is not null and lower(email) = lower($1)) or (phone is not null and phone = $2) limit 1', [email, phone]);
        if (duplicateRows.length) warnings.push(`Possible duplicate resume profile: ${duplicateRows[0].id}`);
        await continuitySql.query(`insert into public.continuity_resume_intake
          (id,application_id,original_filename,mime_type,size_bytes,data_url,full_name,email,phone,location,skills,experience_years,job_titles,previous_companies,education,certifications,keywords,extracted_text,extraction_status,extraction_review_required,extraction_warnings)
          values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,true,$20)`, [resumeId, rows[0].id, filename, mimeType, Buffer.byteLength(resumeUrl, 'utf8'), resumeUrl, extracted?.full_name || String(body.candidate_name), email, phone, extracted?.location ?? null, extracted?.skills ?? null, extracted?.experience_years ?? null, extracted?.job_titles ?? null, extracted?.previous_companies ?? null, extracted?.education ?? null, extracted?.certifications ?? null, extracted?.keywords ?? null, extracted?.extracted_text ?? null, extractionStatus, JSON.stringify(warnings)]);
      }
      return send(res, 201, { application: { id: rows[0].id } });
    }
    if (req.method === 'GET') {
      const sql = db();
      let rows;
      try {
        rows = await sql.query("select r.id, r.job_title, r.job_location, r.experience_required, r.required_skills, r.qualifications, r.job_description, r.openings, 'Confidential client' as client_name from public.roles r where r.role_status in ('Open', 'In Progress') order by r.role_received_date desc");
      } catch (reason) {
        if (!isMissingColumnError(reason)) throw reason;
        // Older Neon deployments predate the matching-fields migration. Keep
        // the career portal available and return null optional fields until the
        // migration is applied; never expose the client identity as a fallback.
        rows = await sql.query("select r.id, r.job_title, r.job_location, r.experience_required, null::text as required_skills, null::text as qualifications, r.job_description, r.openings, 'Confidential client' as client_name from public.roles r where r.role_status in ('Open', 'In Progress') order by r.role_received_date desc");
      }
      return send(res, 200, { roles: rows });
    }
    return methodNotAllowed(res);
  } catch (reason) {
    handleApiError(res, reason);
  }
}
