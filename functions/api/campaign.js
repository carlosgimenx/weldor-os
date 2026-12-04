import { normalize, accessKey, matchesReport, reports } from '../../game.mjs';

const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const json = (body, status = 200) => Response.json(body, { status, headers });
const validId = id => typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
const validEmail = value => value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const https = value => typeof value === 'string' && /^https:\/\//.test(value);

async function counts(db) {
  return db.prepare('SELECT COUNT(*) AS attempts, COUNT(purged_at) AS completed FROM runs').first();
}

export async function onRequestGet({ env }) {
  const launch = Date.parse(env.LAUNCH_AT);
  return json({
    counts: env.WELDOR_DB ? await counts(env.WELDOR_DB) : null,
    launchAt: Number.isFinite(launch) ? new Date(launch).toISOString() : null,
    bookUrl: Date.now() >= launch && https(env.BOOK_URL) ? env.BOOK_URL : null,
    privacyUrl: https(env.PRIVACY_URL) ? env.PRIVACY_URL : null,
    subscriptions: Boolean(env.WELDOR_DB && https(env.PRIVACY_URL))
  });
}

export async function onRequestPost({ env, request }) {
  if (!env.WELDOR_DB) return json({ error: 'unavailable' }, 503);
  if (request.headers.get('Origin') !== new URL(request.url).origin) return json({ error: 'origin' }, 403);
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return json({ error: 'format' }, 415);
  const raw = await request.text();
  if (raw.length > 4096) return json({ error: 'size' }, 413);
  let body;
  try { body = JSON.parse(raw); } catch { return json({ error: 'format' }, 400); }
  if (!validId(body?.id)) return json({ error: 'id' }, 400);
  const db = env.WELDOR_DB;
  const id = body.id.toLowerCase();
  const now = new Date().toISOString();
  if (body.action === 'progress') {
    const entries = body.reports;
    if (!Array.isArray(entries) || entries.length > reports.length ||
      (entries.length && normalize(body.access) !== accessKey) ||
      !entries.every((values, index) => matchesReport(index, values))) return json({ error: 'reports' }, 400);
    if (body.purged && (entries.length !== reports.length || body.annex !== true)) return json({ error: 'incomplete' }, 400);
    await db.prepare(`INSERT INTO runs (id, started_at, progress, purged_at) VALUES (?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET progress = MAX(runs.progress, excluded.progress),
      purged_at = COALESCE(runs.purged_at, excluded.purged_at)`)
      .bind(id, now, entries.length, body.purged ? now : null).run();
    return json({ counts: await counts(db) });
  }
  if (body.action === 'subscribe') {
    if (!https(env.PRIVACY_URL)) return json({ error: 'unavailable' }, 503);
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (body.consent !== true || !validEmail(email)) return json({ error: 'consent_or_email' }, 400);
    const run = await db.prepare('SELECT purged_at FROM runs WHERE id = ?').bind(id).first();
    if (!run?.purged_at) return json({ error: 'incomplete' }, 403);
    await db.prepare('INSERT INTO subscribers (email, consent_at, run_id) VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING')
      .bind(email, now, id).run();
    return json({ saved: true });
  }
  return json({ error: 'action' }, 400);
}
