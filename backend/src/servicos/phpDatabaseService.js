import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { AppError } from '../utilitarios/appError.js';

const script = fileURLToPath(new URL('../base-de-dados/database.php', import.meta.url));

export const phpDatabaseEnabled = () => process.env.AURA_PHP_DATABASE === 'true';

async function collectRecords(stdout) {
  const rows = [];
  for await (const line of createInterface({ input: stdout, crlfDelay: Infinity })) {
    rows.push(JSON.parse(line));
  }
  return rows;
}

export async function queryPhp(userId, query, values, { authenticated = true, returnsRows = true } = {}) {
  const { AURA_SLEEP_PHP, AURA_SLEEP_DB_DSN, AURA_SLEEP_DB_USER, AURA_SLEEP_DB_PASSWORD, PATH, SystemRoot } = process.env;
  if (!AURA_SLEEP_PHP || !AURA_SLEEP_DB_DSN || !AURA_SLEEP_DB_USER || !AURA_SLEEP_DB_PASSWORD) {
    return { data: null, error: { code: 'PHP_DATABASE_CONFIG', message: 'PHP database configuration is incomplete' } };
  }
  const child = spawn(AURA_SLEEP_PHP, [
    '-d', 'display_errors=stderr', '-d', 'display_startup_errors=0', '-d', 'extension=pdo_pgsql', script,
  ], {
    env: { AURA_SLEEP_DB_DSN, AURA_SLEEP_DB_USER, AURA_SLEEP_DB_PASSWORD, PATH, SystemRoot },
    stdio: ['pipe', 'pipe', 'pipe'],
    timeout: 15000,
    windowsHide: true,
  });
  child.stdin.on('error', () => {});
  let diagnostics = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', chunk => {
    if (diagnostics.length < 4096) diagnostics += chunk.slice(0, 4096);
  });

  try {
    const results = Promise.all([once(child, 'close'), collectRecords(child.stdout)]);
    child.stdin.end(JSON.stringify({ userId, query, values, authenticated, returnsRows }));
    const [[code], rows] = await results;
    if (code === 0) return { data: rows, error: null };
    const error = JSON.parse(diagnostics);
    return { data: null, error };
  } catch {
    return { data: null, error: { code: 'PHP_DATABASE', message: 'PHP database query failed' } };
  } finally {
    child.kill();
  }
}

export async function readSleepWithPhp(userId, limit) {
  const { data, error } = await queryPhp(userId,
    'SELECT * FROM public.sleep_logs WHERE user_id = $1 ORDER BY created_at DESC, id LIMIT $2',
    [userId, limit === Infinity ? null : limit], { authenticated: false });
  if (error || data.some(row => row.user_id !== userId)) {
    throw new AppError('Data could not be saved or loaded. Please try again.', 503);
  }
  return data;
}
