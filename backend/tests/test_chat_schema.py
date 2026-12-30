import pytest
from pydantic import ValidationError

from backend.app.schemas import ChatMessageCreate


def test_chat_message_schema_trims_leading_and_trailing_whitespace():
    payload = ChatMessageCreate(message='  Hello team  ')

    assert payload.message == 'Hello team'


@pytest.mark.parametrize('message', [' ', '\t\n', '    '])
def test_chat_message_schema_rejects_whitespace_only_content(message: str):
    with pytest.raises(ValidationError, match='non-whitespace text'):
        ChatMessageCreate(message=message)
