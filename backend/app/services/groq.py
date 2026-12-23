import asyncio
import json
import logging
from urllib import error, request

from ..config import Settings

logger = logging.getLogger(__name__)


def local_assist(mode: str, content: str) -> str:
    """Provide a deterministic, fact-preserving fallback when Groq is unavailable."""
    text = ' '.join(content.split())
    if mode == 'polish_note':
        return text
    if mode == 'summarize_note':
        parts = [part.strip() for part in content.replace('\n', '. ').split('.') if part.strip()]
        bullets = parts[:3] or ['No confirmed details were provided.']
        while len(bullets) < 3:
            bullets.append('Unknown — confirm with the recruiter before acting.')
        return '\n'.join(f'- {bullet}' for bullet in bullets)
    if mode == 'next_actions':
        return '\n'.join([
            '1. Review the note and confirm any missing details.',
            '2. Record the confirmed outcome in the candidate or client timeline.',
            '3. Create a follow-up task if an action or date is required.',
        ])
    raise ValueError('Unsupported AI assistance mode.')


def _call_groq(api_key: str, model: str, system_prompt: str, content: str) -> str:
    body = json.dumps({'model': model, 'temperature': 0.2, 'max_tokens': 500, 'messages': [
        {'role': 'system', 'content': system_prompt}, {'role': 'user', 'content': content},
    ]}).encode('utf-8')
    req = request.Request('https://api.groq.com/openai/v1/chat/completions', data=body, headers={
        'Authorization': f'Bearer {api_key}', 'Content-Type': 'application/json'}, method='POST')
    try:
        with request.urlopen(req, timeout=20) as response:
            payload = json.loads(response.read().decode('utf-8'))
    except error.HTTPError as exc:
        # Keep the provider response in the server log for diagnosis, but never
        # include the authorization header or request body in the error.
        provider_body = exc.read().decode('utf-8', errors='replace')[:500]
        raise RuntimeError(f'Groq HTTP {exc.code}: {provider_body}') from exc
    result = payload.get('choices', [{}])[0].get('message', {}).get('content', '')
    if not isinstance(result, str) or not result.strip():
        raise RuntimeError('Groq returned an empty response.')
    return result.strip()


async def assist_with_groq(settings: Settings, mode: str, content: str) -> str:
    prompts = {
        'polish_note': 'Rewrite the recruiter note clearly and professionally. Preserve every fact, do not invent details, and return only the rewritten note.',
        'summarize_note': 'Summarize this recruiter note into three concise bullet points. Preserve facts and mark missing information as unknown. Return only the bullets.',
        'next_actions': 'Suggest up to three practical next actions from this recruiter note. Do not invent facts. Return only a numbered list.',
    }
    system_prompt = prompts.get(mode)
    if not system_prompt:
        raise ValueError('Unsupported AI assistance mode.')
    keys = [key for key in (settings.groq_api_key_1, settings.groq_api_key_2) if key.strip()]
    if not keys:
        raise RuntimeError('AI assistance is not configured.')
    last_error: Exception | None = None
    for index, key in enumerate(keys):
        try:
            return await asyncio.to_thread(_call_groq, key, settings.groq_model, system_prompt, content)
        except (error.HTTPError, error.URLError, TimeoutError, RuntimeError) as exc:
            last_error = exc
            logger.warning('Groq provider %d failed (%s): %s; trying the next provider when available.', index + 1, type(exc).__name__, str(exc)[:240])
    raise RuntimeError('AI assistance is temporarily unavailable.') from last_error
