// Copies ALL CareDesk data from the current Supabase project to a new, empty one (e.g. in another region).
// The old project is only read, never changed. Run it with move-database.bat, which asks for the new
// project's details without showing them on screen.
//
// Environment:
//   DATABASE_URL, SUPABASE_URL          the OLD project (from clinic-app/.env)
//   OLD_SUPABASE_SECRET_KEY             the old project's sb_secret_ key (only needed to copy uploaded files)
//   NEW_DATABASE_URL, NEW_SUPABASE_URL, NEW_SUPABASE_SECRET_KEY   the NEW project
//   DB_SCHEMA / NEW_DB_SCHEMA (optional) schema names (both default to caredesk; NEW_ is for tests)
//
// Steps: read every table from the old database → seal it as a normal encrypted backup file → load it into the
// new database in one transaction (refused if the new one already has clinics) → copy uploaded files and
// backups between the storage buckets (still encrypted, byte for byte) → compare row counts.
const path = require('node:path');
const fs = require('node:fs');
const zlib = require('node:zlib');
const { spawnSync } = require('node:child_process');

const MODE = process.argv[2];

async function restoreMode(file) {
  // runs in a child process whose DATABASE_URL points at the NEW project
  const { db, init, close } = require('../db');
  const sec = require('../security');
  const backup = require('../backup');
  const storage = require('../storage');
  await init();
  const { n } = await db.get('SELECT COUNT(*) AS n FROM clinics');
  const { a } = await db.get('SELECT COUNT(*) AS a FROM admins');
  if ((n || a) && !process.argv.includes('--replace')) {
    throw new Error(`The NEW database already has data (${n} clinics, ${a} owner accounts). Nothing was copied.\n`
      + '  Use a brand-new empty Supabase project, or run again with --replace to overwrite it.');
  }
  const counts = await backup.restoreBackup(file);
  await sec.verifyKey();                                   // the copied key_check must open with this key
  if (storage.useSupabase) await storage.ensureBucket();
  const after = {};
  for (const t of Object.keys(counts)) after[t] = (await db.get(`SELECT COUNT(*) AS c FROM ${t}`)).c;
  await close();
  process.stdout.write(`\n@@COUNTS@@${JSON.stringify(after)}\n`);
}

// ---- storage copy (raw HTTP, so the old and new buckets can be used at the same time)
const BUCKET = process.env.SUPABASE_BUCKET || 'caredesk-files';
const hdr = (key) => ({ apikey: key, ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}) });
const objUrl = (base, key) => `${base}/storage/v1/object/${BUCKET}/${key.split('/').map(encodeURIComponent).join('/')}`;

async function listFolder(base, key, prefix) {
  const res = await fetch(`${base}/storage/v1/object/list/${BUCKET}`, {
    method: 'POST', headers: { ...hdr(key), 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefix, limit: 1000, offset: 0 }), signal: AbortSignal.timeout(60000),
  });
  if (res.status === 400 || res.status === 404) return [];
  if (!res.ok) throw new Error(`Listing the old bucket failed: ${res.status}`);
  return (await res.json()).filter((o) => o.id || o.metadata).map((o) => `${prefix}/${o.name}`);
}

async function copyObject(from, to, key) {
  const got = await fetch(objUrl(from.url, key), { headers: hdr(from.key), signal: AbortSignal.timeout(120000) });
  if (got.status === 404 || got.status === 400) return false;
  if (!got.ok) throw new Error(`Reading ${key} from the old bucket failed: ${got.status}`);
  const buf = Buffer.from(await got.arrayBuffer());
  const put = await fetch(objUrl(to.url, key), {
    method: 'POST', headers: { ...hdr(to.key), 'Content-Type': 'application/octet-stream', 'x-upsert': 'true' },
    body: buf, signal: AbortSignal.timeout(120000),
  });
  if (!put.ok) throw new Error(`Saving ${key} in the new bucket failed: ${put.status} ${(await put.text()).slice(0, 150)}`);
  return true;
}

async function main() {
  const need = (k) => { if (!process.env[k]) throw new Error(`${k} is not set.`); return process.env[k]; };
  const newDb = need('NEW_DATABASE_URL');
  const { db, close, DATA_DIR, TABLES } = require('../db');
  const newSchema = process.env.NEW_DB_SCHEMA || process.env.DB_SCHEMA || 'caredesk';
  if (newDb === process.env.DATABASE_URL && newSchema === (process.env.DB_SCHEMA || 'caredesk')) throw new Error('The new connection string is the same as the current one.');
  const sec = require('../security');
  const oldUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const newUrl = (process.env.NEW_SUPABASE_URL || '').replace(/\/+$/, '');
  const oldKey = process.env.OLD_SUPABASE_SECRET_KEY || process.env.SUPABASE_SECRET_KEY || '';
  const newKey = process.env.NEW_SUPABASE_SECRET_KEY || '';

  console.log('\n  1/4  Reading everything from the current database…');
  await sec.verifyKey();                                   // stops here if this PC's key doesn't match the data
  const dump = { format: 'caredesk-backup', version: 1, created_at: new Date().toISOString(), tables: {} };
  for (const t of TABLES) if (t !== 'sessions') dump.tables[t] = await db.all(`SELECT * FROM ${t}`);
  const before = Object.fromEntries(Object.entries(dump.tables).map(([k, v]) => [k, v.length]));
  const docKeys = dump.tables.documents.map((d) => `${d.clinic_id}/${d.id}.${d.ext}`);
  await close();
  console.log(`       ${before.clinics} clinics, ${before.patients} patients, ${before.documents} files, ${before.audit_log} activity entries.`);

  const dir = path.join(DATA_DIR, 'backups');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `caredesk-${new Date().toISOString().replace(/[:T]/g, '-').slice(0, 19)}.backup`);
  fs.writeFileSync(file, sec.encryptBuffer(zlib.gzipSync(Buffer.from(JSON.stringify(dump)))), { mode: 0o600 });
  console.log(`       Saved a backup of it first: ${path.basename(file)}`);

  console.log('  2/4  Loading it into the new database…');
  const env = { ...process.env, DB_SCHEMA: newSchema, DATABASE_URL: newDb, SUPABASE_URL: newUrl, SUPABASE_SECRET_KEY: newKey };
  const child = spawnSync(process.execPath, [__filename, 'restore', file, ...process.argv.filter((a) => a === '--replace')],
    { env, encoding: 'utf8' });
  const m = /@@COUNTS@@(.+)/.exec(child.stdout || '');
  if (child.status !== 0 || !m) throw new Error(`Loading into the new database failed:\n  ${(child.stderr || child.stdout || '').trim()}`);
  const after = JSON.parse(m[1]);

  console.log('  3/4  Copying uploaded files and backups…');
  let copied = 0, missing = 0;
  if (!newUrl || !newKey) {
    console.log('       Skipped: the new project\'s address or secret key was not given.');
  } else if (!oldUrl || !oldKey) {
    if (docKeys.length) throw new Error(`There are ${docKeys.length} uploaded files, but the OLD project's secret key was not given, so they can't be copied.`);
    console.log('       Nothing to copy.');
  } else {
    const keys = [...docKeys, ...await listFolder(oldUrl, oldKey, 'backups')];
    for (const k of keys) (await copyObject({ url: oldUrl, key: oldKey }, { url: newUrl, key: newKey }, k)) ? copied++ : missing++;
    console.log(`       ${copied} copied${missing ? `, ${missing} were already missing in the old project` : ''}.`);
  }

  console.log('  4/4  Checking…');
  const wrong = Object.keys(before).filter((t) => before[t] !== after[t]);
  if (wrong.length) throw new Error(`Row counts differ for: ${wrong.map((t) => `${t} ${before[t]}→${after[t]}`).join(', ')}`);
  console.log('       Every table has the same number of rows in both databases.');
  process.stdout.write(`\n@@RESULT@@${JSON.stringify({ before, after, copied, missing })}\n`);
}

const run = MODE === 'restore' ? restoreMode(process.argv[3]) : main();
// exitCode instead of process.exit(): a hard exit right after fetch() can crash Node on Windows (libuv assertion)
run.then(() => { process.exitCode = 0; }, (err) => { console.error(`\n  STOPPED: ${err.message}\n`); process.exitCode = 1; });
