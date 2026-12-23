#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import mammoth from 'mammoth';

const [, , ...args] = process.argv;
const option = (name, fallback = '') => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] ?? fallback : fallback;
};
const root = path.resolve(option('--folder'));
const api = option('--api', 'https://truhyre.theclosinggap.net').replace(/\/$/, '');
const token = option('--token');
const dryRun = args.includes('--dry-run');
if (!root || root === path.parse(root).root || !token && !dryRun) {
  console.error('Usage: node scripts/import-resume-profiles.mjs --folder <path> --token <jwt> [--api <origin>] [--dry-run]');
  process.exit(2);
}

const types = new Map([['.pdf', 'application/pdf'], ['.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']]);
async function filesUnder(directory) {
  const output = [];
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) output.push(...await filesUnder(full));
    else if (types.has(path.extname(entry.name).toLowerCase())) output.push(full);
  }
  return output;
}
async function textFrom(bytes, mime) {
  if (mime === 'application/pdf') {
    const document = await getDocument({ data: new Uint8Array(bytes), useWorkerFetch: false, verbosity: 0 }).promise;
    const pages = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => 'str' in item ? item.str : '').join(' '));
    }
    return pages.join('\n');
  }
  return (await mammoth.extractRawText({ buffer: bytes })).value;
}
const first = (pattern, text) => text.match(pattern)?.[1]?.trim() || null;
function profile(text) {
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const email = first(/([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i, text)?.toLowerCase() ?? null;
  const phone = first(/(\+?\d[\d\t ().-]{7,}\d)/, text);
  const firstLine = lines[0] || '';
  const fullName = firstLine && !/@|resume|curriculum vitae|cv/i.test(firstLine) ? firstLine.slice(0, 255) : null;
  const location = first(/^\s*(?:location|city|current location|address)\s*[:-]\s*(.+?)\s*$/im, text);
  const titleText = first(/^\s*(?:job title|job titles|current title|designation|role)\s*[:-]\s*(.+?)\s*$/im, text);
  const title = titleText?.split(/[|;,]/)[0]?.trim().slice(0, 255) || null;
  return { full_name: fullName, email, phone, location, latest_designation: title };
}
async function makeRecord(file) {
  const bytes = await fs.readFile(file);
  const mimeType = types.get(path.extname(file).toLowerCase());
  let extracted;
  try { extracted = profile(await textFrom(bytes, mimeType)); }
  catch (error) { extracted = { full_name: null, email: null, phone: null, location: null, latest_designation: null, extraction_error: error instanceof Error ? error.message : 'Unable to extract text.' }; }
  return { filename: path.basename(file), mime_type: mimeType, size_bytes: bytes.length, fingerprint: crypto.createHash('sha256').update(bytes).digest('hex'), ...extracted };
}
const all = await filesUnder(root);
console.log(`Found ${all.length} PDF/DOCX resumes.`);
const records = new Array(all.length);
let cursor = 0;
let completed = 0;
async function worker() {
  while (true) {
    const index = cursor++;
    if (index >= all.length) return;
    records[index] = await makeRecord(all[index]);
    completed += 1;
    if (completed % 100 === 0 || completed === all.length) console.log(`Processed ${completed}/${all.length}`);
  }
}
await Promise.all(Array.from({ length: Math.min(8, all.length) }, () => worker()));
if (dryRun) {
  const withName = records.filter((item) => item.full_name).length;
  const withContact = records.filter((item) => item.email || item.phone).length;
  console.log(JSON.stringify({ total: records.length, with_name: withName, with_contact: withContact, unsupported_extraction: records.filter((item) => item.extraction_error).length }, null, 2));
  process.exit(0);
}
for (let offset = 0; offset < records.length; offset += 500) {
  const batch = records.slice(offset, offset + 500);
  const response = await fetch(`${api}/api/data?resource=resume-profile-bulk`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify({ profiles: batch }) });
  const body = await response.json();
  if (!response.ok) throw new Error(`Batch ${offset}-${offset + batch.length} failed (${response.status}): ${JSON.stringify(body)}`);
  console.log(`Imported through ${offset + batch.length}/${records.length}: ${body.imported_count} new, ${body.skipped_count} skipped`);
}
