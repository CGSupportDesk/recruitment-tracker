from datetime import datetime


def elapsed_active_seconds(previous_seen: datetime | None, now: datetime) -> int:
    """Count at most one heartbeat interval and never count negative time."""
    if previous_seen is None:
        return 0
    return max(0, min(60, int((now - previous_seen).total_seconds())))
