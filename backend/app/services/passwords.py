"""Password hashing helpers tuned for the small Oracle Always Free VM."""

import bcrypt

from ..config import get_settings


def hash_password(password: str) -> str:
    """Hash a staff password with the configured bcrypt work factor."""
    rounds = get_settings().bcrypt_rounds
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt(rounds=rounds)).decode()


def verify_password(password: str, encoded_hash: str) -> bool:
    """Verify a password without exposing hash parsing to route handlers."""
    try:
        return bcrypt.checkpw(password.encode(), encoded_hash.encode())
    except (ValueError, TypeError):
        return False


def needs_rehash(encoded_hash: str) -> bool:
    """Return whether an older bcrypt work factor should be upgraded."""
    try:
        parts = encoded_hash.split('$')
        return len(parts) > 2 and int(parts[2]) > get_settings().bcrypt_rounds
    except (ValueError, TypeError):
        return False
