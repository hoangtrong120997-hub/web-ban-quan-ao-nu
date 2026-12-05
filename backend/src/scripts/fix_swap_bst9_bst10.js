const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'jm_fashion',
    ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {}),
  });

  // Đổi lại đúng 2 vị trí banner:
  // - BST_10 (CHUYỆN NHẸ TÊNH) -> ảnh "Chuyện Nhẹ Tênh" (OWBfnqcc)
  // - BST_09 (JASMINE BLOOMING) -> ảnh "Khoảnh Khắc Thảnh Thơi" (ByalOZ9u)
  await conn.query(
    'UPDATE BOSUUTAP SET AnhBanner = ?, LaHero = 1 WHERE MaBST = ?',
    ['https://pos.nvncdn.com/790194-223281/bn/20260420_ByalOZ9u.jpg?v=1776670403', 'BST_09']
  );
  await conn.query(
    'UPDATE BOSUUTAP SET AnhBanner = ?, LaHero = 1 WHERE MaBST = ?',
    ['https://pos.nvncdn.com/790194-223281/bn/20260420_OWBfnqcc.jpg?v=1776670233', 'BST_10']
  );
  // Đảm bảo BST_07 (GIẤC MƠ DỊU DÀNG) cũng bật LaHero = 1 và giữ đúng ảnh banner
  await conn.query(
    'UPDATE BOSUUTAP SET AnhBanner = ?, LaHero = 1 WHERE MaBST = ?',
    ['https://pos.nvncdn.com/790194-223281/bn/20260731_UCvi7Gif.jpg?v=1785486075', 'BST_07']
  );

  const [rows] = await conn.query(
    "SELECT MaBST, TenBST, AnhBanner FROM BOSUUTAP WHERE MaBST IN ('BST_07','BST_09','BST_10') ORDER BY ThuTu ASC"
  );
  console.log('DA DOI LAI VI TRI BANNER THANH CONG:');
  for (const r of rows) {
    console.log(` - ${r.MaBST} (${r.TenBST}): ${r.AnhBanner}`);
  }
  await conn.end();
})().catch((err) => {
  console.error('LOI DOI VI TRI BANNER:', err.message);
  process.exit(1);
});