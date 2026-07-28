const { getPool } = require('../config/db');

class BaseModel {
  constructor(tableName) {
    this.tableName = tableName;
  }

  get pool() {
    return getPool();
  }

  async find(query = '', params = [], options = {}) {
    if (typeof query === 'object' && query !== null && !Array.isArray(query)) {
      const opts = typeof params === 'object' && !Array.isArray(params) ? params : options;
      const { limit, offset, orderBy, select } = opts;
      let sql = `SELECT ${select || '*'} FROM \`${this.tableName}\``;
      const p = [];
      if (Object.keys(query).length > 0) {
        const { where, values } = this._buildWhere(query);
        if (where) { sql += ` WHERE ${where}`; p.push(...values); }
      }
      if (orderBy) sql += ` ORDER BY ${orderBy}`;
      if (limit) sql += ` LIMIT ${parseInt(limit)}`;
      if (offset) sql += ` OFFSET ${parseInt(offset)}`;
      const [rows] = await this.pool.query(sql, p);
      return rows;
    }
    const { limit, offset, orderBy, select } = options;
    let sql = `SELECT ${select || '*'} FROM \`${this.tableName}\``;
    if (query) sql += ` WHERE ${query}`;
    if (orderBy) sql += ` ORDER BY ${orderBy}`;
    if (limit) sql += ` LIMIT ${parseInt(limit)}`;
    if (offset) sql += ` OFFSET ${parseInt(offset)}`;
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  async findById(id) {
    const [rows] = await this.pool.query(`SELECT * FROM \`${this.tableName}\` WHERE id = ?`, [id]);
    return rows[0] || null;
  }

  async findOne(query, params = []) {
    if (typeof query === 'object' && query !== null && !Array.isArray(query)) {
      const results = await this.find(query, {}, { limit: 1 });
      return results[0] || null;
    }
    const [rows] = await this.pool.query(`SELECT * FROM \`${this.tableName}\` WHERE ${query} LIMIT 1`, params);
    return rows[0] || null;
  }

  async create(data) {
    const keys = Object.keys(data);
    const placeholders = keys.map(() => '?').join(', ');
    const values = keys.map(k => {
      const val = data[k];
      if (val instanceof Date || Buffer.isBuffer(val)) return val;
      return (typeof val === 'object' && val !== null) ? JSON.stringify(val) : val;
    });
    const sql = `INSERT INTO \`${this.tableName}\` (${keys.map(k => `\`${k}\``).join(', ')}) VALUES (${placeholders})`;
    const [result] = await this.pool.query(sql, values);
    return { id: result.insertId, ...data };
  }

  async createMany(dataArray) {
    if (!dataArray.length) return [];
    const results = [];
    for (const data of dataArray) {
      const created = await this.create(data);
      results.push(created);
    }
    return results;
  }

  async update(id, data) {
    const keys = Object.keys(data);
    const setClause = keys.map(k => `\`${k}\` = ?`).join(', ');
    const values = keys.map(k => {
      const val = data[k];
      if (val instanceof Date || Buffer.isBuffer(val)) return val;
      return (typeof val === 'object' && val !== null) ? JSON.stringify(val) : val;
    });
    values.push(id);
    await this.pool.query(`UPDATE \`${this.tableName}\` SET ${setClause} WHERE id = ?`, values);
    return this.findById(id);
  }

  async updateWhere(query, data, params = []) {
    const keys = Object.keys(data);
    const setClause = keys.map(k => `\`${k}\` = ?`).join(', ');
    const values = keys.map(k => {
      const val = data[k];
      if (val instanceof Date || Buffer.isBuffer(val)) return val;
      return (typeof val === 'object' && val !== null) ? JSON.stringify(val) : val;
    });
    if (typeof query === 'object' && query !== null) {
      const { where, values: whereValues } = this._buildWhere(query);
      const [result] = await this.pool.query(
        `UPDATE \`${this.tableName}\` SET ${setClause} WHERE ${where}`,
        [...values, ...whereValues]
      );
      return result;
    }
    const [result] = await this.pool.query(
      `UPDATE \`${this.tableName}\` SET ${setClause} WHERE ${query}`,
      [...values, ...params]
    );
    return result;
  }

  async delete(id) {
    await this.pool.query(`DELETE FROM \`${this.tableName}\` WHERE id = ?`, [id]);
  }

  async deleteWhere(query, params = []) {
    await this.pool.query(`DELETE FROM \`${this.tableName}\` WHERE ${query}`, params);
  }

  async count(query = '', params = []) {
    if (typeof query === 'object' && query !== null && !Array.isArray(query)) {
      let sql = `SELECT COUNT(*) as count FROM \`${this.tableName}\``;
      const p = [];
      if (Object.keys(query).length > 0) {
        const { where, values } = this._buildWhere(query);
        if (where) { sql += ` WHERE ${where}`; p.push(...values); }
      }
      const [rows] = await this.pool.query(sql, p);
      return rows[0].count;
    }
    let sql = `SELECT COUNT(*) as count FROM \`${this.tableName}\``;
    if (query) sql += ` WHERE ${query}`;
    const [rows] = await this.pool.query(sql, params);
    return rows[0].count;
  }

  async countDocuments(query = {}, params = []) {
    return this.count(query, params);
  }

  async updateMany(query, data) {
    if (typeof query === 'object' && query !== null && !Array.isArray(query)) {
      if (Object.keys(query).length === 0) {
        const keys = Object.keys(data);
        const setClause = keys.map(k => `\`${k}\` = ?`).join(', ');
        const values = keys.map(k => {
          const val = data[k];
          if (val instanceof Date || Buffer.isBuffer(val)) return val;
          return (typeof val === 'object' && val !== null) ? JSON.stringify(val) : val;
        });
        const [result] = await this.pool.query(`UPDATE \`${this.tableName}\` SET ${setClause}`, values);
        return result;
      }
      const { where, values: whereValues } = this._buildWhere(query);
      if (!where) {
        const keys = Object.keys(data);
        const setClause = keys.map(k => `\`${k}\` = ?`).join(', ');
        const values = keys.map(k => {
          const val = data[k];
          if (val instanceof Date || Buffer.isBuffer(val)) return val;
          return (typeof val === 'object' && val !== null) ? JSON.stringify(val) : val;
        });
        const [result] = await this.pool.query(`UPDATE \`${this.tableName}\` SET ${setClause}`, values);
        return result;
      }
      const keys = Object.keys(data);
      const setClause = keys.map(k => `\`${k}\` = ?`).join(', ');
      const values = keys.map(k => {
        const val = data[k];
        if (val instanceof Date || Buffer.isBuffer(val)) return val;
        return (typeof val === 'object' && val !== null) ? JSON.stringify(val) : val;
      });
      const [result] = await this.pool.query(
        `UPDATE \`${this.tableName}\` SET ${setClause} WHERE ${where}`,
        [...values, ...whereValues]
      );
      return result;
    }
    return this.updateWhere(query, data, []);
  }

  async deleteMany(query = {}) {
    if (typeof query === 'object' && query !== null && !Array.isArray(query)) {
      if (Object.keys(query).length === 0) {
        const [result] = await this.pool.query(`DELETE FROM \`${this.tableName}\``);
        return result;
      }
      const { where, values } = this._buildWhere(query);
      if (!where) {
        const [result] = await this.pool.query(`DELETE FROM \`${this.tableName}\``);
        return result;
      }
      const [result] = await this.pool.query(`DELETE FROM \`${this.tableName}\` WHERE ${where}`, values);
      return result;
    }
    return this.deleteWhere(query, []);
  }

  async deleteOne(query) {
    if (typeof query === 'object' && query !== null && !Array.isArray(query)) {
      const row = await this.findOne(query);
      if (row) await this.delete(row.id);
      return row;
    }
    return this.findOne(query);
  }

  async aggregate(pipeline) {
    if (pipeline.$group) {
      let sql = `SELECT ${this._buildGroupSelect(pipeline.$group)} FROM \`${this.tableName}\``;
      const params = [];
      if (pipeline.$match) {
        const { where, values } = this._buildWhere(pipeline.$match);
        if (where) {
          sql += ` WHERE ${where}`;
          params.push(...values);
        }
      }
      if (pipeline.$group._id) {
        sql += ` GROUP BY ${this._buildGroupBy(pipeline.$group._id)}`;
      }
      if (pipeline.$sort) {
        sql += ` ORDER BY ${Object.entries(pipeline.$sort).map(([k, v]) => `\`${k}\` ${v === -1 ? 'DESC' : 'ASC'}`).join(', ')}`;
      }
      if (pipeline.$limit) sql += ` LIMIT ${pipeline.$limit}`;
      if (pipeline.$skip) sql += ` OFFSET ${pipeline.$skip}`;
      const [rows] = await this.pool.query(sql, params);
      return rows;
    }
    let sql = `SELECT * FROM \`${this.tableName}\``;
    const params = [];
    if (pipeline.$match) {
      const { where, values } = this._buildWhere(pipeline.$match);
      if (where) {
        sql += ` WHERE ${where}`;
        params.push(...values);
      }
    }
    if (pipeline.$sort) {
      sql += ` ORDER BY ${Object.entries(pipeline.$sort).map(([k, v]) => `\`${k}\` ${v === -1 ? 'DESC' : 'ASC'}`).join(', ')}`;
    }
    if (pipeline.$limit) sql += ` LIMIT ${pipeline.$limit}`;
    if (pipeline.$skip) sql += ` OFFSET ${pipeline.$skip}`;
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }

  _buildWhere(match, prefix = '') {
    const conditions = [];
    const values = [];
    for (const [key, value] of Object.entries(match)) {
      if (key === '$or') {
        const orConditions = value.map(cond => {
          const sub = this._buildWhere(cond, prefix);
          return `(${sub.where})`;
        });
        conditions.push(`(${orConditions.join(' OR ')})`);
      } else if (key === '$and') {
        const andConditions = value.map(cond => {
          const sub = this._buildWhere(cond, prefix);
          return `(${sub.where})`;
        });
        conditions.push(`(${andConditions.join(' AND ')})`);
      } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        for (const [op, val] of Object.entries(value)) {
          switch (op) {
            case '$gte': conditions.push(`\`${key}\` >= ?`); values.push(val); break;
            case '$gt': conditions.push(`\`${key}\` > ?`); values.push(val); break;
            case '$lte': conditions.push(`\`${key}\` <= ?`); values.push(val); break;
            case '$lt': conditions.push(`\`${key}\` < ?`); values.push(val); break;
            case '$ne': conditions.push(`\`${key}\` != ?`); values.push(val); break;
            case '$in': conditions.push(`\`${key}\` IN (${val.map(() => '?').join(',')})`); values.push(...val); break;
            case '$nin': conditions.push(`\`${key}\` NOT IN (${val.map(() => '?').join(',')})`); values.push(...val); break;
            case '$regex': conditions.push(`\`${key}\` LIKE ?`); values.push(`%${val}%`); break;
            case '$exists': if (!val) conditions.push(`\`${key}\` IS NULL`); else conditions.push(`\`${key}\` IS NOT NULL`); break;
          }
        }
      } else if (Array.isArray(value)) {
        conditions.push(`JSON_CONTAINS(\`${key}\`, ?)`);
        values.push(JSON.stringify(value));
      } else {
        conditions.push(`\`${key}\` = ?`);
        values.push(value);
      }
    }
    return { where: conditions.join(' AND '), values };
  }

  _buildGroupSelect(group) {
    const parts = [];
    if (group._id !== null && group._id !== undefined) {
      if (typeof group._id === 'string') {
        parts.push(`\`${group._id}\` AS _id`);
      } else if (typeof group._id === 'object') {
        for (const [k, v] of Object.entries(group._id)) {
          if (typeof v === 'string' && v.startsWith('$')) {
            parts.push(`${v.slice(1)} AS \`${k}\``);
          } else {
            parts.push(`'${v}' AS \`${k}\``);
          }
        }
      }
    }
    for (const [key, op] of Object.entries(group)) {
      if (key === '_id') continue;
      if (op.$sum !== undefined) {
        parts.push(`SUM(${typeof op.$sum === 'number' ? op.$sum : `\`${op.$sum.slice(1)}\``}) AS \`${key}\``);
      } else if (op.$avg !== undefined) {
        parts.push(`AVG(\`${op.$avg.slice(1)}\`) AS \`${key}\``);
      } else if (op.$count) {
        parts.push(`COUNT(*) AS \`${key}\``);
      } else if (op.$push) {
        parts.push(`JSON_ARRAYAGG(${typeof op.$push === 'string' && op.$push.startsWith('$') ? op.$push.slice(1) : op.$push}) AS \`${key}\``);
      }
    }
    return parts.join(', ');
  }

  _buildGroupBy(id) {
    if (typeof id === 'string') return `\`${id}\``;
    return Object.values(id).map(v => {
      if (typeof v === 'string' && v.startsWith('$')) return v.slice(1);
      return `'${v}'`;
    }).join(', ');
  }
}

module.exports = BaseModel;
