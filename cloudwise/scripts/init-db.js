const fs = require('fs'); const { Pool } = require('pg');
require('fs').existsSync('.env') && fs.readFileSync('.env','utf8').split('\n').forEach(l => { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2]; });
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined });
pool.query(fs.readFileSync('db/schema.sql', 'utf8')).then(() => { console.log('Schema ready'); return pool.end(); }).catch(e => { console.error(e.message); process.exit(1); });
