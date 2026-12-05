const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const bannerUrl = 'https://pos.nvncdn.com/790194-223281/bn/20260731_UCvi7Gif.jpg?v=1785486075';

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'jm_fashion',
    ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {}),
  });

  await conn.query(
    'UPDATE BOSUUTAP SET AnhBanner = ? WHERE MaBST = ?',
    [bannerUrl, 'BST_07']
  );

  console.log('HOAN TAT! Da cap nhat AnhBanner chuan anh 2 cho BST_07 (GIAC MO DIU DANG).');
  await conn.end();
})().catch((err) => {
  console.error('LOI CAP NHAT BANNER BST_07:', err.message);
  process.exit(1);
});