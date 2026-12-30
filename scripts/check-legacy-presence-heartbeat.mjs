import { readFileSync } from 'node:fs';

const source = readFileSync('api/data.ts', 'utf8');
const expectedClamp = 'least(greatest(coalesce(extract(epoch from (now() - continuity_presence.last_seen_at))::int, 0), 0), 60)';

if (!source.includes(expectedClamp)) {
  console.error('Legacy presence heartbeat must clamp each elapsed heartbeat gap to 0–60 seconds.');
  process.exit(1);
}

console.log('Legacy presence heartbeat clamp invariant passed.');
