// Chay file database.sql de tao bang va nap san du lieu mau vao MySQL
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

require('dotenv').config({ path: path.join(__dirname, '.env') });

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
    charset: 'utf8mb4',
    allowPublicKeyRetrieval: true,
  });

  const sql = fs.readFileSync(path.join(__dirname, 'database.sql'), 'utf8');
  await conn.query(sql);
  await conn.end();
  console.log('SEED_OK: Da tao database va nap du lieu mau thanh cong!');
}

main().catch((err) => {
  console.error('SEED_ERR:', err.message);
  process.exit(1);
});
