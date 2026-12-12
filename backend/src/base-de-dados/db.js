import pg from 'pg';
import dotenv from 'dotenv';
import { phpDatabaseEnabled, queryPhp } from '../servicos/phpDatabaseService.js';
import { AppError } from '../utilitarios/appError.js';

const { Pool } = pg;
dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/aura'
});

export const query = (text, params) => pool.query(text, params);

export async function queryForUser(userId, text, params) {
  if (!phpDatabaseEnabled()) return query(text, params);
  const returnsRows = /^\s*SELECT\b/i.test(text) || /\bRETURNING\b/i.test(text);
  const { data, error } = await queryPhp(userId, text, params, { authenticated: false, returnsRows });
  if (error) throw new AppError('Data could not be saved or loaded. Please try again.', 503);
  return { rows: data };
}

export default pool;
