const bcrypt = require('bcryptjs');
const { getPool } = require('../config/db');

const seedSuperAdmin = async () => {
  try {
    const email = process.env.SUPER_ADMIN_EMAIL;
    const password = process.env.SUPER_ADMIN_PASSWORD;

    if (!email || !password) {
      console.log('[Seed] SUPER_ADMIN_EMAIL or SUPER_ADMIN_PASSWORD not set in .env, skipping seed');
      return;
    }

    const pool = getPool();
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
    if (existing.length) {
      console.log(`[Seed] Super admin already exists: ${email}`);
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    await pool.query(
      "INSERT INTO users (name, email, password, phone, role, isActive) VALUES (?, ?, ?, ?, ?, ?)",
      ['Super Admin', email, hashedPassword, '+919999999999', 'super_admin', true]
    );

    console.log(`[Seed] Super admin created: ${email}`);
  } catch (error) {
    console.error('[Seed] Error creating super admin:', error.message);
  }
};

module.exports = seedSuperAdmin;
