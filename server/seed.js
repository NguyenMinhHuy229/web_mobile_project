const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function main() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    port: 3306,
    user: 'root',
    password: '12345',
    multipleStatements: true,
    charset: 'utf8mb4',
    allowPublicKeyRetrieval: true,
  });

  const sql = fs.readFileSync(path.join(__dirname, 'database.sql'), 'utf8');
  await conn.query(sql);
  await conn.end();
  console.log('SEED_OK: Da tao database va nap du lieu mau thanh cong!');
}

main().catch(function (err) {
  console.error('SEED_ERR:', err.message);
  process.exit(1);
});
