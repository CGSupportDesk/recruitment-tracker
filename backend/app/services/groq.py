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
    if mode == 'guidebook':
        return '\n'.join([
            'ROLE GUIDEBOOK',
            '',
            'Role brief: Review the job description below and confirm the exact responsibilities before screening.',
            'What to assess: required skills, relevant experience, communication, ownership and availability.',
            'Screening approach: ask for specific examples, measurable outcomes and the candidate’s role in each project.',
            'Important: Missing details are unknown and must be confirmed with the candidate.',
            '',
            f'Source job description:\n{content.strip()}',
        ])
    if mode == 'cv_match':
        return 'CV MATCH REVIEW\n\nCompare the candidate against the job description section by section. Confirm matched skills with evidence, list missing or unclear requirements, and let HR make the final decision.\n\nSource material:\n' + content.strip()
    if mode == 'linkedin_post':
        return '🚨 We are hiring!\n\nWe are looking for a strong professional to join our team. Review the role details below and apply or share this opportunity with someone suitable.\n\nWhat you should have:\n✅ Relevant experience\n✅ Strong communication\n✅ Ownership and problem-solving\n\nSend your CV to the recruitment team.\n\n#Hiring #Recruitment\n\nRole details:\n' + content.strip()
    if mode == 'recruiter_quiz':
        return '\n'.join([
            'RECRUITER QUIZ',
            '',
            '1. Which three requirements are essential for this role?',
            '2. What evidence would prove the candidate has handled this work before?',
            '3. Which gaps must be clarified before submission?',
            '4. What availability or notice-period question should be asked?',
            '5. What would make the candidate unsuitable despite a strong keyword match?',
        ])
    if mode == 'guidebook_question':
        return 'Review the job description and answer from confirmed information only. If the answer is not present, say that it must be confirmed with the recruiter.\n\nQuestion:\n' + content.strip()
    raise ValueError('Unsupported AI assistance mode.')


def _call_groq(api_key: str, model: str, system_prompt: str, content: str) -> str:
    max_tokens = 1800 if 'valid JSON' in system_prompt else 500
    body = json.dumps({'model': model, 'temperature': 0.2, 'max_tokens': max_tokens, 'messages': [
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
        'guidebook': 'Create a practical recruiter guidebook from this job description. Return one valid JSON object only, with no markdown or code fences, using this shape: {"roleTitle":"...","roleLevel":"...","domain":"...","industry":"...","summary":"...","primarySkills":["..."],"secondarySkills":["..."],"optionalSkills":["..."],"titleVariants":["..."],"techGlossary":[{"term":"...","definition":"..."}],"roleLearning":{"dayToDay":"...","teamFit":"..."},"interviewQuestions":[{"type":"technical|behavioural|situational","question":"...","expectedAnswer":"..."}],"objectionHandling":[{"candidateSays":"...","hrResponse":"..."}],"redFlags":["..."],"screeningChecklist":["..."],"scorecardCriteria":["..."],"quiz":[{"question":"...","options":["...","...","...","..."],"correct":0,"explanation":"..."}]}. Keep arrays concise and specific to the supplied JD. Never invent facts; mark absent details as unknown.',
        'cv_match': 'Compare the candidate information with the job description. Return matched evidence, missing skills, unclear items and suggested verification questions. Never make a hiring decision or invent facts.',
        'linkedin_post': 'Write a professional LinkedIn hiring post from the supplied role details. Do not invent salary, location, company facts or requirements. Use placeholders or omit missing details.',
        'recruiter_quiz': 'Create five practical recruiter quiz questions from the supplied job description, with concise answer guidance based only on stated facts.',
        'guidebook_question': 'Answer the recruiter question using only the supplied job description context. If the context does not contain the answer, clearly say it must be confirmed.',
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
