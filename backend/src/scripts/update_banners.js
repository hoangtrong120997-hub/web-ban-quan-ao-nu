const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const banners = [
  ['BST_01', 'BỘ SƯU TẬP 01', 'Thiết kế mới nhất từ GIANG’S CLOSET', 'https://pos.nvncdn.com/790194-223281/bn/20261002_pcrT7q5A.jpg?v=1790907951', 1, 1],
  ['BST_02', 'BỘ SƯU TẬP 02', 'Thanh lịch và cuốn hút trong từng đường cắt', 'https://pos.nvncdn.com/790194-223281/bn/20261125_xDNBGszw.jpg?v=1795591796', 1, 2],
  ['BST_03', 'BỘ SƯU TẬP 03', 'Phong cách công sở & dự tiệc cao cấp', 'https://pos.nvncdn.com/790194-223281/bn/20261110_ZXcwfV8l.jpg?v=1794297711', 1, 3],
  ['BST_04', 'BỘ SƯU TẬP 04', 'Gam màu thu đông tinh tế và ấm áp', 'https://pos.nvncdn.com/790194-223281/bn/20260925_xFSI2Nnc.jpg?v=1790318209', 1, 4],
  ['BST_05', 'BỘ SƯU TẬP 05', 'Bản lĩnh dịu dàng cho quý cô hiện đại', 'https://pos.nvncdn.com/790194-223281/bn/20260905_1ueEhUrA.jpg?v=1788615046', 1, 5],
  ['BST_06', 'BỘ SƯU TẬP 06', 'Gói ghém yêu thương trong từng thiết kế', 'https://pos.nvncdn.com/790194-223281/bn/20260731_UCvi7Gif.jpg?v=1785486075', 1, 6],
  ['BST_07', 'BỘ SƯU TẬP 07', 'Nhẹ tênh và thanh thoát mỗi ngày', 'https://pos.nvncdn.com/790194-223281/bn/20260618_47fWpvsE.jpg?v=1781778706', 1, 7],
  ['BST_08', 'BỘ SƯU TẬP 08', 'Cảm hứng nắng sớm và sắc hoa dịu ngọt', 'https://pos.nvncdn.com/790194-223281/bn/20260420_OWBfnqcc.jpg?v=1776670233', 1, 8],
  ['BST_09', 'BỘ SƯU TẬP 09', 'Tôn dáng hoàn hảo cho mọi khoảnh khắc', 'https://pos.nvncdn.com/790194-223281/bn/20260420_ByalOZ9u.jpg?v=1776670403', 1, 9],
  ['BST_10', 'BỘ SƯU TẬP 10', 'Ưu đãi độc quyền tại GIANG’S CLOSET', 'https://pos.nvncdn.com/790194-223281/bn/20261023_Sk5mlbi2.jpg?v=1792719556', 1, 10],
];

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'jm_fashion',
    ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {}),
  });

  for (const row of banners) {
    await conn.query(
      `INSERT INTO BOSUUTAP (MaBST, TenBST, MoTaNgan, AnhBanner, LaHero, ThuTu)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         TenBST = VALUES(TenBST),
         MoTaNgan = VALUES(MoTaNgan),
         AnhBanner = VALUES(AnhBanner),
         LaHero = VALUES(LaHero),
         ThuTu = VALUES(ThuTu)`,
      row
    );
  }

  const [[{ total }]] = await conn.query('SELECT COUNT(*) AS total FROM BOSUUTAP WHERE LaHero = 1');
  console.log(`HOAN TAT! Da cap nhat ${total} anh banner chay moi len MySQL Aiven.`);
  await conn.end();
})().catch((err) => {
  console.error('LOI CAP NHAT BANNER:', err.message);
  process.exit(1);
});