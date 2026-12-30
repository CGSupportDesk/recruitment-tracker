import { neon } from '@neondatabase/serverless';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';

export type ApiRequest = {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  query: Record<string, string | string[] | undefined>;
};

export type ApiResponse = {
  status: (code: number) => ApiResponse;
  json: (payload: unknown) => void;
  setHeader?: (name: string, value: string | string[]) => void;
};

export function setPublicCors(req: ApiRequest, res: ApiResponse) {
  const origin = Array.isArray(req.headers.origin) ? req.headers.origin[0] : req.headers.origin;
  if (origin === 'https://careers.theclosinggap.net' || origin === 'https://truhyre.theclosinggap.net') {
    res.setHeader?.('Access-Control-Allow-Origin', origin);
    res.setHeader?.('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader?.('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader?.('Vary', 'Origin');
  }
}

type JwtProfile = {
  id: string;
  username: string;
  full_name: string | null;
  role: 'admin' | 'hr_lead' | 'hr_executive';
};

export type UserRole = JwtProfile['role'];

export const isConfigured = Boolean(process.env.DATABASE_URL && process.env.JWT_SECRET);

export function db() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is not configured.');
  }
  return neon(process.env.DATABASE_URL);
}

export async function ensureContinuityTables() {
  const sql = db();
  await sql.query(`create table if not exists public.client_submissions (
      id uuid primary key,
      candidate_id uuid not null,
      role_id uuid not null,
      client_id uuid,
      submitted_by uuid,
      submitted_at timestamptz not null default now(),
      candidate_summary text not null,
      jd_shared boolean not null default false,
      interview_tips_shared boolean not null default false,
      client_response text,
      response_status text not null default 'Awaiting response',
      response_at timestamptz,
      unique (candidate_id, role_id)
    )`);
  await sql.query(`alter table public.client_submissions
    add column if not exists jd_shared boolean not null default false,
    add column if not exists interview_tips_shared boolean not null default false`);
  await sql.query(`create table if not exists public.continuity_communications (
      id uuid primary key,
      candidate_id uuid,
      client_id uuid,
      channel text not null,
      direction text not null,
      summary text not null,
      contact_at timestamptz,
      external_reference text,
      created_by uuid,
      created_at timestamptz not null default now()
    )`);
  await sql.query(`create table if not exists public.continuity_placements (
      id uuid primary key,
      candidate_id uuid not null,
      role_id uuid not null,
      client_id uuid,
      status text not null default 'Offer extended',
      offer_date date,
      joining_date date,
      placement_date date,
      replacement_until date,
      salary numeric,
      fee_amount numeric,
      invoice_number text,
      invoice_status text not null default 'Not invoiced',
      invoice_date date,
      payment_due_date date,
      payment_received_date date,
      payment_amount numeric,
      notes text,
      created_by uuid,
      created_at timestamptz not null default now()
    )`);
  await sql.query(`create table if not exists public.continuity_tasks (
      id uuid primary key,
      title text not null,
      task_type text not null default 'follow_up',
      assignee_id uuid,
      due_at timestamptz,
      status text not null default 'Open',
      notes text,
      candidate_id uuid,
      role_id uuid,
      client_id uuid,
      created_by uuid,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    )`);
  await sql.query(`create table if not exists public.continuity_resume_intake (
      id uuid primary key,
      application_id uuid,
      original_filename text not null,
      mime_type text not null,
      size_bytes integer not null,
      data_url text,
      storage_key text,
      storage_status text not null default 'inline',
      file_fingerprint text,
      full_name text,
      email text,
      phone text,
      location text,
      skills text,
      experience_years integer,
      job_titles text,
      previous_companies text,
      education text,
      certifications text,
      keywords text,
      extracted_text text,
      extraction_status text not null default 'queued',
      extraction_review_required boolean not null default true,
      extraction_warnings text,
      uploaded_by uuid,
      created_at timestamptz not null default now()
    )`);
  await sql.query(`alter table public.continuity_resume_intake
    add column if not exists application_id uuid,
    add column if not exists storage_key text,
    add column if not exists storage_status text not null default 'inline',
    add column if not exists file_fingerprint text,
    add column if not exists full_name text,
    add column if not exists email text,
    add column if not exists phone text,
    add column if not exists location text,
    add column if not exists skills text,
    add column if not exists experience_years integer,
    add column if not exists job_titles text,
    add column if not exists previous_companies text,
    add column if not exists education text,
    add column if not exists certifications text,
    add column if not exists keywords text,
    add column if not exists extracted_text text`);
  await sql.query(`create unique index if not exists continuity_resume_fingerprint_idx on public.continuity_resume_intake(file_fingerprint) where file_fingerprint is not null`);
  await sql.query(`create table if not exists public.continuity_chat_messages (
      id uuid primary key,
      sender_id uuid not null,
      body text not null,
      created_at timestamptz not null default now()
    )`);
  await sql.query(`create table if not exists public.continuity_chat_reads (
      user_id uuid primary key,
      last_read_at timestamptz not null default now()
    )`);
  await sql.query(`create table if not exists public.continuity_presence (
      user_id uuid primary key,
      status text not null default 'available' check (status in ('available', 'away', 'ooo')),
      last_seen_at timestamptz,
      active_seconds_today integer not null default 0,
      active_date date not null default current_date,
      updated_at timestamptz not null default now()
    )`);
  return sql;
}

export function continuityId() {
  return randomUUID();
}

export function send(res: ApiResponse, status: number, payload: unknown) {
  res.status(status).json(payload);
}

export function legacyApiDisabled(_req: ApiRequest, res: ApiResponse) {
  // The hosted app now uses Oracle directly. Fail closed in every Vercel
  // deployment by default. A controlled migration exception is limited to
  // local/preview environments; production must never regain the legacy data
  // plane through an environment-variable mistake.
  const vercelDeployment = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
  const explicitlyDisabled = process.env.DISABLE_LEGACY_VERCEL_API === '1';
  const productionDeployment = process.env.VERCEL_ENV === 'production';
  const explicitlyAllowed = !productionDeployment && process.env.ALLOW_LEGACY_VERCEL_API === '1';
  if (!explicitlyDisabled && (!vercelDeployment || explicitlyAllowed)) return false;
  send(res, 410, { error: 'Legacy Vercel API is disabled; use the Oracle API.' });
  return true;
}

export function methodNotAllowed(res: ApiResponse) {
  send(res, 405, { error: 'Method not allowed.' });
}

export function readBody<T extends Record<string, unknown>>(req: ApiRequest): T {
  if (!req.body) return {} as T;
  if (typeof req.body === 'string') return JSON.parse(req.body) as T;
  return req.body as T;
}

export function signProfile(profile: JwtProfile) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured.');
  }
  return jwt.sign(profile, process.env.JWT_SECRET, { expiresIn: '12h' });
}

export function requireAuth(req: ApiRequest): JwtProfile {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured.');
  }

  const rawHeader = req.headers.authorization;
  const header = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    throw new Error('Authentication required.');
  }

  return jwt.verify(token, process.env.JWT_SECRET) as JwtProfile;
}

export function requireAdmin(req: ApiRequest) {
  const profile = requireAuth(req);
  if (profile.role !== 'admin') {
    throw new Error('Admin access required.');
  }
  return profile;
}

export function handleApiError(res: ApiResponse, reason: unknown) {
  const errorName = reason instanceof Error ? reason.name : '';
  const isJwtError = ['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(errorName);
  const rawMessage = reason instanceof Error ? reason.message : 'Unexpected server error.';
  const isAuthenticationError = isJwtError || rawMessage === 'Authentication required.';
  const message = isAuthenticationError ? 'Authentication required.' : rawMessage;
  const status = message === 'Admin access required.' ? 403 : isAuthenticationError ? 401 : 500;
  send(res, status, { error: message });
}

/** PostgreSQL's stable undefined-column code, used for legacy Neon compatibility fallbacks. */
export function isMissingColumnError(reason: unknown) {
  return typeof reason === 'object' && reason !== null && (reason as { code?: unknown }).code === '42703';
}

export function cleanPayload<T extends Record<string, unknown>>(payload: T, allowed: readonly string[]) {
  return Object.fromEntries(Object.entries(payload).filter(([key, value]) => allowed.includes(key) && value !== undefined));
}

const dateOnlyFields = new Set(['onboarding_date', 'role_received_date', 'completion_date', 'date_shared']);

function toDateOnly(value: unknown) {
  if (value == null || value === '') return value;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value !== 'string') return value;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString().slice(0, 10);
}

export function normalizeRow<T extends Record<string, unknown>>(row: T): T {
  return Object.fromEntries(Object.entries(row).map(([key, value]) => [key, dateOnlyFields.has(key) ? toDateOnly(value) : value])) as T;
}

export function normalizeRows<T extends Record<string, unknown>>(rows: T[]) {
  return rows.map(normalizeRow);
}

export async function insertRow(table: string, payload: Record<string, unknown>, allowed: readonly string[]) {
  const sql = db();
  const cleaned = cleanPayload(payload, allowed);
  const columns = Object.keys(cleaned);
  if (!columns.length) throw new Error('No valid fields supplied.');

  const placeholders = columns.map((_, index) => `$${index + 1}`).join(', ');
  const query = `insert into public.${table} (${columns.join(', ')}) values (${placeholders}) returning *`;
  const rows = await sql.query(query, Object.values(cleaned));
  return normalizeRow(rows[0]);
}

export async function updateRow(table: string, id: string, payload: Record<string, unknown>, allowed: readonly string[]) {
  const sql = db();
  const cleaned = cleanPayload(payload, allowed);
  const columns = Object.keys(cleaned);
  if (!columns.length) throw new Error('No valid fields supplied.');

  const assignments = columns.map((column, index) => `${column} = $${index + 1}`).join(', ');
  const query = `update public.${table} set ${assignments} where id = $${columns.length + 1} returning *`;
  const rows = await sql.query(query, [...Object.values(cleaned), id]);

  if (!rows.length) throw new Error('Record not found.');
  return normalizeRow(rows[0]);
}

export async function deleteRow(table: string, id: string) {
  const sql = db();
  const rows = await sql.query(`delete from public.${table} where id = $1 returning id`, [id]);
  if (!rows.length) throw new Error('Record not found.');
}
