const BaseModel = require('./base');

class PlatformSettings extends BaseModel {
  constructor() {
    super('platform_settings');
  }

  async get() {
    const [rows] = await this.pool.query('SELECT * FROM platform_settings LIMIT 1');
    return rows[0] || null;
  }

  async updateOrCreate(data) {
    const existing = await this.get();
    if (existing) {
      return this.update(existing.id, data);
    }
    return this.create(data);
  }
}

module.exports = new PlatformSettings();
