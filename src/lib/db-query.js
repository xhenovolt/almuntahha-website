/**
 * Database Query Builder
 * Provides a Supabase-like API for querying the database
 * Uses postgres.js under the hood
 */

import sql from './db.js';

/**
 * Query builder that mimics Supabase client API
 * Usage: const result = await db.from('users').select('*').eq('role', 'learner').limit(10);
 */
class QueryBuilder {
  constructor(tableName) {
    this.tableName = tableName;
    this.selectColumns = '*';
    this.whereConditions = [];
    this.orderByClause = null;
    this.limitValue = null;
    this.offsetValue = null;
    this.isSingleResult = false;
    this.countOption = null;
    this.rangeStart = null;
    this.rangeEnd = null;
  }

  select(columns = '*', options = {}) {
    this.selectColumns = columns;
    if (options.count) {
      this.countOption = options.count;
    }
    return this;
  }

  eq(column, value) {
    this.whereConditions.push({ column, op: '=', value });
    return this;
  }

  neq(column, value) {
    this.whereConditions.push({ column, op: '!=', value });
    return this;
  }

  gt(column, value) {
    this.whereConditions.push({ column, op: '>', value });
    return this;
  }

  gte(column, value) {
    this.whereConditions.push({ column, op: '>=', value });
    return this;
  }

  lt(column, value) {
    this.whereConditions.push({ column, op: '<', value });
    return this;
  }

  lte(column, value) {
    this.whereConditions.push({ column, op: '<=', value });
    return this;
  }

  like(column, value) {
    this.whereConditions.push({ column, op: 'LIKE', value });
    return this;
  }

  ilike(column, value) {
    this.whereConditions.push({ column, op: 'ILIKE', value });
    return this;
  }

  in(column, values) {
    this.whereConditions.push({ column, op: 'IN', value: values });
    return this;
  }

  is(column, value) {
    if (value === null) {
      this.whereConditions.push({ column, op: 'IS NULL', value: null });
    } else {
      this.whereConditions.push({ column, op: 'IS', value });
    }
    return this;
  }

  isNot(column, value) {
    if (value === null) {
      this.whereConditions.push({ column, op: 'IS NOT NULL', value: null });
    }
    return this;
  }

  or(conditions) {
    // Simple OR support - parses string like "title_en.ilike.%search%,title_ar.ilike.%search%"
    this.whereConditions.push({ type: 'or', conditions });
    return this;
  }

  order(column, options = {}) {
    const direction = options.ascending === false ? 'DESC' : 'ASC';
    const nulls = options.nullsFirst ? 'NULLS FIRST' : '';
    this.orderByClause = `${column} ${direction} ${nulls}`.trim();
    return this;
  }

  limit(count) {
    this.limitValue = count;
    return this;
  }

  range(start, end) {
    this.rangeStart = start;
    this.rangeEnd = end;
    this.limitValue = end - start + 1;
    this.offsetValue = start;
    return this;
  }

  single() {
    this.isSingleResult = true;
    this.limitValue = 1;
    return this;
  }

  async execute() {
    try {
      const columns = this.selectColumns === '*' ? '*' : this.selectColumns;
      let query = `SELECT ${columns} FROM ${this.tableName}`;

      // Build WHERE clause
      if (this.whereConditions.length > 0) {
        const whereParts = [];
        const values = [];

        for (const cond of this.whereConditions) {
          if (cond.type === 'or') {
            // Parse Supabase-style OR condition
            const orParts = cond.conditions.split(',').map(c => {
              const [col, op, val] = c.split('.');
              if (op === 'ilike') {
                return `${col} ILIKE '${val}'`;
              }
              return `${col} = '${val}'`;
            });
            whereParts.push(`(${orParts.join(' OR ')})`);
          } else if (cond.op === 'IN') {
            const placeholders = cond.value.map(v => `'${v}'`).join(', ');
            whereParts.push(`${cond.column} IN (${placeholders})`);
          } else if (cond.op === 'IS NULL') {
            whereParts.push(`${cond.column} IS NULL`);
          } else if (cond.op === 'IS NOT NULL') {
            whereParts.push(`${cond.column} IS NOT NULL`);
          } else {
            whereParts.push(`${cond.column} ${cond.op} '${cond.value}'`);
          }
        }

        query += ` WHERE ${whereParts.join(' AND ')}`;
      }

      // Add ORDER BY
      if (this.orderByClause) {
        query += ` ORDER BY ${this.orderByClause}`;
      }

      // Add LIMIT and OFFSET
      if (this.limitValue !== null) {
        query += ` LIMIT ${this.limitValue}`;
      }
      if (this.offsetValue !== null) {
        query += ` OFFSET ${this.offsetValue}`;
      }

      // Execute query
      const result = await sql.unsafe(query);

      // Get count if requested
      let count = null;
      if (this.countOption === 'exact') {
        const countResult = await sql.unsafe(
          `SELECT COUNT(*) as count FROM ${this.tableName}` +
          (this.whereConditions.length > 0 ? ` WHERE ${this.whereConditions.map(c => {
            if (c.op === 'IS NULL') return `${c.column} IS NULL`;
            if (c.op === 'IS NOT NULL') return `${c.column} IS NOT NULL`;
            return `${c.column} ${c.op} '${c.value}'`;
          }).join(' AND ')}` : '')
        );
        count = parseInt(countResult[0]?.count || 0);
      }

      // Return data
      const data = this.isSingleResult ? (result[0] || null) : result;
      return { data, error: null, count };

    } catch (error) {
      console.error('Query error:', error);
      return { data: null, error: { message: error.message }, count: null };
    }
  }

  // Alias for execute - matches Supabase API
  then(resolve, reject) {
    return this.execute().then(resolve, reject);
  }
}

/**
 * Insert builder
 */
class InsertBuilder {
  constructor(tableName) {
    this.tableName = tableName;
    this.insertData = null;
    this.returnColumns = null;
    this.isSingleResult = false;
  }

  values(data) {
    this.insertData = data;
    return this;
  }

  select(columns = '*') {
    this.returnColumns = columns;
    return this;
  }

  single() {
    this.isSingleResult = true;
    return this;
  }

  async execute() {
    try {
      if (!this.insertData) {
        return { data: null, error: { message: 'No data to insert' } };
      }

      const columns = Object.keys(this.insertData);
      const values = Object.values(this.insertData);
      const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');

      let query = `INSERT INTO ${this.tableName} (${columns.join(', ')}) VALUES (${placeholders})`;

      if (this.returnColumns) {
        query += ` RETURNING ${this.returnColumns}`;
      }

      const result = await sql.unsafe(query, values);
      const data = this.isSingleResult ? (result[0] || null) : result;
      return { data, error: null };

    } catch (error) {
      console.error('Insert error:', error);
      return { data: null, error: { message: error.message } };
    }
  }

  then(resolve, reject) {
    return this.execute().then(resolve, reject);
  }
}

/**
 * Update builder
 */
class UpdateBuilder {
  constructor(tableName) {
    this.tableName = tableName;
    this.updateData = null;
    this.whereConditions = [];
    this.returnColumns = null;
    this.isSingleResult = false;
  }

  set(data) {
    this.updateData = data;
    return this;
  }

  eq(column, value) {
    this.whereConditions.push({ column, op: '=', value });
    return this;
  }

  select(columns = '*') {
    this.returnColumns = columns;
    return this;
  }

  single() {
    this.isSingleResult = true;
    return this;
  }

  async execute() {
    try {
      if (!this.updateData) {
        return { data: null, error: { message: 'No data to update' } };
      }

      const columns = Object.keys(this.updateData);
      const values = Object.values(this.updateData);
      const setClause = columns.map((col, i) => `${col} = $${i + 1}`).join(', ');

      let query = `UPDATE ${this.tableName} SET ${setClause}`;

      if (this.whereConditions.length > 0) {
        const whereParts = this.whereConditions.map((c, i) =>
          `${c.column} ${c.op} $${columns.length + i + 1}`
        );
        query += ` WHERE ${whereParts.join(' AND ')}`;
        values.push(...this.whereConditions.map(c => c.value));
      }

      if (this.returnColumns) {
        query += ` RETURNING ${this.returnColumns}`;
      }

      const result = await sql.unsafe(query, values);
      const data = this.isSingleResult ? (result[0] || null) : result;
      return { data, error: null };

    } catch (error) {
      console.error('Update error:', error);
      return { data: null, error: { message: error.message } };
    }
  }

  then(resolve, reject) {
    return this.execute().then(resolve, reject);
  }
}

/**
 * Database query interface (Supabase-like API)
 */
const db = {
  from(tableName) {
    return new QueryBuilder(tableName);
  },

  insert(tableName, data) {
    const builder = new InsertBuilder(tableName);
    return builder.values(data);
  },

  update(tableName, data) {
    const builder = new UpdateBuilder(tableName);
    return builder.set(data);
  },

  // Direct SQL access
  sql,

  // Raw query execution
  async query(queryString, values = []) {
    try {
      const result = await sql.unsafe(queryString, values);
      return { data: result, error: null };
    } catch (error) {
      return { data: null, error: { message: error.message } };
    }
  }
};

export default db;
