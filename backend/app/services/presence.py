from datetime import datetime, timedelta


def elapsed_active_seconds(previous_seen: datetime | None, now: datetime) -> int:
    """Count at most one heartbeat interval and never count negative time."""
    if previous_seen is None:
        return 0
    return max(0, min(60, int((now - previous_seen).total_seconds())))


def effective_presence_status(status: str, last_seen: datetime | None, now: datetime) -> str:
    """Resolve the Admin-visible status using the five-minute idle rule."""
    if status == 'ooo':
        return 'ooo'
    if last_seen is None or last_seen <= now - timedelta(minutes=5):
        return 'away'
    return 'available'
