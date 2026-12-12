import { queryPhp } from './phpDatabaseService.js';

const tables = new Set([
  'app_settings', 'assessments', 'conversations', 'daily_logs', 'meditation_sessions',
  'reflections', 'sleep_logs', 'wellness_reports',
]);

const functions = {
  save_daily_log: 'SELECT * FROM public.save_daily_log($1::jsonb)',
  save_sleep_log: 'SELECT * FROM public.save_sleep_log($1::jsonb)',
  save_app_settings: 'SELECT public.save_app_settings($1::jsonb) AS value',
  delete_wellness_data: 'SELECT public.delete_wellness_data() AS value',
  aura_storage_version: 'SELECT public.aura_storage_version() AS value',
};

function identifier(name) {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) throw new TypeError('Invalid database identifier');
  return `"${name}"`;
}

class TableRequest {
  constructor(userId, table) {
    if (!tables.has(table)) throw new TypeError('Unsupported database table');
    this.userId = userId;
    this.table = `public.${identifier(table)}`;
    this.operation = 'select';
    this.filters = [];
    this.sort = [];
    this.values = [];
  }

  select(columns = '*') {
    this.columns = columns === '*' ? '*' : columns.split(',').map(name => identifier(name.trim())).join(', ');
    return this;
  }

  insert(records) { this.operation = 'insert'; this.records = records; return this; }
  update(record) { this.operation = 'update'; this.record = record; return this; }
  delete() { this.operation = 'delete'; return this; }

  upsert(record, { onConflict, ignoreDuplicates }) {
    if (!ignoreDuplicates) throw new TypeError('Unsupported upsert operation');
    this.conflict = identifier(onConflict);
    return this.insert(record);
  }

  eq(column, value) {
    this.filters.push(`${identifier(column)} = $${this.values.push(value)}`);
    return this;
  }

  order(column, { ascending = true } = {}) {
    this.sort.push(`${identifier(column)} ${ascending ? 'ASC' : 'DESC'}`);
    return this;
  }

  range(start, end) {
    this.offset = start;
    this.limit = end - start + 1;
    return this;
  }

  async maybeSingle() {
    const { data, error } = await this.execute();
    if (error) return { data: null, error };
    if (data.length > 1) return { data: null, error: { code: 'PGRST116', message: 'Multiple rows returned' } };
    return { data: data[0] ?? null, error: null };
  }

  then(resolve, reject) { return this.execute().then(resolve, reject); }

  execute() {
    const values = [...this.values];
    const param = value => `$${values.push(value !== null && typeof value === 'object' ? JSON.stringify(value) : value)}`;
    const where = this.filters.length ? ` WHERE ${this.filters.join(' AND ')}` : '';
    const returnsRows = this.operation === 'select' || Boolean(this.columns);
    const returning = this.columns ? ` RETURNING ${this.columns}` : '';
    let query;
    switch (this.operation) {
      case 'select':
        query = `SELECT ${this.columns ?? '*'} FROM ${this.table}${where}`;
        if (this.sort.length) query += ` ORDER BY ${this.sort.join(', ')}`;
        if (this.limit !== undefined) query += ` LIMIT ${param(this.limit)} OFFSET ${param(this.offset)}`;
        break;
      case 'insert': {
        const records = Array.isArray(this.records) ? this.records : [this.records];
        const keys = Object.keys(records[0]);
        const tuples = records.map(record => `(${keys.map(key => param(record[key])).join(', ')})`);
        query = `INSERT INTO ${this.table} (${keys.map(identifier).join(', ')}) VALUES ${tuples.join(', ')}`;
        if (this.conflict) query += ` ON CONFLICT (${this.conflict}) DO NOTHING`;
        query += returning;
        break;
      }
      case 'update': {
        const assignments = Object.entries(this.record).map(([key, value]) => `${identifier(key)} = ${param(value)}`);
        query = `UPDATE ${this.table} SET ${assignments.join(', ')}${where}${returning}`;
        break;
      }
      case 'delete':
        query = `DELETE FROM ${this.table}${where}${returning}`;
        break;
    }
    return queryPhp(this.userId, query, values, { returnsRows });
  }
}

export function createPhpDataClient(userId) {
  return {
    from: table => new TableRequest(userId, table),
    async rpc(name, args) {
      if (!Object.hasOwn(functions, name)) throw new TypeError('Unsupported database function');
      const { data, error } = await queryPhp(userId, functions[name], args ? [JSON.stringify(args.payload)] : []);
      if (error) return { data: null, error };
      return { data: data.length === 1 && Object.hasOwn(data[0], 'value') ? data[0].value : data, error: null };
    },
  };
}
