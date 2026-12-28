from datetime import datetime, timedelta, timezone

from backend.app.services.presence import effective_presence_status, elapsed_active_seconds


def test_active_seconds_counts_a_heartbeat_gap_up_to_one_minute():
    now = datetime.now(timezone.utc)

    assert elapsed_active_seconds(now - timedelta(seconds=30), now) == 30
    assert elapsed_active_seconds(now - timedelta(seconds=90), now) == 60


def test_active_seconds_does_not_count_missing_or_future_heartbeats():
    now = datetime.now(timezone.utc)

    assert elapsed_active_seconds(None, now) == 0
    assert elapsed_active_seconds(now + timedelta(seconds=10), now) == 0


def test_presence_becomes_away_at_five_minutes_without_a_heartbeat():
    now = datetime.now(timezone.utc)

    assert effective_presence_status('available', now - timedelta(seconds=299), now) == 'available'
    assert effective_presence_status('available', now - timedelta(minutes=5), now) == 'away'


def test_presence_ooo_override_remains_ooo_even_after_recent_heartbeat():
    now = datetime.now(timezone.utc)

    assert effective_presence_status('ooo', now, now) == 'ooo'
