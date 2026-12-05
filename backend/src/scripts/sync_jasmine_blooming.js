const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const galleryUrls = [
  'https://pos.nvncdn.com/790194-223281/ps/Dam-Party-vai-lech-chan-bo.jpg?v=1780556522',
  'https://pos.nvncdn.com/790194-223281/ps/Dam-Party-chan-bom-ta-vat.png?v=1791347916',
  'https://pos.nvncdn.com/790194-223281/ps/Dam-Party-but-chi-cape-do-1.jpg?v=1780643448',
  'https://pos.nvncdn.com/790194-223281/ps/Chan-vay-A-nhun-tang-1.jpg?v=1780643705',
  'https://pos.nvncdn.com/790194-223281/ps/Ao-kieu-co-ngang-hong-xep-ly.jpg?v=1780557042',
];

// 5 sản phẩm tương ứng chính xác 1-1 với 5 ảnh BST "JASMINE BLOOMING"
const jbProducts = [
  {
    maSP: 'JB01',
    tenSP: 'Đầm Party vai lệch chân bó',
    maDM: 'DM_DAM',
    giaGoc: 1290000,
    giam: 10,
    daBan: 328,
    chatLieu: 'Tuytsi lụa cao cấp co giãn nhẹ',
    moTa: 'Thiết kế vai lệch quyến rũ kết hợp phom chân bó tôn đường cong tinh tế, mang nét rạng rỡ cho BST "Jasmine Blooming".',
    anhChinh: galleryUrls[0],
    anhPhu: galleryUrls[1],
    colors: [['Kem Ngà', '#F5EFE2'], ['Đen Tuyền', '#181818']],
  },
  {
    maSP: 'JB02',
    tenSP: 'Đầm Party chân bom tà vạt',
    maDM: 'DM_DAM',
    giaGoc: 1350000,
    giam: 12,
    daBan: 304,
    chatLieu: 'Tơ lụa đứng phom 2 lớp',
    moTa: 'Phom chân bom bồng nhẹ kết hợp tà vạt cách điệu tạo điểm nhấn chuyển động uyển chuyển cho những buổi tiệc tối.',
    anhChinh: galleryUrls[1],
    anhPhu: galleryUrls[2],
    colors: [['Trắng Kem', '#F7F4EC'], ['Đỏ Rượu', '#821B26']],
  },
  {
    maSP: 'JB03',
    tenSP: 'Đầm Party bút chì cape đỏ',
    maDM: 'DM_DAM',
    giaGoc: 1450000,
    giam: 15,
    daBan: 346,
    chatLieu: 'Tuytsi cao cấp phối tơ choàng',
    moTa: 'Phom bút chì tôn dáng gọn gàng phối áo choàng cape đỏ nổi bật, giúp nàng trở thành tâm điểm đầy sang trọng trong mọi sự kiện.',
    anhChinh: galleryUrls[2],
    anhPhu: galleryUrls[0],
    colors: [['Đỏ Rực', '#B91C1C'], ['Kem Champagne', '#EFE4CE']],
  },
  {
    maSP: 'JB04',
    tenSP: 'Chân váy A nhún tầng',
    maDM: 'DM_CHANVAY',
    giaGoc: 725000,
    giam: 10,
    daBan: 291,
    chatLieu: 'Voan tơ 2 lớp mềm mại',
    moTa: 'Thiết kế chữ A nhún tầng bay bổng nhẹ nhàng, dễ dàng phối cùng áo kiểu cổ ngang hoặc áo sơ mi lụa thanh lịch.',
    anhChinh: galleryUrls[3],
    anhPhu: galleryUrls[4],
    colors: [['Trắng Sữa', '#F8F5EE'], ['Hồng Phấn', '#F2D6DC']],
  },
  {
    maSP: 'JB05',
    tenSP: 'Áo kiểu cổ ngang hồng xếp ly',
    maDM: 'DM_AO',
    giaGoc: 645000,
    giam: 10,
    daBan: 319,
    chatLieu: 'Tơ lụa mềm rủ cao cấp',
    moTa: 'Cổ ngang thanh thoát tôn bờ vai dịu dàng kết hợp chi tiết xếp ly tinh xảo, sắc hồng ngọt ngào mang đậm tinh thần "Jasmine Blooming".',
    anhChinh: galleryUrls[4],
    anhPhu: galleryUrls[3],
    colors: [['Hồng Nhạt', '#F0D3D8'], ['Kem Be', '#EAE0D2']],
  },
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

  // 1. Cập nhật 5 ảnh Lookbook mới cho BST_09 (JASMINE BLOOMING)
  await conn.query(
    'UPDATE BOSUUTAP SET AnhGallery = ? WHERE MaBST = ?',
    [JSON.stringify(galleryUrls), 'BST_09']
  );

  // 2. Chuyển các sản phẩm cũ không thuộc bộ ảnh BST_09 sang BST_07 để BST_09 đồng bộ 100%
  const jbCodes = jbProducts.map((p) => p.maSP);
  await conn.query(
    `UPDATE SANPHAM SET MaBST = 'BST_07' WHERE MaBST = 'BST_09' AND MaSP NOT IN (?)`,
    [jbCodes]
  );

  // 3. Thêm / cập nhật 5 sản phẩm đồng bộ ảnh & biến thể màu/size
  for (const p of jbProducts) {
    const giaBan = Math.round((p.giaGoc * (100 - p.giam)) / 100 / 1000) * 1000;
    await conn.query(
      `INSERT INTO SANPHAM
       (MaSP, TenSP, MaDM, MaBST, GiaGoc, PhanTramGiam, GiaBan, DaBan, LaBanChay, LaHangMoi, ChatLieu, MoTa, AnhChinh, AnhPhu)
       VALUES (?, ?, ?, 'BST_09', ?, ?, ?, ?, 1, 1, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         TenSP = VALUES(TenSP),
         MaDM = VALUES(MaDM),
         MaBST = 'BST_09',
         GiaGoc = VALUES(GiaGoc),
         PhanTramGiam = VALUES(PhanTramGiam),
         GiaBan = VALUES(GiaBan),
         DaBan = VALUES(DaBan),
         LaBanChay = 1,
         LaHangMoi = 1,
         ChatLieu = VALUES(ChatLieu),
         MoTa = VALUES(MoTa),
         AnhChinh = VALUES(AnhChinh),
         AnhPhu = VALUES(AnhPhu)`,
      [p.maSP, p.tenSP, p.maDM, p.giaGoc, p.giam, giaBan, p.daBan, p.chatLieu, p.moTa, p.anhChinh, p.anhPhu]
    );

    await conn.query('DELETE FROM BIENTHE WHERE MaSP = ?', [p.maSP]);
    const variantRows = [];
    for (const [mau, hex] of p.colors) {
      for (const sz of ['S', 'M', 'L']) {
        variantRows.push([p.maSP, mau, hex, sz, 20]);
      }
    }
    await conn.query(
      'INSERT INTO BIENTHE (MaSP, MauSac, MaMauHex, KichThuoc, SoLuongTon) VALUES ?',
      [variantRows]
    );
  }

  const [[{ cnt }]] = await conn.query("SELECT COUNT(*) AS cnt FROM SANPHAM WHERE MaBST = 'BST_09'");
  console.log(`HOAN TAT! Da cap nhat ${galleryUrls.length} anh Lookbook va ${cnt} san pham dong bo cho BST 'JASMINE BLOOMING'.`);
  await conn.end();
})().catch((err) => {
  console.error('LOI CAP NHAT BST_09:', err.message);
  process.exit(1);
});