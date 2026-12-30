"""Read-only Neon -> Oracle cutover preflight.

Default mode only inspects schema/counts and reports collisions. It never writes.
Use --apply-staff only during an approved maintenance window after backups.
"""

from __future__ import annotations

import argparse
import asyncio
import os
from collections.abc import Iterable
from urllib.parse import urlparse

SOURCE_TABLES = ('profiles', 'clients', 'roles', 'candidate_submissions')
TARGET_TABLES = (
    'staff_users',
    'staff_attendance',
    'clients',
    'roles',
    'candidates',
    'resumes',
    'applications',
    'candidate_events',
    'client_submissions',
    'recruiter_tasks',
    'communications',
    'placements',
    'chat_messages',
    'chat_reads',
    'staff_presence',
    'audit_events',
    'schema_migrations',
)
APPLY_CONFIRMATION = 'APPROVED_MAINTENANCE'


def asyncpg_database_url(value: str) -> str:
    """Normalize SQLAlchemy's asyncpg URL form for direct asyncpg.connect()."""
    return value.replace('postgresql+asyncpg://', 'postgresql://', 1).replace('postgres://', 'postgresql://', 1)


def validate_database_url(value: str, label: str) -> None:
    """Reject ambiguous connection strings before opening either endpoint."""
    parsed = urlparse(asyncpg_database_url(value))
    if parsed.scheme != 'postgresql' or not parsed.hostname:
        raise SystemExit(f'{label} must be a PostgreSQL URL with a hostname.')
    if not parsed.path.strip('/'):
        raise SystemExit(f'{label} must include a database name in the URL path.')


def validate_apply_confirmation(apply_staff: bool, confirmation: str | None) -> None:
    if apply_staff and confirmation != APPLY_CONFIRMATION:
        raise SystemExit(f'--apply-staff requires CUTOVER_CONFIRM={APPLY_CONFIRMATION}.')


def validate_cutover_targets(apply_staff: bool, source_url: str, target_url: str) -> None:
    if not apply_staff:
        return
    # Compare normalized URLs so a SQLAlchemy asyncpg URL cannot bypass the
    # same-endpoint write guard merely by using a different scheme spelling.
    source = urlparse(asyncpg_database_url(source_url))
    target = urlparse(asyncpg_database_url(target_url))
    source_endpoint = (source.scheme, source.hostname, source.port or 5432, source.path.rstrip('/'))
    target_endpoint = (target.scheme, target.hostname, target.port or 5432, target.path.rstrip('/'))
    if source_endpoint == target_endpoint:
        raise SystemExit('Refusing staff migration because source and target database endpoints are identical.')


async def existing_tables(connection: asyncpg.Connection, tables: Iterable[str]) -> set[str]:
    rows = await connection.fetch(
        "select table_name from information_schema.tables where table_schema = 'public' and table_name = any($1::text[])",
        list(tables),
    )
    return {row['table_name'] for row in rows}


async def count(connection: asyncpg.Connection, table: str) -> int:
    return int(await connection.fetchval(f'select count(*) from public.{table}'))


async def main(apply_staff: bool) -> None:
    import asyncpg

    source_url = os.environ.get('SOURCE_DATABASE_URL')
    target_url = os.environ.get('TARGET_DATABASE_URL')
    if not source_url or not target_url:
        raise SystemExit('Set SOURCE_DATABASE_URL and TARGET_DATABASE_URL.')
    validate_database_url(source_url, 'SOURCE_DATABASE_URL')
    validate_database_url(target_url, 'TARGET_DATABASE_URL')
    validate_apply_confirmation(apply_staff, os.environ.get('CUTOVER_CONFIRM'))
    validate_cutover_targets(apply_staff, source_url, target_url)

    source = await asyncpg.connect(asyncpg_database_url(source_url))
    target = await asyncpg.connect(asyncpg_database_url(target_url))
    try:
        source_tables = await existing_tables(source, SOURCE_TABLES)
        target_tables = await existing_tables(target, TARGET_TABLES)
        print(f'Source tables: {sorted(source_tables)}')
        print(f'Target tables: {sorted(target_tables)}')
        missing_target_tables = sorted(set(TARGET_TABLES) - target_tables)
        print(f'Missing target tables: {missing_target_tables or "none"}')
        for table in sorted(source_tables):
            print(f'source.{table}: {await count(source, table)} rows')
        for table in sorted(target_tables):
            print(f'target.{table}: {await count(target, table)} rows')

        if 'profiles' in source_tables:
            duplicate_usernames = await source.fetch(
                "select lower(username) as username, count(*) as count from public.profiles group by lower(username) having count(*) > 1"
            )
            print(f'Username collisions: {len(duplicate_usernames)}')
            if duplicate_usernames:
                for row in duplicate_usernames:
                    print(f"  {row['username']}: {row['count']}")

            missing_usernames = await source.fetchval("select count(*) from public.profiles where username is null")
            print(f'Source profiles without usernames: {missing_usernames}')

            if 'staff_users' in target_tables:
                target_collisions = await target.fetch(
                    "select lower(username) as username, count(*) as count from public.staff_users group by lower(username) having count(*) > 1"
                )
                print(f'Target username collisions: {len(target_collisions)}')
                source_profiles = await source.fetch('select id, lower(username) as username from public.profiles where username is not null')
                target_profiles = await target.fetch('select id, lower(username) as username from public.staff_users where username is not null')
                target_by_username = {row['username']: row['id'] for row in target_profiles}
                conflicting_accounts = [
                    row['username'] for row in source_profiles
                    if row['username'] in target_by_username and target_by_username[row['username']] != row['id']
                ]
                print(f'Source/target username conflicts: {len(conflicting_accounts)}')
                if conflicting_accounts:
                    for username in conflicting_accounts:
                        print(f'  {username}')
                if apply_staff and (duplicate_usernames or target_collisions or conflicting_accounts):
                    raise SystemExit('Cannot migrate staff: resolve username collisions/conflicts first.')

        if not apply_staff:
            print('DRY RUN: no target rows were changed.')
            return
        if 'profiles' not in source_tables or 'staff_users' not in target_tables:
            raise SystemExit('Cannot migrate staff: required tables are missing.')
        if await source.fetchval("select count(*) from public.profiles where username is null"):
            raise SystemExit('Cannot migrate staff: every source profile needs a username.')

        profiles = await source.fetch(
            'select id, lower(username) as username, coalesce(full_name, username) as full_name, password_hash, role, created_at, updated_at from public.profiles order by created_at'
        )
        async with target.transaction():
            for profile in profiles:
                await target.execute(
                    """insert into public.staff_users (id, username, full_name, password_hash, role, created_at, updated_at)
                    values ($1, $2, $3, $4, $5, $6, $7)
                    on conflict (id) do update set username = excluded.username, full_name = excluded.full_name,
                      password_hash = excluded.password_hash, role = excluded.role, updated_at = excluded.updated_at""",
                    profile['id'], profile['username'], profile['full_name'], profile['password_hash'], profile['role'], profile['created_at'], profile['updated_at'],
                )
        print(f'APPLIED: migrated {len(profiles)} staff accounts.')
    finally:
        await source.close()
        await target.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--apply-staff', action='store_true', help='Write only staff_users after preflight checks.')
    args = parser.parse_args()
    asyncio.run(main(args.apply_staff))
