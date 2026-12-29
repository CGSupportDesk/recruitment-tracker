from datetime import datetime, timedelta, timezone

from backend.app.services.presence import effective_presence_status, elapsed_active_seconds, status_after_heartbeat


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


def test_manual_admin_away_override_survives_an_active_heartbeat():
    assert status_after_heartbeat('away', 'away', True) == 'away'


def test_available_status_resumes_after_automatic_away():
    assert status_after_heartbeat('available', None, True) == 'available'


def test_admin_can_clear_manual_override_with_available():
    assert status_after_heartbeat('ooo', None, True) == 'available'
