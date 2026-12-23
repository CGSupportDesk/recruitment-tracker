import { legacyApiDisabled, requireAuth, send, type ApiRequest, type ApiResponse } from '../../server/_shared.js';

type AssistMode = 'polish_note' | 'summarize_note' | 'next_actions';

const prompts: Record<AssistMode, string> = {
  polish_note: 'Rewrite the recruiter note clearly and professionally. Preserve every fact, do not invent details, and return only the rewritten note.',
  summarize_note: 'Summarize this recruiter note into three concise bullet points. Preserve facts and mark missing information as unknown. Return only the bullets.',
  next_actions: 'Suggest up to three practical next actions from this recruiter note. Do not invent facts. Return only a numbered list.',
};

function localAssist(mode: AssistMode, content: string) {
  const text = content.trim().replace(/\s+/g, ' ');
  if (mode === 'polish_note') return text;
  if (mode === 'summarize_note') {
    const parts = content.replace(/\n/g, '. ').split('.').map((part) => part.trim()).filter(Boolean).slice(0, 3);
    while (parts.length < 3) parts.push('Unknown — confirm with the recruiter before acting.');
    return parts.map((part) => `- ${part}`).join('\n');
  }
  return [
    '1. Review the note and confirm any missing details.',
    '2. Record the confirmed outcome in the candidate or client timeline.',
    '3. Create a follow-up task if an action or date is required.',
  ].join('\n');
}

async function callGroq(key: string, model: string, systemPrompt: string, content: string) {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, temperature: 0.2, max_tokens: 500, messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content }] }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`Groq request failed with ${response.status}.`);
  const payload = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  const result = payload.choices?.[0]?.message?.content?.trim();
  if (!result) throw new Error('Groq returned an empty response.');
  return result;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (legacyApiDisabled(req, res)) return;
  if (req.method !== 'POST') { res.setHeader?.('Allow', 'POST'); send(res, 405, { error: 'Method not allowed.' }); return; }
  let claims: ReturnType<typeof requireAuth>;
  try {
    claims = requireAuth(req);
  } catch (error) {
    send(res, 401, { error: error instanceof Error ? error.message : 'Authentication required.' });
    return;
  }
  if (!['admin', 'hr_lead', 'hr_executive'].includes(claims.role)) { send(res, 403, { error: 'HR access required.' }); return; }
  let body: { mode?: AssistMode; content?: string };
  try {
    body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {}) as { mode?: AssistMode; content?: string };
  } catch {
    send(res, 400, { error: 'Request body must be valid JSON.' });
    return;
  }
  if (!body.mode || !prompts[body.mode] || typeof body.content !== 'string' || !body.content.trim() || body.content.length > 6000) {
    send(res, 400, { error: 'A valid AI assistance mode and content are required.' }); return;
  }
  const keys = [process.env.GROQ_API_KEY_1, process.env.GROQ_API_KEY_2].filter((key): key is string => Boolean(key?.trim()));
  if (!keys.length) { send(res, 200, { result: localAssist(body.mode, body.content), provider: 'local-fallback' }); return; }
  let lastError: unknown;
  for (const key of keys) {
    try {
        const result = await callGroq(key, process.env.GROQ_MODEL || 'openai/gpt-oss-20b', prompts[body.mode], body.content.trim());
      send(res, 200, { result, provider: 'groq' });
      return;
    } catch (error) { lastError = error; }
  }
  console.error('Groq providers unavailable', lastError instanceof Error ? lastError.message : 'unknown error');
  send(res, 200, { result: localAssist(body.mode, body.content), provider: 'local-fallback' });
}
