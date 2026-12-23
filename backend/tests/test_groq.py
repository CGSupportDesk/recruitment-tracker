import asyncio

from backend.app.config import Settings
from backend.app.services import groq


def test_groq_uses_second_key_when_first_provider_fails(monkeypatch):
    calls: list[str] = []

    def fake_call(key, model, system_prompt, content):
        calls.append(key)
        if key == 'first':
            raise RuntimeError('temporary provider failure')
        return 'fallback result'

    monkeypatch.setattr(groq, '_call_groq', fake_call)
    settings = Settings(database_url='postgresql://test', jwt_secret='x' * 32, groq_api_key_1='first', groq_api_key_2='second')

    assert asyncio.run(groq.assist_with_groq(settings, 'polish_note', 'draft')) == 'fallback result'
    assert calls == ['first', 'second']


def test_groq_without_keys_fails_closed():
    settings = Settings(database_url='postgresql://test', jwt_secret='x' * 32)

    try:
        asyncio.run(groq.assist_with_groq(settings, 'polish_note', 'draft'))
    except RuntimeError as error:
        assert str(error) == 'AI assistance is not configured.'
    else:
        raise AssertionError('Expected AI assistance to fail closed when unconfigured')


def test_groq_http_error_is_sanitized(monkeypatch):
    def fake_call(key, model, system_prompt, content):
        raise groq.error.HTTPError(
            url='https://api.groq.com/openai/v1/chat/completions',
            code=400,
            msg='Bad Request',
            hdrs=None,
            fp=None,
        )

    monkeypatch.setattr(groq, '_call_groq', fake_call)
    settings = Settings(database_url='postgresql://test', jwt_secret='x' * 32, groq_api_key_1='first')

    try:
        asyncio.run(groq.assist_with_groq(settings, 'polish_note', 'draft'))
    except RuntimeError as error:
        assert str(error) == 'AI assistance is temporarily unavailable.'
        assert 'first' not in str(error)
    else:
        raise AssertionError('Expected provider failure to be converted to a safe generic error')


def test_local_assist_is_deterministic_and_does_not_invent_facts():
    assert groq.local_assist('polish_note', '  Interview   confirmed.  ') == 'Interview confirmed.'
    assert 'Unknown' in groq.local_assist('summarize_note', 'Interview confirmed.')
    assert groq.local_assist('next_actions', 'Interview confirmed.').startswith('1. Review the note')
