import { continuityId, db, ensureContinuityTables, handleApiError, isMissingColumnError, legacyApiDisabled, methodNotAllowed, normalizeRows, readBody, requireAuth, send, type ApiRequest, type ApiResponse } from '../server/_shared.js';
import { extractResumeProfile } from '../server/resumeExtraction.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;

  try {
    const profile = requireAuth(req);
    const sql = db();
    const resource = typeof req.query.resource === 'string' ? req.query.resource : '';
    if (resource) {
      const continuitySql = await ensureContinuityTables();
      if (resource === 'applications' && req.method === 'GET') {
        const page = Math.max(Number(req.query.page ?? 1) || 1, 1);
        const pageSize = Math.min(Math.max(Number(req.query.page_size ?? 500) || 500, 1), 500);
        const values: unknown[] = [];
        const predicates = ['true'];
        if (typeof req.query.status === 'string') { values.push(req.query.status); predicates.push(`c.status = $${values.length}`); }
        if (typeof req.query.query === 'string' && req.query.query.trim()) {
          values.push(`%${req.query.query.trim()}%`);
          const placeholder = `$${values.length}`;
          predicates.push(`(c.candidate_name ilike ${placeholder} or c.candidate_email ilike ${placeholder} or c.candidate_phone ilike ${placeholder} or r.job_title ilike ${placeholder})`);
        }
        if (profile.role === 'hr_executive') { values.push(profile.id); predicates.push(`c.assigned_to = $${values.length}`); }
        const where = predicates.join(' and ');
        const count = await sql.query(`select count(*)::int as total from public.candidate_submissions c left join public.roles r on r.id = c.role_id where ${where}`, values);
        const rows = await sql.query(`select c.id, c.id as candidate_id, c.role_id, c.candidate_name, c.status, c.interview_date, c.interview_comments, c.assigned_to, r.job_title as role_title from public.candidate_submissions c left join public.roles r on r.id = c.role_id where ${where} order by c.date_shared desc limit $${values.length + 1} offset $${values.length + 2}`, [...values, pageSize, (page - 1) * pageSize]);
        return send(res, 200, { applications: rows, total: count[0]?.total ?? 0, page, page_size: pageSize });
      }
      if (resource === 'candidate-history' && req.method === 'GET') {
        const candidateId = typeof req.query.candidate_id === 'string' ? req.query.candidate_id : null;
        if (!candidateId) return send(res, 400, { error: 'Candidate id is required.' });
        const candidateRows = await sql.query('select c.*, r.job_title as role_title from public.candidate_submissions c left join public.roles r on r.id = c.role_id where c.id = $1 limit 1', [candidateId]);
        const candidate = candidateRows[0];
        if (!candidate) return send(res, 404, { error: 'Candidate not found.' });
        if (profile.role === 'hr_executive' && candidate.assigned_to !== profile.id) return send(res, 403, { error: 'You can only view history for candidates assigned to you.' });
        const [communications, submissions, placements] = await Promise.all([
          continuitySql.query('select * from public.continuity_communications where candidate_id = $1 order by contact_at asc nulls last, created_at asc', [candidateId]),
          continuitySql.query('select * from public.client_submissions where candidate_id = $1 order by submitted_at asc', [candidateId]),
          continuitySql.query('select * from public.continuity_placements where candidate_id = $1 order by created_at asc', [candidateId]),
        ]);
        const events = [
          { id: `candidate-created-${candidate.id}`, event_type: 'candidate.created', payload: { candidate_name: candidate.candidate_name, role_title: candidate.role_title, source: candidate.source, status: candidate.status }, created_by: null, created_at: candidate.created_at },
          { id: `candidate-updated-${candidate.id}`, event_type: 'candidate.updated', payload: { status: candidate.status, interview_date: candidate.interview_date, interview_comments: candidate.interview_comments, assigned_to: candidate.assigned_to, remarks: candidate.remarks }, created_by: null, created_at: candidate.updated_at },
          ...communications.map((row) => ({ id: `communication-${row.id}`, event_type: `communication.${row.channel}`, payload: row, created_by: row.created_by, created_at: row.contact_at ?? row.created_at })),
          ...submissions.map((row) => ({ id: `client-submission-${row.id}`, event_type: 'client.submission', payload: row, created_by: row.submitted_by, created_at: row.submitted_at })),
          ...placements.map((row) => ({ id: `placement-${row.id}`, event_type: 'placement.updated', payload: row, created_by: row.created_by, created_at: row.updated_at ?? row.created_at })),
        ].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
        return send(res, 200, { candidate_id: candidateId, events });
      }
      if (resource === 'client-submissions') {
        const id = typeof req.query.id === 'string' ? req.query.id : null;
        if (req.method === 'GET') {
          const page = Math.max(Number(req.query.page ?? 1) || 1, 1);
          const pageSize = Math.min(Math.max(Number(req.query.page_size ?? 50) || 50, 1), 100);
          const values: unknown[] = profile.role === 'hr_executive' ? [profile.id] : [];
          const scope = profile.role === 'hr_executive' ? 'where s.submitted_by = $1' : '';
          const count = await continuitySql.query(`select count(*)::int as total from public.client_submissions s ${scope}`, values);
          const rows = await continuitySql.query(`select s.* from public.client_submissions s ${scope} order by s.submitted_at desc limit $${values.length + 1} offset $${values.length + 2}`, [...values, pageSize, (page - 1) * pageSize]);
          return send(res, 200, { submissions: rows, total: count[0]?.total ?? 0, page, page_size: pageSize });
        }
        if (req.method === 'POST') {
          const body = readBody<Record<string, unknown>>(req);
          if (!body.candidate_id || !body.role_id || !body.candidate_summary) return send(res, 400, { error: 'Candidate, role and summary are required.' });
          if (body.jd_shared !== true || body.interview_tips_shared !== true) return send(res, 400, { error: 'Confirm that the JD and interview tips were shared before submitting the candidate.' });
          if (profile.role === 'hr_executive') {
            const visible = await sql.query('select id from public.candidate_submissions where id = $1 and assigned_to = $2 limit 1', [body.candidate_id, profile.id]);
            if (!visible.length) return send(res, 403, { error: 'You can only submit candidates assigned to you.' });
          }
          const duplicate = await continuitySql.query('select id from public.client_submissions where candidate_id = $1 and role_id = $2 limit 1', [body.candidate_id, body.role_id]);
          if (duplicate.length) return send(res, 409, { error: 'This candidate has already been submitted for this role.' });
          const rows = await continuitySql.query('insert into public.client_submissions (id,candidate_id,role_id,client_id,submitted_by,candidate_summary,jd_shared,interview_tips_shared) values ($1,$2,$3,$4,$5,$6,$7,$8) returning *', [continuityId(), body.candidate_id, body.role_id, body.client_id ?? null, profile.id, String(body.candidate_summary).trim(), true, true]);
          return send(res, 201, rows[0]);
        }
        if (req.method === 'PATCH') {
          if (!id) return send(res, 400, { error: 'Submission id is required.' });
          if (!['admin', 'hr_lead'].includes(profile.role)) return send(res, 403, { error: 'HR Lead access required.' });
          const body = readBody<Record<string, unknown>>(req);
          const rows = await continuitySql.query('update public.client_submissions set client_response = coalesce($1, client_response), response_status = coalesce($2, response_status), response_at = now() where id = $3 returning *', [body.client_response ?? null, body.response_status ?? null, id]);
          if (!rows.length) return send(res, 404, { error: 'Submission not found.' });
          return send(res, 200, { submission: rows[0] });
        }
      }
      if (resource === 'communications') {
        if (req.method === 'GET') {
          const candidateId = typeof req.query.candidate_id === 'string' ? req.query.candidate_id : null;
          const clientId = typeof req.query.client_id === 'string' ? req.query.client_id : null;
          const limit = Math.min(Math.max(Number(req.query.limit ?? 100) || 100, 1), 500);
          const offset = Math.max(Number(req.query.offset ?? 0) || 0, 0);
          const rows = await continuitySql.query('select m.* from public.continuity_communications m where ($1::uuid is null or m.candidate_id = $1) and ($2::uuid is null or m.client_id = $2) and ($3 <> \'hr_executive\' or m.created_by = $4) order by m.contact_at desc nulls last, m.created_at desc limit $5 offset $6', [candidateId, clientId, profile.role, profile.id, limit, offset]);
          return send(res, 200, rows);
        }
        if (req.method === 'POST') {
          const body = readBody<Record<string, unknown>>(req);
          const candidateId = body.candidate_id ? String(body.candidate_id) : null;
          const clientId = body.client_id ? String(body.client_id) : null;
          if (!candidateId && !clientId) return send(res, 400, { error: 'A candidate or client is required.' });
          if (!body.summary || !body.channel || !body.direction) return send(res, 400, { error: 'Channel, direction and summary are required.' });
          if (profile.role === 'hr_executive' && candidateId) {
            const visible = await sql.query('select id from public.candidate_submissions where id = $1 and assigned_to = $2 limit 1', [candidateId, profile.id]);
            if (!visible.length) return send(res, 403, { error: 'You can only record notes for candidates assigned to you.' });
          }
          const rows = await continuitySql.query('insert into public.continuity_communications (id,candidate_id,client_id,channel,direction,summary,contact_at,external_reference,created_by) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *', [continuityId(), candidateId, clientId, String(body.channel), String(body.direction), String(body.summary).trim(), body.contact_at ?? null, body.external_reference ?? null, profile.id]);
          return send(res, 201, rows[0]);
        }
      }
      if (resource === 'placements') {
        const id = typeof req.query.id === 'string' ? req.query.id : null;
        if (req.method === 'GET') {
          const page = Math.max(Number(req.query.page ?? 1) || 1, 1);
          const pageSize = Math.min(Math.max(Number(req.query.page_size ?? 50) || 50, 1), 100);
          const values: unknown[] = profile.role === 'hr_executive' ? [profile.id] : [];
          const scope = profile.role === 'hr_executive' ? 'where p.candidate_id in (select id from public.candidate_submissions where assigned_to = $1)' : '';
          const count = await continuitySql.query(`select count(*)::int as total from public.continuity_placements p ${scope}`, values);
          const rows = await continuitySql.query(`select p.* from public.continuity_placements p ${scope} order by p.created_at desc limit $${values.length + 1} offset $${values.length + 2}`, [...values, pageSize, (page - 1) * pageSize]);
          return send(res, 200, { placements: rows, total: count[0]?.total ?? 0, page, page_size: pageSize });
        }
        if (req.method === 'POST') {
          if (profile.role === 'hr_executive') return send(res, 403, { error: 'HR Lead access required.' });
          const body = readBody<Record<string, unknown>>(req);
          if (!body.candidate_id || !body.role_id) return send(res, 400, { error: 'Candidate and role are required.' });
          const rows = await continuitySql.query('insert into public.continuity_placements (id,candidate_id,role_id,client_id,status,created_by) values ($1,$2,$3,$4,$5,$6) returning *', [continuityId(), body.candidate_id, body.role_id, body.client_id ?? null, body.status ?? 'Offer extended', profile.id]);
          return send(res, 201, { placement: rows[0] });
        }
        if (req.method === 'PATCH') {
          if (!id) return send(res, 400, { error: 'Placement id is required.' });
          const body = readBody<Record<string, unknown>>(req);
          const allowed = ['status','offer_date','joining_date','placement_date','replacement_until','salary','fee_amount','invoice_number','invoice_status','invoice_date','payment_due_date','payment_received_date','payment_amount','notes'];
          const entries = Object.entries(body).filter(([key, value]) => allowed.includes(key) && value !== undefined);
          if (!entries.length) return send(res, 400, { error: 'No placement changes supplied.' });
          const assignments = entries.map(([key], index) => `${key} = $${index + 1}`).join(', ');
          const rows = await continuitySql.query(`update public.continuity_placements set ${assignments} where id = $${entries.length + 1} returning *`, [...entries.map(([, value]) => value), id]);
          if (!rows.length) return send(res, 404, { error: 'Placement not found.' });
          return send(res, 200, { placement: rows[0] });
        }
      }
      if (resource === 'command-centre' && req.method === 'GET') {
        const today = new Date().toISOString().slice(0, 10);
        const tasks = await continuitySql.query("select id,title,task_type,due_at,status,notes from public.continuity_tasks where assignee_id = $1 and status <> 'Completed' and (due_at is null or due_at::date <= $2::date) order by due_at nulls last, created_at desc limit 100", [profile.id, today]);
        const overdue = await continuitySql.query("select id,title,due_at from public.continuity_tasks where assignee_id = $1 and status <> 'Completed' and due_at < now() order by due_at asc limit 100", [profile.id]);
        const interviews = await sql.query("select id as application_id,id as candidate_id,candidate_name,status,interview_date from public.candidate_submissions where assigned_to = $1 and interview_date = $2 order by candidate_name asc", [profile.id, today]);
        const metrics = await continuitySql.query("select count(*) filter (where assignee_id = $1 and status <> 'Completed')::int as open_tasks, count(*) filter (where assignee_id = $1 and status <> 'Completed' and due_at < now())::int as overdue_tasks, count(*) filter (where status = 'Completed' and updated_at::date = $2::date and assignee_id = $1)::int as completed_tasks_today from public.continuity_tasks", [profile.id, today]);
        const assigned = await sql.query('select count(*)::int as count from public.candidate_submissions where assigned_to = $1 and status not in (\'Rejected\',\'Selected\')', [profile.id]);
        const submissions = await sql.query('select count(*)::int as count from public.candidate_submissions where assigned_to = $1 and date_shared = $2', [profile.id, today]);
        const pendingCalls = tasks.filter((task) => ['candidate_call', 'client_follow_up', 'feedback_collection', 'interview_confirmation'].includes(String(task.task_type)));
        return send(res, 200, { date: today, tasks, overdue_tasks: overdue, scheduled_interviews: interviews, pending_calls: pendingCalls, performance: { open_tasks: metrics[0]?.open_tasks ?? 0, overdue_tasks: metrics[0]?.overdue_tasks ?? 0, assigned_candidates: assigned[0]?.count ?? 0, completed_tasks_today: metrics[0]?.completed_tasks_today ?? 0, submissions_today: submissions[0]?.count ?? 0 }, scope: 'continuity' });
      }
      if (resource === 'notifications' && req.method === 'GET') {
        const now = new Date();
        const today = now.toISOString().slice(0, 10);
        const dayEnd = new Date(`${today}T23:59:59.999Z`).toISOString();
        const tasks = await continuitySql.query('select id,title,due_at from public.continuity_tasks where assignee_id = $1 and status <> \'Completed\' and due_at is not null and due_at <= $2::timestamptz order by due_at asc limit 500', [profile.id, dayEnd]);
        const interviews = await sql.query('select id,candidate_name from public.candidate_submissions where assigned_to = $1 and interview_date = $2 order by candidate_name asc limit 500', [profile.id, today]);
        const chatUnreadRows = await continuitySql.query('select count(*)::int as count from public.continuity_chat_messages where sender_id <> $1 and created_at > coalesce((select last_read_at from public.continuity_chat_reads where user_id = $1), \'epoch\'::timestamptz)', [profile.id]);
        const chatUnread = chatUnreadRows[0]?.count ?? 0;
        const notifications = [
          ...tasks.map((task) => ({ id: `task-${task.id}`, kind: 'task', title: task.title, detail: new Date(task.due_at).getTime() < now.getTime() ? 'Overdue task' : 'Due today', due_at: task.due_at, severity: new Date(task.due_at).getTime() < now.getTime() ? 'urgent' : 'normal', link: '/command-centre' })),
          ...interviews.map((interview) => ({ id: `interview-${interview.id}`, kind: 'interview', title: `Interview: ${interview.candidate_name || 'Candidate needs review'}`, detail: 'Scheduled today', due_at: now.toISOString(), severity: 'normal', link: '/command-centre' })),
        ];
        if (chatUnread) notifications.unshift({ id: 'chat-unread', kind: 'chat', title: 'New team chat messages', detail: `${chatUnread} unread message${chatUnread === 1 ? '' : 's'}`, due_at: now.toISOString(), severity: 'normal', link: '/' });
        return send(res, 200, { notifications, count: notifications.length });
      }
      if (resource === 'chat') {
        if (req.method === 'GET') {
          const limit = Math.min(Math.max(Number(req.query.limit ?? 100) || 100, 1), 200);
          const rows = await continuitySql.query('select m.id,m.sender_id,p.full_name as sender_name,m.body,m.created_at from public.continuity_chat_messages m left join public.profiles p on p.id = m.sender_id order by m.created_at desc limit $1', [limit]);
          const readRows = await continuitySql.query('select last_read_at from public.continuity_chat_reads where user_id = $1', [profile.id]);
          const lastReadAt = readRows[0]?.last_read_at ? new Date(readRows[0].last_read_at).getTime() : null;
          const unreadRows = await continuitySql.query('select count(*)::int as count from public.continuity_chat_messages where sender_id <> $1 and created_at > coalesce((select last_read_at from public.continuity_chat_reads where user_id = $1), \'epoch\'::timestamptz)', [profile.id]);
          const messages = rows.reverse().map((message) => ({ ...message, is_unread: message.sender_id !== profile.id && (lastReadAt === null || new Date(message.created_at).getTime() > lastReadAt) }));
          return send(res, 200, { messages, unread_count: unreadRows[0]?.count ?? 0 });
        }
        if (req.method === 'POST') {
          const body = readBody<Record<string, unknown>>(req);
          const message = typeof body.message === 'string' ? body.message.trim() : '';
          if (!message || message.length > 2000) return send(res, 400, { error: 'Message must be between 1 and 2,000 characters.' });
          const rows = await continuitySql.query('insert into public.continuity_chat_messages (id,sender_id,body) values ($1,$2,$3) returning id,sender_id,body,created_at', [continuityId(), profile.id, message]);
          return send(res, 201, { message: { ...rows[0], sender_name: profile.full_name || profile.username } });
        }
      }
      if (resource === 'chat-read' && req.method === 'POST') {
        await continuitySql.query('insert into public.continuity_chat_reads (user_id,last_read_at) values ($1,now()) on conflict (user_id) do update set last_read_at = excluded.last_read_at', [profile.id]);
        return send(res, 200, { read: true });
      }
      if (resource === 'presence') {
        if (req.method === 'POST') {
          const body = readBody<Record<string, unknown>>(req);
          const isActive = body.active !== false;
          await continuitySql.query(`insert into public.continuity_presence (user_id,status,last_seen_at,active_seconds_today,active_date)
            values ($1,'available',case when $2::boolean then now() else null end,0,current_date)
            on conflict (user_id) do update set
              status = case when $2::boolean and continuity_presence.status <> 'ooo' then 'available' else continuity_presence.status end,
              active_seconds_today = case when $2::boolean and continuity_presence.active_date = current_date then continuity_presence.active_seconds_today + least(greatest(coalesce(extract(epoch from (now() - continuity_presence.last_seen_at))::int, 0), 0), 60) when $2::boolean then 0 else continuity_presence.active_seconds_today end,
              active_date = case when $2::boolean then current_date else continuity_presence.active_date end,
              last_seen_at = case when $2::boolean then now() else continuity_presence.last_seen_at end, updated_at = now()`, [profile.id, isActive]);
          return send(res, 200, { ok: true });
        }
        if (profile.role !== 'admin') return send(res, 403, { error: 'Admin access required.' });
        if (req.method === 'GET') {
          const rows = await continuitySql.query(`select p.id,p.username,p.full_name,p.role,coalesce(pr.status,'available') as status,pr.last_seen_at,
            case when pr.active_date = current_date then coalesce(pr.active_seconds_today,0) else 0 end as active_seconds_today,
            case when pr.status = 'ooo' then 'ooo' when pr.last_seen_at is null or pr.last_seen_at < now() - interval '5 minutes' then 'away' else 'available' end as effective_status
            from public.profiles p left join public.continuity_presence pr on pr.user_id = p.id order by p.full_name asc`);
          return send(res, 200, { users: rows.map((row) => ({ ...row, platform_minutes_today: Math.floor(Number(row.active_seconds_today ?? 0) / 60), laptop_minutes_today: null, laptop_tracking_available: false })) });
        }
        if (req.method === 'PATCH') {
          const userId = typeof req.query.user_id === 'string' ? req.query.user_id : null;
          const body = readBody<Record<string, unknown>>(req);
          if (!userId || !['available','away','ooo'].includes(String(body.status))) return send(res, 400, { error: 'A valid user id and status are required.' });
          const rows = await continuitySql.query(`insert into public.continuity_presence (user_id,status,last_seen_at,active_date) values ($1,$2,now(),current_date)
            on conflict (user_id) do update set status = excluded.status, last_seen_at = case when excluded.status = 'available' then now() else continuity_presence.last_seen_at end, updated_at = now() returning *`, [userId, String(body.status)]);
          return send(res, 200, { presence: rows[0] });
        }
      }
      if (resource === 'team-command-centre' && req.method === 'GET') {
        const tasks = await continuitySql.query("select t.id,t.title,t.task_type,t.assignee_id,t.due_at,t.status,t.notes,p.full_name as assignee_name from public.continuity_tasks t left join public.profiles p on p.id = t.assignee_id where t.status <> 'Completed' order by t.due_at nulls last, t.created_at desc limit 100");
        const workload = await sql.query("select p.id as user_id,p.full_name,p.role,count(t.id) filter (where t.status <> 'Completed')::int as open_tasks from public.profiles p left join public.continuity_tasks t on t.assignee_id = p.id where p.role in ('hr_lead','hr_executive') group by p.id,p.full_name,p.role order by p.full_name asc");
        return send(res, 200, { tasks, workload, scope: 'continuity' });
      }
      if (resource === 'tasks') {
        const id = typeof req.query.id === 'string' ? req.query.id : null;
        if (req.method === 'PATCH') {
          if (!id) return send(res, 400, { error: 'Task id is required.' });
          const body = readBody<Record<string, unknown>>(req);
          const allowed = ['assignee_id','status','due_at','notes','title','task_type'];
          const entries = Object.entries(body).filter(([key, value]) => allowed.includes(key) && value !== undefined);
          if (!entries.length) return send(res, 400, { error: 'No task changes supplied.' });
          const assignments = entries.map(([key], index) => `${key} = $${index + 1}`).join(', ');
          const rows = await continuitySql.query(`update public.continuity_tasks set ${assignments}, updated_at = now() where id = $${entries.length + 1} returning *`, [...entries.map(([, value]) => value), id]);
          if (!rows.length) return send(res, 404, { error: 'Task not found.' });
          return send(res, 200, rows[0]);
        }
        if (req.method === 'POST') {
          if (!['admin','hr_lead'].includes(profile.role)) return send(res, 403, { error: 'HR Lead access required.' });
          const body = readBody<Record<string, unknown>>(req);
          if (!body.title || !body.assignee_id) return send(res, 400, { error: 'Task title and assignee are required.' });
          const rows = await continuitySql.query('insert into public.continuity_tasks (id,title,task_type,assignee_id,due_at,notes,created_by) values ($1,$2,$3,$4,$5,$6,$7) returning *', [continuityId(), String(body.title).trim(), body.task_type ?? 'follow_up', body.assignee_id, body.due_at ?? null, body.notes ?? null, profile.id]);
          return send(res, 201, rows[0]);
        }
      }
      if (resource === 'matches' && req.method === 'GET') {
        const roleId = typeof req.query.role_id === 'string' ? req.query.role_id : null;
        if (!roleId) return send(res, 400, { error: 'Role id is required.' });
        let roleRows;
        try {
          roleRows = await sql.query('select job_title,job_location,experience_required,required_skills,qualifications from public.roles where id = $1 limit 1', [roleId]);
        } catch (reason) {
          if (!isMissingColumnError(reason)) throw reason;
          roleRows = await sql.query('select job_title,job_location,experience_required,null::text as required_skills,null::text as qualifications from public.roles where id = $1 limit 1', [roleId]);
        }
        if (!roleRows.length) return send(res, 404, { error: 'Role not found.' });
        const roleRow = roleRows[0];
        const submissionRows = profile.role === 'hr_executive'
          ? await sql.query('select id,candidate_name,candidate_email,candidate_phone,interview_comments,remarks,assigned_to,status from public.candidate_submissions where assigned_to = $1', [profile.id])
          : await sql.query('select id,candidate_name,candidate_email,candidate_phone,interview_comments,remarks,assigned_to,status from public.candidate_submissions');
        const resumeRows = profile.role === 'hr_executive'
          ? await continuitySql.query('select r.id as resume_id,r.full_name,r.email,r.phone,r.location,r.skills,r.experience_years,r.job_titles,r.previous_companies,r.education,r.certifications,r.keywords,r.application_id from public.continuity_resume_intake r join public.candidate_submissions c on c.id = r.application_id where c.assigned_to = $1 and r.extraction_status = \'complete\'', [profile.id])
          : await continuitySql.query('select id as resume_id,full_name,email,phone,location,skills,experience_years,job_titles,previous_companies,education,certifications,keywords,application_id from public.continuity_resume_intake where extraction_status = \'complete\'');
        const candidates = [
          ...submissionRows.map((candidate) => ({ id: String(candidate.id), candidate_name: candidate.candidate_name, candidate_email: candidate.candidate_email, candidate_phone: candidate.candidate_phone, location: null, skills: null, experience_years: null, job_titles: null, previous_companies: null, education: null, certifications: null, keywords: [candidate.interview_comments, candidate.remarks].filter(Boolean).join(' '), source: 'application', resume_id: null })),
          ...resumeRows.map((candidate) => ({ id: String(candidate.resume_id), candidate_name: candidate.full_name, candidate_email: candidate.email, candidate_phone: candidate.phone, location: candidate.location, skills: candidate.skills, experience_years: candidate.experience_years, job_titles: candidate.job_titles, previous_companies: candidate.previous_companies, education: candidate.education, certifications: candidate.certifications, keywords: candidate.keywords, source: 'resume', resume_id: String(candidate.resume_id) })),
        ];
        const requiredSkills = String(roleRow.required_skills ?? '').split(/[,;|]/).map((item) => item.trim()).filter(Boolean);
        const requiredQualifications = String(roleRow.qualifications ?? '').split(/[,;|]/).map((item) => item.trim()).filter(Boolean);
        const title = String(roleRow.job_title ?? '').toLowerCase();
        const requiredExperience = Number(String(roleRow.experience_required ?? '').match(/\d+/)?.[0] ?? 0);
        const roleLocation = String(roleRow.job_location ?? '').trim().toLowerCase();
        const matches = candidates.map((candidate) => {
          const text = [candidate.candidate_name,candidate.candidate_email,candidate.candidate_phone,candidate.location,candidate.skills,candidate.job_titles,candidate.previous_companies,candidate.education,candidate.certifications,candidate.keywords].filter(Boolean).join(' ').toLowerCase();
          const matchedSkills = requiredSkills.filter((skill) => text.includes(skill.toLowerCase()));
          const missingSkills = requiredSkills.filter((skill) => !matchedSkills.includes(skill));
          const titleMatched = Boolean(title && (String(candidate.job_titles ?? '').toLowerCase().includes(title) || text.includes(title)));
          const experienceMatched = requiredExperience > 0 && Number(candidate.experience_years ?? 0) >= requiredExperience;
          const locationMatched = Boolean(roleLocation && candidate.location && (String(candidate.location).toLowerCase().includes(roleLocation) || roleLocation.includes(String(candidate.location).toLowerCase())));
          const matchedQualifications = requiredQualifications.filter((qualification) => text.includes(qualification.toLowerCase()));
          const qualificationMatched = requiredQualifications.length > 0 && matchedQualifications.length > 0;
          const components = {
            skills: requiredSkills.length ? Math.round((matchedSkills.length / requiredSkills.length) * 50) : 0,
            title: titleMatched ? 15 : 0,
            experience: requiredExperience > 0 && experienceMatched ? 15 : 0,
            location: roleLocation && locationMatched ? 10 : 0,
            qualifications: requiredQualifications.length ? Math.round((matchedQualifications.length / requiredQualifications.length) * 10) : 0,
          };
          const score = Object.values(components).reduce((total, value) => total + value, 0);
          const reasons = matchedSkills.length ? [`Matched skills: ${matchedSkills.join(', ')}`] : ['No required skills found in the available candidate fields.'];
          if (titleMatched) reasons.push('Candidate text includes the role title.');
          if (experienceMatched) reasons.push(`Experience meets the ${requiredExperience}+ year requirement.`);
          if (locationMatched) reasons.push('Candidate location matches the role location.');
          if (qualificationMatched) reasons.push(`Matched qualifications: ${matchedQualifications.join(', ')}`);
          if (missingSkills.length) reasons.push(`Missing skills: ${missingSkills.join(', ')}`);
          return { candidate_id: String(candidate.id), candidate_name: candidate.candidate_name ?? null, score, components, matched_skills: matchedSkills, missing_skills: missingSkills, reasons, availability: null, source: candidate.source, resume_id: candidate.resume_id };
        }).sort((a,b) => b.score - a.score || String(a.candidate_name ?? '').localeCompare(String(b.candidate_name ?? '')));
        return send(res, 200, matches);
      }
      if (resource === 'resume-intake' && req.method === 'POST') {
        const body = readBody<Record<string, unknown>>(req);
        const filename = typeof body.filename === 'string' ? body.filename.trim() : '';
        const mimeType = typeof body.mime_type === 'string' ? body.mime_type : 'application/octet-stream';
        const dataUrl = typeof body.data_url === 'string' ? body.data_url : '';
        const sizeBytes = Number(body.size_bytes ?? 0);
        if (!filename || !dataUrl.startsWith('data:') || !Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > 2 * 1024 * 1024) return send(res, 400, { error: 'Resume must be a valid file no larger than 2 MB.' });
        if (!['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(mimeType)) return send(res, 400, { error: 'Only PDF and DOCX resumes are supported.' });
        const resumeId = continuityId();
        let extracted: Awaited<ReturnType<typeof extractResumeProfile>> | null = null;
        let extractionStatus = 'complete';
        let warnings: string[] = [];
        try {
          extracted = await extractResumeProfile(dataUrl, mimeType);
          warnings = extracted.warnings;
        } catch (reason) {
          extractionStatus = 'failed';
          warnings = [reason instanceof Error ? reason.message : 'Resume extraction failed; HR review is required.'];
        }
        const rows = await continuitySql.query(`insert into public.continuity_resume_intake
          (id,original_filename,mime_type,size_bytes,data_url,full_name,email,phone,location,skills,experience_years,job_titles,previous_companies,education,certifications,keywords,extracted_text,extraction_status,extraction_review_required,extraction_warnings,uploaded_by)
          values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,true,$19,$20)
          returning id,original_filename,mime_type,size_bytes,full_name,email,phone,location,skills,experience_years,job_titles,previous_companies,education,certifications,keywords,extraction_status,extraction_review_required,extraction_warnings,created_at`, [resumeId, filename, mimeType, sizeBytes, dataUrl, extracted?.full_name ?? null, extracted?.email ?? null, extracted?.phone ?? null, extracted?.location ?? null, extracted?.skills ?? null, extracted?.experience_years ?? null, extracted?.job_titles ?? null, extracted?.previous_companies ?? null, extracted?.education ?? null, extracted?.certifications ?? null, extracted?.keywords ?? null, extracted?.extracted_text ?? null, extractionStatus, JSON.stringify(warnings), profile.id]);
        return send(res, 201, rows[0]);
      }
      if (resource === 'resume-profile-bulk' && req.method === 'POST') {
        if (!['admin', 'hr_lead'].includes(profile.role)) return send(res, 403, { error: 'HR Lead access required.' });
        const body = readBody<Record<string, unknown>>(req);
        const profiles = Array.isArray(body.profiles) ? body.profiles : [];
        if (!profiles.length || profiles.length > 500) return send(res, 400, { error: 'Send between 1 and 500 profiles per batch.' });
        const imported: unknown[] = [];
        const skipped: Array<{ filename: string; reason: string }> = [];
        for (const item of profiles) {
          if (!item || typeof item !== 'object') { skipped.push({ filename: '', reason: 'Invalid profile.' }); continue; }
          const candidate = item as Record<string, unknown>;
          const filename = typeof candidate.filename === 'string' ? candidate.filename.trim() : '';
          const mimeType = typeof candidate.mime_type === 'string' ? candidate.mime_type : '';
          const sizeBytes = Number(candidate.size_bytes ?? 0);
          const fingerprint = typeof candidate.fingerprint === 'string' ? candidate.fingerprint.trim().toLowerCase() : '';
          if (!filename || !['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(mimeType) || !Number.isFinite(sizeBytes) || sizeBytes <= 0 || !fingerprint) {
            skipped.push({ filename, reason: 'Missing filename, supported MIME type, size or fingerprint.' });
            continue;
          }
          const email = typeof candidate.email === 'string' && candidate.email.trim() ? candidate.email.trim().toLowerCase() : null;
          const phone = typeof candidate.phone === 'string' && candidate.phone.trim() ? candidate.phone.trim() : null;
          const duplicate = await continuitySql.query(`select id from public.continuity_resume_intake where file_fingerprint = $1 or ($2::text is not null and lower(email) = $2) or ($3::text is not null and phone = $3) limit 1`, [fingerprint, email, phone]);
          if (duplicate.length) { skipped.push({ filename, reason: 'Duplicate email, phone or resume fingerprint.' }); continue; }
          const rows = await continuitySql.query(`insert into public.continuity_resume_intake
            (id,original_filename,mime_type,size_bytes,data_url,storage_key,storage_status,file_fingerprint,full_name,email,phone,location,job_titles,extraction_status,extraction_review_required,extraction_warnings,uploaded_by)
            values ($1,$2,$3,$4,null,$5,'pending_external_storage',$6,$7,$8,$9,$10,$11,'profile_imported',true,$12,$13)
            returning id,original_filename,size_bytes,full_name,email,phone,location,job_titles,storage_status,extraction_status,created_at`,
            [continuityId(), filename, mimeType, sizeBytes, typeof candidate.storage_key === 'string' ? candidate.storage_key : null, fingerprint,
              typeof candidate.full_name === 'string' ? candidate.full_name.trim() || null : null, email, phone,
              typeof candidate.location === 'string' ? candidate.location.trim() || null : null,
              typeof candidate.latest_designation === 'string' ? candidate.latest_designation.trim() || null : null,
              JSON.stringify(['Profile imported; original resume storage is pending object-storage configuration.']), profile.id]);
          imported.push(rows[0]);
        }
        return send(res, 201, { imported, skipped, imported_count: imported.length, skipped_count: skipped.length });
      }
      if (resource === 'resume-profile' && req.method === 'PATCH') {
        const resumeId = typeof req.query.id === 'string' ? req.query.id : null;
        if (!resumeId) return send(res, 400, { error: 'Resume id is required.' });
        const body = readBody<Record<string, unknown>>(req);
        const allowed = ['full_name','email','phone','location','skills','experience_years','job_titles','previous_companies','education','certifications','keywords'];
        const entries = Object.entries(body).filter(([key, value]) => allowed.includes(key) && value !== undefined);
        if (!entries.length) return send(res, 400, { error: 'No profile changes supplied.' });
        const assignments = entries.map(([key], index) => `${key} = $${index + 1}`).join(', ');
        const rows = await continuitySql.query(`update public.continuity_resume_intake set ${assignments}, extraction_review_required = false where id = $${entries.length + 1} returning id,original_filename,mime_type,size_bytes,full_name,email,phone,location,skills,experience_years,job_titles,previous_companies,education,certifications,keywords,extraction_status,extraction_review_required,extraction_warnings,created_at`, [...entries.map(([, value]) => value), resumeId]);
        if (!rows.length) return send(res, 404, { error: 'Resume not found.' });
        return send(res, 200, rows[0]);
      }
      if (resource === 'resume-retry' && req.method === 'POST') {
        const resumeId = typeof req.query.id === 'string' ? req.query.id : null;
        if (!resumeId) return send(res, 400, { error: 'Resume id is required.' });
        const existing = await continuitySql.query('select data_url,mime_type from public.continuity_resume_intake where id = $1 limit 1', [resumeId]);
        if (!existing.length) return send(res, 404, { error: 'Resume not found.' });
        let extracted: Awaited<ReturnType<typeof extractResumeProfile>> | null = null;
        let extractionStatus = 'complete';
        let warnings: string[] = [];
        try {
          extracted = await extractResumeProfile(existing[0].data_url, existing[0].mime_type);
          warnings = extracted.warnings;
        } catch (reason) {
          extractionStatus = 'failed';
          warnings = [reason instanceof Error ? reason.message : 'Resume extraction failed; HR review is required.'];
        }
        const rows = await continuitySql.query(`update public.continuity_resume_intake set full_name=$1,email=$2,phone=$3,location=$4,skills=$5,experience_years=$6,job_titles=$7,previous_companies=$8,education=$9,certifications=$10,keywords=$11,extracted_text=$12,extraction_status=$13,extraction_review_required=true,extraction_warnings=$14 where id=$15 returning id,original_filename,mime_type,size_bytes,full_name,email,phone,location,skills,experience_years,job_titles,previous_companies,education,certifications,keywords,extraction_status,extraction_review_required,extraction_warnings,created_at`, [extracted?.full_name ?? null, extracted?.email ?? null, extracted?.phone ?? null, extracted?.location ?? null, extracted?.skills ?? null, extracted?.experience_years ?? null, extracted?.job_titles ?? null, extracted?.previous_companies ?? null, extracted?.education ?? null, extracted?.certifications ?? null, extracted?.keywords ?? null, extracted?.extracted_text ?? null, extractionStatus, JSON.stringify(warnings), resumeId]);
        return send(res, 200, rows[0]);
      }
      if (resource === 'resume-search' && req.method === 'GET') {
        const queryText = typeof req.query.query === 'string' ? req.query.query.trim().toLowerCase() : '';
        const skillText = typeof req.query.skill === 'string' ? req.query.skill.trim().toLowerCase() : '';
        const minExperience = Number(req.query.min_experience ?? '');
        const page = Math.max(Number(req.query.page ?? 1) || 1, 1);
        const pageSize = Math.min(Math.max(Number(req.query.page_size ?? 10) || 10, 1), 100);
        const rows = await continuitySql.query(`select id,original_filename,mime_type,full_name,email,phone,location,skills,experience_years,job_titles,previous_companies,education,certifications,keywords,extraction_status,extraction_review_required,extraction_warnings,created_at
          from public.continuity_resume_intake
          where ($1 = '' or lower(concat_ws(' ',original_filename,full_name,email,phone,location,skills,job_titles,previous_companies,education,certifications,keywords,extracted_text)) like '%' || $1 || '%')
            and ($2 = '' or lower(coalesce(skills,'')) like '%' || $2 || '%')
            and ($3::boolean = false or experience_years >= $4)
          order by created_at desc`, [queryText, skillText, Number.isFinite(minExperience), Number.isFinite(minExperience) ? minExperience : 0]);
        const items = rows.map((row) => ({ id: String(row.id), full_name: row.full_name, email: row.email, phone: row.phone, location: row.location, skills: row.skills, experience_years: row.experience_years, job_titles: row.job_titles, previous_companies: row.previous_companies, education: row.education, certifications: row.certifications, keywords: row.keywords, extraction_status: row.extraction_status, extraction_review_required: row.extraction_review_required, extraction_warnings: row.extraction_warnings, resume_id: String(row.id), resume_filename: row.original_filename, resume_mime_type: row.mime_type, created_at: row.created_at }));
        return send(res, 200, { items: items.slice((page - 1) * pageSize, page * pageSize), total: items.length, page, page_size: pageSize });
      }
      if (resource === 'resume-content' && req.method === 'GET') {
        const resumeId = typeof req.query.id === 'string' ? req.query.id : null;
        if (!resumeId) return send(res, 400, { error: 'Resume id is required.' });
        const rows = await continuitySql.query('select mime_type,data_url from public.continuity_resume_intake where id = $1 limit 1', [resumeId]);
        if (!rows.length) return send(res, 404, { error: 'Resume not found.' });
        return send(res, 200, { mime_type: rows[0].mime_type, data_url: rows[0].data_url });
      }
      return methodNotAllowed(res);
    }
    if (req.method !== 'GET') return methodNotAllowed(res);
    const [clients, roles, candidates] = await Promise.all([
      profile.role === 'hr_executive'
        ? sql.query('select c.* from public.clients c where c.id in (select r.client_id from public.roles r join public.candidate_submissions cs on cs.role_id = r.id where cs.assigned_to = $1) order by c.onboarding_date desc', [profile.id])
        : sql.query('select * from public.clients order by onboarding_date desc'),
      profile.role === 'hr_executive'
        ? sql.query('select r.* from public.roles r where r.id in (select cs.role_id from public.candidate_submissions cs where cs.assigned_to = $1) order by r.role_received_date desc', [profile.id])
        : sql.query('select * from public.roles order by role_received_date desc'),
      profile.role === 'hr_executive'
        ? sql.query('select c.*, p.full_name as assigned_name from public.candidate_submissions c left join public.profiles p on p.id = c.assigned_to where c.assigned_to = $1 order by c.date_shared desc', [profile.id])
        : sql.query('select c.*, p.full_name as assigned_name from public.candidate_submissions c left join public.profiles p on p.id = c.assigned_to order by c.date_shared desc'),
    ]);

    const normalizedClients = normalizeRows(clients);
    const normalizedRoles = normalizeRows(roles);
    if (profile.role === 'hr_executive') {
      for (const client of normalizedClients) {
        client.contact_person = null;
        client.contact_email = null;
        client.contact_phone = null;
        client.notes = null;
      }
      for (const role of normalizedRoles) role.internal_notes = null;
    }
    send(res, 200, { clients: normalizedClients, roles: normalizedRoles, candidates: normalizeRows(candidates) });
  } catch (reason) {
    handleApiError(res, reason);
  }
}
