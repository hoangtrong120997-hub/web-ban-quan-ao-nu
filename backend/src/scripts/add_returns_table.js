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

  await conn.query(`
    CREATE TABLE IF NOT EXISTS HOANHANG (
      MaYC VARCHAR(30) PRIMARY KEY,
      MaDH VARCHAR(30) NOT NULL,
      HoTen VARCHAR(120) NOT NULL,
      SoDienThoai VARCHAR(20) NOT NULL,
      LoaiYeuCau ENUM('HoanTien', 'DoiSize', 'DoiSanPham') DEFAULT 'HoanTien',
      LyDo VARCHAR(255) NOT NULL,
      MoTaChiTiet TEXT,
      NganHangHoan VARCHAR(100),
      SoTaiKhoanHoan VARCHAR(50),
      ChuTaiKhoanHoan VARCHAR(120),
      SoTienHoan DECIMAL(12,0) DEFAULT 0,
      TrangThai ENUM('ChoDuyet', 'DaDuyet', 'DaHoanThanh', 'TuChoi') DEFAULT 'ChoDuyet',
      PhanHoiAdmin VARCHAR(255),
      NgayTao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_hh_dh FOREIGN KEY (MaDH) REFERENCES DONHANG(MaDH) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  console.log('1. Da tao bang HOANHANG tren MySQL Aiven thanh cong!');
  await conn.end();
})().catch((err) => {
  console.error('LOI TAO BANG HOANHANG:', err.message);
  process.exit(1);
});