"""Apply ordered Oracle PostgreSQL migrations with a durable ledger.

This is intentionally an explicit operator command; the API and worker never
mutate the schema implicitly during startup.
"""

import argparse
import asyncio
import os
from pathlib import Path


def normalize_database_url(database_url: str) -> str:
    if database_url.startswith('postgresql+asyncpg://'):
        return 'postgresql://' + database_url.removeprefix('postgresql+asyncpg://')
    if not database_url.startswith('postgresql://'):
        raise ValueError('DATABASE_URL must use postgresql:// or postgresql+asyncpg://.')
    return database_url


def migration_files(migrations_dir: Path) -> list[Path]:
    return sorted(path for path in migrations_dir.glob('*.sql') if path.name[:3].isdigit())


async def apply_migrations(database_url: str, migrations_dir: Path, dry_run: bool = False) -> list[str]:
    import asyncpg

    connection = await asyncpg.connect(normalize_database_url(database_url))
    applied_now: list[str] = []
    try:
        # Serialize operators (and deployment jobs) sharing the same database.
        # The lock is connection-scoped and is released automatically on close.
        await connection.execute("select pg_advisory_lock(hashtext('truhyre:schema-migrations'))")
        ledger_exists = await connection.fetchval("select exists (select 1 from information_schema.tables where table_schema = 'public' and table_name = 'schema_migrations')")
        if not ledger_exists and dry_run:
            applied: set[str] = set()
        else:
            await connection.execute(
                '''
                create table if not exists schema_migrations (
                  version varchar(255) primary key,
                  applied_at timestamptz not null default now()
                )
                '''
            )
            applied = {row['version'] for row in await connection.fetch('select version from schema_migrations')}
        for path in migration_files(migrations_dir):
            if path.name in applied:
                print(f'SKIP {path.name}')
                continue
            print(f'APPLY {path.name}')
            if dry_run:
                continue
            sql = path.read_text(encoding='utf-8')
            async with connection.transaction():
                await connection.execute(sql)
                await connection.execute('insert into schema_migrations(version) values($1)', path.name)
            applied_now.append(path.name)
    finally:
        await connection.close()
    return applied_now


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--database-url', default=os.environ.get('DATABASE_URL'))
    parser.add_argument('--migrations-dir', type=Path, default=Path(__file__).resolve().parents[1] / 'migrations')
    parser.add_argument('--dry-run', action='store_true', help='List pending migrations without applying them.')
    args = parser.parse_args()
    if not args.database_url:
        raise SystemExit('Set DATABASE_URL or pass --database-url explicitly.')
    if not args.migrations_dir.is_dir():
        raise SystemExit(f'Migrations directory does not exist: {args.migrations_dir}')
    asyncio.run(apply_migrations(args.database_url, args.migrations_dir, args.dry_run))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
