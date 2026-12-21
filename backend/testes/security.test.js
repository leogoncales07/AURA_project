import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import os from 'node:os';
import fs from 'node:fs/promises';
import path from 'node:path';

// Keep local PHP credentials and live database connections out of mock tests.
process.env.AURA_PHP_DATABASE = 'false';
process.env.AURA_SLEEP_PHP = '';
process.env.S_URL = 'https://supabase.test';
process.env.S_ANON = 'test-anon-key';
process.env.S_SERV = 'test-service-key';
process.env.NODE_ENV = 'production';
process.env.PASSWORD_RESET_URL = 'https://aura.test/reset-password';
const legacyDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'aura-test-'));
process.env.AURA_LEGACY_DATA_URL = pathToFileURL(legacyDirectory + path.sep).href;
const originalFetch = globalThis.fetch;
const alice = '11111111-1111-4111-8111-111111111111';
const bob = '22222222-2222-4222-8222-222222222222';
let summaryFixtures = false;
let requests = [], failTable = '', failDelete = false, recoveryFailure = null, geminiRequest = null, server, base;
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const progressRecords = { meditation_sessions: new Map(), wellness_reports: new Map() };
globalThis.fetch = async (input, options = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url);
  const headers = new Headers(options.headers || input.headers);
  const method = options.method || 'GET';
  const body = options.body ? JSON.parse(options.body) : null;
  if (url.hostname === 'generativelanguage.googleapis.com') {
    geminiRequest = body;
    return json({ candidates: [{ content: { parts: [{ text: 'English assessment summary.' }] } }] });
  }
  if (url.hostname !== 'supabase.test') return originalFetch(input, options);
  requests.push({ url, method, body, token: headers.get('authorization') });
  if (url.pathname === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password') {
    return json({ access_token: 'test-access', refresh_token: 'test-refresh', expires_in: 3600, token_type: 'bearer', user: { id: alice } });
  }
  if (url.pathname === '/auth/v1/user' && method === 'GET') {
    const id = headers.get('authorization') === 'Bearer bob' ? bob : alice;
    if (headers.get('authorization') === 'Bearer invalid') return json({ msg: 'Invalid token' }, 401);
    return json({ id, email: 'test@example.com', user_metadata: { name: 'Test', id: 'forged-id' } });
  }
  if (url.pathname === '/auth/v1/user' && method === 'PUT') {
    if (failTable === 'profile') return json({ msg: 'Service unavailable' }, 503);
    return json({ id: alice, email: 'test@example.com', user_metadata: body.data });
  }
  if (url.pathname.includes('/auth/v1/admin/users/')) return failDelete ? json({ msg: 'Delete failed' }, 500) : json({});
  if (url.pathname === '/auth/v1/recover') return recoveryFailure ? json({ error_code: recoveryFailure.code, msg: 'Email delivery failed' }, recoveryFailure.status) : json({});
  if (failTable === 'asrsConstraint' && url.pathname.endsWith('/assessments') && method === 'POST') {
    return json({ code: '23514', message: 'new row violates check constraint "assessments_questionnaire_check"' }, 400);
  }
  if (failTable && url.pathname.endsWith('/' + failTable)) return json({ code: '42P01', message: 'Unavailable' }, 503);
  const progressTable = progressRecords[url.pathname.split('/').at(-1)];
  if (progressTable) {
    if (method === 'POST') { if (!progressTable.has(body.id)) progressTable.set(body.id, { ...body, created_at: '2026-01-01T12:00:00Z' }); return json(null, 201); }
    const rows = [...progressTable.values()].filter(row => (!url.searchParams.has('user_id') || 'eq.' + row.user_id === url.searchParams.get('user_id')) && (!url.searchParams.has('id') || 'eq.' + row.id === url.searchParams.get('id')));
    if (method === 'DELETE') rows.forEach(row => progressTable.delete(row.id));
    return json(rows);
  }
  if (summaryFixtures && url.pathname.endsWith('/daily_logs')) return json([{ mood_score: 7, notes: 'private-test-note' }]);
  if (summaryFixtures && url.pathname.endsWith('/sleep_logs')) return json([{ hours: '8.5', notes: 'private-test-note' }]);
  if (url.pathname.endsWith('/app_settings')) return json({ preferences: { theme: 'light' } });
  if (url.pathname.endsWith('/rpc/save_daily_log')) return json([{ id: 'log-id', mood_score: body.payload.mood_score, created_at: new Date().toISOString() }]);
  if (url.pathname.endsWith('/rpc/save_app_settings')) return json(body.payload);
  if (url.pathname.endsWith('/rpc/aura_storage_version')) return json(1);
  return json([]);
};
before(async () => {
  const { default: app } = await import('../src/app.js');
  server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => {
  globalThis.fetch = originalFetch;
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
  const { default: pool } = await import('../src/base-de-dados/db.js');
  await pool.end();
});
async function call(path, body, token = 'alice', method = body ? 'POST' : 'GET') {
  const response = await originalFetch(base + path, { method, headers: {
    ...(token ? { Authorization: 'Bearer ' + token } : {}), 'Content-Type': 'application/json',
  }, ...(body ? { body: JSON.stringify(body) } : {}) });
  return { status: response.status, body: await response.json() };
}

test('all five questionnaires are listed and open with the full question set in each app language', async () => {
  const counts = { 'PHQ-9': 9, 'GAD-7': 7, 'WHO-5': 5, 'PSS-10': 10, 'ASRS-6': 6 };
  for (const language of ['pt', 'en', 'es', 'fr', 'de']) {
    const list = await call('/questionnaires?lang=' + language);
    assert.equal(list.status, 200);
    const rows = list.body.questionnaires;
    assert.deepEqual(rows.map(row => row.id).sort(), Object.keys(counts).sort());
    for (const row of rows) {
      assert.ok(row.name?.trim());
      const form = await call('/questionnaires/' + row.id + '?lang=' + language);
      assert.equal(form.status, 200);
      assert.equal(form.body.name, row.name);
      assert.equal(form.body.questions.length, counts[row.id]);
    }
  }
});

test('mobile password login returns the user and session tokens with mocked Auth', async () => {
  const result = await call('/auth/login', { email: 'mobile@example.test', password: 'synthetic-only' }, null);
  assert.equal(result.status, 200);
  assert.equal(result.body.user.id, alice);
  assert.equal(result.body.access_token, 'test-access');
  assert.equal(result.body.refresh_token, 'test-refresh');
});

test('all wellness routes reject anonymous requests', async () => {
  for (const [path, body] of [
    [`/companion/${alice}/logs`], [`/companion/${alice}/sleep`], [`/companion/${alice}/stats`],
    [`/companion/${alice}/conversations`], ['/companion/log', { user_id: alice, mood_score: 5 }],
    ['/companion/chat', { user_id: alice, message: 'hello' }], ['/companion/reflection', { user_id: alice, text: 'hi' }],
    [`/assessments/${alice}/history`], ['/assessments/submit', { user_id: alice }],
  ]) assert.equal((await call(path, body, null)).status, 401, path);
});
test('health checks work without authentication or database requests', async () => {
  requests = [];
  const result = await call('/health', undefined, null);
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { status: 'ok', service: 'aura-api', schoolDemo: false });
  assert.equal(requests.length, 0);
});
test('progress is authenticated, owner scoped and saves immutable idempotent records', async () => {
  assert.equal((await call('/progress', undefined, null)).status, 401);
  assert.equal((await call('/progress/record-id', {}, null)).status, 401);
  const allocated = await call('/progress/record-id', {});
  assert.match(allocated.body.id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  assert.equal((await call('/progress?time_zone=invalid')).status, 400);
  const id = '33333333-3333-4333-8333-333333333333';
  const session = { id, user_id: alice, practice_id: 'box_breathing', title: 'Synthetic', duration_seconds: 60, practiced_seconds: 60 };
  assert.equal((await call('/progress/meditations', { ...session, user_id: bob })).status, 403);
  assert.equal((await call('/progress/meditations', { ...session, practiced_seconds: 1 })).status, 400);
  assert.equal((await call('/progress/meditations', session)).status, 201);
  assert.equal((await call('/progress/meditations', session)).status, 201);
  assert.equal(progressRecords.meditation_sessions.size, 1);
  assert.equal((await call('/progress')).body.entries.length, 1);
  assert.equal((await call('/progress', undefined, 'bob')).body.entries.length, 0);
  const report = await call('/progress/reports', { id, period: '2001-01', time_zone: 'UTC' });
  assert.equal(report.status, 201); assert.equal(report.body.report.snapshot.meditationSessions, 0);
  const retry = await call('/progress/reports', { id, period: '2001-01', time_zone: 'UTC' });
  assert.equal(retry.body.report.created_at, report.body.report.created_at);
  assert.equal(progressRecords.wellness_reports.size, 1);
  assert.equal((await call('/progress/reports', { id, period: '2001-01', snapshot: { avgMood: 999 } })).status, 400);
  assert.equal((await call(`/progress/reports/${id}`, undefined, 'bob', 'DELETE')).status, 404);
  assert.equal((await call(`/progress/reports/${id}`, undefined, 'alice', 'DELETE')).status, 200);
  for (const table of Object.values(progressRecords)) table.clear();
});
test('recovery reports delivery configuration and quota failures accurately', async () => {
  recoveryFailure = { code: 'email_address_not_authorized', status: 403 };
  const delivery = await call('/auth/forgot-password', { email: 'test@example.com' }, null);
  assert.equal(delivery.status, 503);
  assert.equal(delivery.body.error.code, 'RECOVERY_DELIVERY_UNAVAILABLE');
  recoveryFailure = { code: 'over_email_send_rate_limit', status: 429 };
  const limited = await call('/auth/forgot-password', { email: 'test@example.com' }, null);
  assert.equal(limited.status, 429);
  assert.equal(limited.body.error.code, 'RECOVERY_RATE_LIMITED');
  recoveryFailure = null;
});
test('ownership cannot be forged through URLs, bodies, or user metadata', async () => {
  requests = [];
  assert.equal((await call(`/companion/${bob}/logs`)).status, 403);
  assert.equal((await call('/companion/log', { user_id: bob, mood_score: 5 })).status, 403);
  assert.equal((await call(`/assessments/${bob}/history`)).status, 403);
  const own = await call(`/companion/${alice}/logs`);
  assert.equal(own.status, 200);
  assert.equal(requests.filter(r => r.url.pathname.startsWith('/rest')).length, 1);
  assert.equal(requests.at(-1).url.searchParams.get('user_id'), 'eq.' + alice);
  assert.equal(requests.at(-1).token, 'Bearer alice');
});
test('invalid answers and mood values cannot be persisted', async () => {
  assert.equal((await call('/companion/log', { user_id: alice, mood_score: 11 })).status, 400);
  assert.equal((await call('/companion/sleep', { user_id: alice, hours: -2 })).status, 400);
  assert.equal((await call('/assessments/submit', { user_id: alice, questionnaire_id: 'PHQ-9', answers: Array(9).fill('3') })).status, 400);
});
test('assessment summary follows the selected language on web and mobile requests', async () => {
  const previousKey = process.env.G_KEY;
  const previousEnabled = process.env.GEMINI_ENABLED;
  try {
    process.env.G_KEY = 'test-key';
    process.env.GEMINI_ENABLED = 'true';
    geminiRequest = null;
    const english = await call('/assessments/submit', {
      user_id: alice, questionnaire_id: 'WHO-5', answers: Array(5).fill(4), language: 'en',
    });
    assert.equal(english.status, 201);
    assert.equal(english.body.ai_summary, 'English assessment summary.');
    assert.match(geminiRequest.systemInstruction.parts[0].text, /only in English/);
    assert.match(geminiRequest.contents[0].parts[0].text, /Have you been feeling cheerful/);
    assert.doesNotMatch(geminiRequest.contents[0].parts[0].text, /Tem-se sentido alegre/);

    const portuguese = await call('/assessments/submit', {
      user_id: alice, questionnaire_id: 'WHO-5', answers: Array(5).fill(4), language: 'pt',
    });
    assert.equal(portuguese.status, 201);
    assert.match(geminiRequest.systemInstruction.parts[0].text, /only in European Portuguese \(pt-PT\)/);

    process.env.GEMINI_ENABLED = 'false';
    const german = await call('/assessments/submit', {
      user_id: alice, questionnaire_id: 'WHO-5', answers: Array(5).fill(4), language: 'de',
    });
    assert.equal(german.status, 201);
    assert.match(german.body.ai_summary, /^Vielen Dank/);
    assert.equal((await call('/assessments/submit', {
      user_id: alice, questionnaire_id: 'WHO-5', answers: Array(5).fill(4), language: 'xx',
    })).status, 400);
  } finally {
    if (previousKey === undefined) delete process.env.G_KEY; else process.env.G_KEY = previousKey;
    if (previousEnabled === undefined) delete process.env.GEMINI_ENABLED; else process.env.GEMINI_ENABLED = previousEnabled;
  }
});

test('ASRS uses the official six-item scoring and keeps answers out of Gemini', async () => {
  const previousKey = process.env.G_KEY;
  const previousEnabled = process.env.GEMINI_ENABLED;
  try {
    process.env.G_KEY = 'test-key';
    process.env.GEMINI_ENABLED = 'true';
    geminiRequest = null;

    for (const language of ['pt', 'en', 'es', 'fr', 'de']) {
      const form = await call(`/questionnaires/ASRS-6?lang=${language}`);
      assert.equal(form.status, 200);
      assert.equal(form.body.questions.length, 6);
      assert.equal(form.body.options.length, 5);
      assert.deepEqual(form.body.shadedFrom, [2, 2, 2, 3, 3, 3]);
      assert.match(form.body.attribution, /New York University.*Harvard College/);
      if (language === 'pt') {
        assert.match(form.body.name, /PHDA/);
        assert.match(form.body.questions[0], /detalhes de um projeto/);
        assert.match(form.body.attribution, /Mariana Rigueiro Neves/);
      }
    }

    const submit = answers => call('/assessments/submit', {
      user_id: alice, questionnaire_id: 'ASRS-6', answers, language: 'fr',
    });
    const below = await submit([2, 2, 2, 2, 2, 2]);
    assert.equal(below.status, 201);
    assert.deepEqual(below.body.score_data, { total_score: 3, risk_level: 'screen_negative' });
    const atThreshold = await submit([2, 2, 1, 3, 3, 2]);
    assert.equal(atThreshold.status, 201);
    assert.deepEqual(atThreshold.body.score_data, { total_score: 4, risk_level: 'screen_positive' });
    assert.equal(atThreshold.body.assessment.language, 'fr');
    assert.equal(atThreshold.body.ai_summary, null);
    assert.equal(geminiRequest, null);
    assert.equal((await submit([2, 2, 2, 3, 3, 5])).status, 400);
    assert.equal((await submit([2, 2, 2, 3, 3])).status, 400);
  } finally {
    if (previousKey === undefined) delete process.env.G_KEY; else process.env.G_KEY = previousKey;
    if (previousEnabled === undefined) delete process.env.GEMINI_ENABLED; else process.env.GEMINI_ENABLED = previousEnabled;
  }
});

test('chat requests recent values only with explicit consent and excludes notes', async () => {
  const prior = { G_KEY: process.env.G_KEY, GEMINI_ENABLED: process.env.GEMINI_ENABLED };
  try {
    process.env.G_KEY = 'test-key';
    process.env.GEMINI_ENABLED = 'true';
    summaryFixtures = true;
    requests = [];
    assert.equal((await call('/companion/chat', { message: 'Hello' })).status, 200);
    assert.ok(!requests.some(r => /\/(daily_logs|sleep_logs)$/.test(r.url.pathname)));
    assert.match(JSON.stringify(geminiRequest), /No records shared/);
    assert.equal((await call('/companion/chat', { message: 'Hello', share_summary: 'false' })).status, 400);
    assert.equal((await call('/companion/chat', { message: 'Hello', share_summary: true })).status, 200);
    const context = geminiRequest.contents.at(-1).parts.at(-1).text;
    assert.match(context, /"moodOutOfTen":\[7\]/);
    assert.match(context, /"sleepHours":\[8.5\]/);
    assert.doesNotMatch(JSON.stringify(geminiRequest), /private-test-note/);
  } finally {
    summaryFixtures = false;
    for (const [key, value] of Object.entries(prior)) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});

test('invalid or equal sleep times cannot create a fabricated duration', async () => {
  for (const wakeTime of ['24:50', '07:00', '07:01']) {
    assert.equal((await call('/companion/sleep', { bedTime: '07:00', wakeTime, hours: 8 })).status, 400);
  }
});

test('companion uses the selected language for the model and the offline reply', async () => {
  const previousKey = process.env.G_KEY;
  const previousEnabled = process.env.GEMINI_ENABLED;
  try {
    process.env.G_KEY = 'test-key';
    process.env.GEMINI_ENABLED = 'true';
    geminiRequest = null;
    const english = await call('/companion/chat', { user_id: alice, message: 'Oi', language: 'en' });
    assert.equal(english.status, 200);
    assert.match(geminiRequest.systemInstruction.parts[0].text, /only in English/);
    assert.equal(geminiRequest.contents.at(-1).parts[0].text, 'Oi');

    const portuguese = await call('/companion/chat', { user_id: alice, message: 'Olá', language: 'pt' });
    assert.equal(portuguese.status, 200);
    assert.match(geminiRequest.systemInstruction.parts[0].text, /only in European Portuguese \(pt-PT\)/);

    process.env.GEMINI_ENABLED = 'false';
    const french = await call('/companion/chat', { user_id: alice, message: 'Ok', language: 'fr' });
    assert.equal(french.status, 200);
    assert.match(french.body.response, /^Merci/);
  } finally {
    if (previousKey === undefined) delete process.env.G_KEY; else process.env.G_KEY = previousKey;
    if (previousEnabled === undefined) delete process.env.GEMINI_ENABLED; else process.env.GEMINI_ENABLED = previousEnabled;
  }
});
test('ASRS reports the required schema update when the database rejects the questionnaire', async () => {
  failTable = 'asrsConstraint';
  try {
    const result = await call('/assessments/submit', {
      user_id: alice, questionnaire_id: 'ASRS-6', answers: Array(6).fill(0), language: 'pt',
    });
    assert.equal(result.status, 503);
    assert.equal(result.body.error.code, 'ASSESSMENT_SCHEMA_UPDATE_REQUIRED');
  } finally {
    failTable = '';
  }
});
test('database outages produce an error instead of false success or local fallback', async () => {
  failTable = 'save_daily_log';
  assert.equal((await call('/companion/log', { user_id: alice, mood_score: 5 })).status, 503);
  failTable = 'daily_logs';
  assert.equal((await call(`/companion/${alice}/logs`)).status, 503);
  failTable = 'profile';
  assert.equal((await call('/api/v1/account/profile', { display_name: 'Alice' }, 'alice', 'PATCH')).status, 503);
  failTable = '';
});
test('profile and settings updates persist remotely', async () => {
  const result = await call('/api/v1/account/profile', { display_name: 'Alice', bio: 'Hello' }, 'alice', 'PATCH');
  assert.equal(result.status, 200);
  assert.equal(result.body.data.name, 'Alice');
  const settings = await call('/api/v1/settings', { theme: 'dark', accent_color: 'violet', sleep_target_hours: 8 }, 'alice', 'PATCH');
  assert.equal(settings.status, 200);
  assert.equal(settings.body.data.theme, 'dark');
  assert.equal((await call('/api/v1/settings', { unexpected: true }, 'alice', 'PATCH')).status, 400);
});
test('export contains conversations and preferences without internal token hashes', async () => {
  const result = await call('/api/v1/account/export', {});
  assert.equal(result.status, 200);
  assert.ok(Array.isArray(result.body.data.conversations));
  assert.equal(result.body.data.settings.theme, 'light');
  assert.equal(result.body.data.user.current_token_hash, undefined);
});
test('account deletion calls Supabase Auth and propagates failures', async () => {
  requests = [];
  assert.equal((await call('/api/v1/account/delete', { confirm: 'wrong' })).status, 400);
  failDelete = true;
  assert.equal((await call('/api/v1/account/delete', { confirm: 'DELETE' })).status, 503);
  failDelete = false;
  assert.equal((await call('/api/v1/account/delete', { confirm: 'DELETE' })).status, 200);
  assert.ok(requests.some(r => r.method === 'DELETE' && r.url.pathname.endsWith('/admin/users/' + alice)));
});
test('password recovery uses configured callback, never an arbitrary client redirect', async () => {
  requests = [];
  assert.equal((await call('/auth/forgot-password', { email: 'test@example.com', redirectTo: 'https://evil.test' }, null)).status, 200);
  assert.equal(requests.at(-1).url.searchParams.get('redirect_to'), process.env.PASSWORD_RESET_URL);
});
test('empty dashboard reports no fabricated measurements', async () => {
  const result = await call(`/companion/${alice}/stats`);
  assert.equal(result.status, 200);
  assert.equal(result.body.streak, 0);
  assert.equal(result.body.latestLog.mood_score, null);
  assert.deepEqual(result.body.weeklyMood, Array(7).fill(null));
});
test('missing database migration blocks account deletion before deleting Auth user', async () => {
  requests = []; failTable = 'aura_storage_version';
  assert.equal((await call('/api/v1/account/delete', { confirm: 'DELETE' })).status, 503);
  assert.ok(!requests.some(r => r.method === 'DELETE' && r.url.pathname.includes('/admin/users/')));
  failTable = '';
});
test('concurrent legacy cleanup cannot restore another deleted user', async () => {
  const file = path.join(legacyDirectory, 'logs.json');
  await fs.writeFile(file, JSON.stringify({ [alice]: [{ mood_score: 5 }], [bob]: [{ mood_score: 7 }], survivor: [] }));
  const { purgeLegacyData } = await import('../src/servicos/legacyDataService.js');
  await Promise.all([purgeLegacyData(alice), purgeLegacyData(bob)]);
  assert.deepEqual(JSON.parse(await fs.readFile(file, 'utf8')), { survivor: [] });
});
