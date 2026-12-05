const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const galleryUrls = [
  'https://pos.nvncdn.com/790194-223281/ps/Ao-kieu-tre-vai-vat-lech.jpg?v=1783006531',
  'https://pos.nvncdn.com/790194-223281/ps/Ao-kieu-2-lop-phoi-ren.jpg?v=1783004735',
  'https://pos.nvncdn.com/790194-223281/ps/Chan-vay-ngan-ta-bung-2.jpg?v=1783591433',
  'https://pos.nvncdn.com/790194-223281/ps/Ao-kieu-co-leo-that-dai-eo.jpg?v=1783007638',
  'https://pos.nvncdn.com/790194-223281/ps/Chan-vay-ngan-2-tui-op.jpg?v=1783006110',
];

// 5 sản phẩm tương ứng chính xác 1-1 với 5 ảnh BST "CHUYỆN NHẸ TÊNH"
const cntProducts = [
  {
    maSP: 'CNT01',
    tenSP: 'Áo kiểu trễ vai vạt lệch',
    maDM: 'DM_AO',
    giaGoc: 645000,
    giam: 10,
    daBan: 318,
    chatLieu: 'Tơ lụa mềm rủ nhẹ nhàng',
    moTa: 'Thiết kế trễ vai tinh tế kết hợp đường vạt lệch bay bổng, mang đến nét phóng khoáng và dịu dàng cho BST "Chuyện Nhẹ Tênh".',
    anhChinh: galleryUrls[0],
    anhPhu: galleryUrls[2],
    colors: [['Kem Be', '#EAE0D2'], ['Trắng Sữa', '#F7F4EC']],
  },
  {
    maSP: 'CNT02',
    tenSP: 'Áo kiểu 2 lớp phối ren',
    maDM: 'DM_AO',
    giaGoc: 695000,
    giam: 12,
    daBan: 294,
    chatLieu: 'Voan lụa 2 lớp phối ren mảnh',
    moTa: 'Lớp lót mềm mại kết hợp phần ren tinh xảo giúp tôn lên vẻ nữ tính thanh thoát, dễ phối cùng chân váy ngắn hoặc quần suông.',
    anhChinh: galleryUrls[1],
    anhPhu: galleryUrls[3],
    colors: [['Trắng Ngà', '#F6F3EC'], ['Kem Vani', '#F2EBD9']],
  },
  {
    maSP: 'CNT03',
    tenSP: 'Chân váy ngắn tà bùng',
    maDM: 'DM_VAYNGAN',
    giaGoc: 675000,
    giam: 10,
    daBan: 326,
    chatLieu: 'Tuytsi mềm đứng phom',
    moTa: 'Chi tiết tà bùng tạo độ xòe uyển chuyển và trẻ trung, hack dáng hiệu quả khi diện cùng áo kiểu trễ vai hoặc áo 2 lớp phối ren.',
    anhChinh: galleryUrls[2],
    anhPhu: galleryUrls[4],
    colors: [['Đen Than', '#1B1B1B'], ['Kem Be', '#E8DFD2']],
  },
  {
    maSP: 'CNT04',
    tenSP: 'Áo kiểu cổ leo thắt đai eo',
    maDM: 'DM_AO',
    giaGoc: 685000,
    giam: 10,
    daBan: 289,
    chatLieu: 'Lụa tuyết mềm thoáng nhẹ',
    moTa: 'Cổ leo thanh lịch phối dây đai thắt eo tôn vóc dáng thon gọn, tạo điểm nhấn hiện đại và nhẹ nhàng cho ngày mới.',
    anhChinh: galleryUrls[3],
    anhPhu: galleryUrls[1],
    colors: [['Kem Sữa', '#F4EFE6'], ['Nâu Nhạt', '#B5967B']],
  },
  {
    maSP: 'CNT05',
    tenSP: 'Chân váy ngắn 2 túi ốp',
    maDM: 'DM_VAYNGAN',
    giaGoc: 655000,
    giam: 15,
    daBan: 334,
    chatLieu: 'Tuytsi cao cấp có quần bảo hộ',
    moTa: 'Thiết kế 2 túi ốp đối xứng gọn gàng trên phom chữ A ngắn trẻ trung, dễ dàng phối đồ cho dạo phố, du lịch hay đi làm.',
    anhChinh: galleryUrls[4],
    anhPhu: galleryUrls[2],
    colors: [['Đen Tuyền', '#181818'], ['Beige Nhạt', '#E6DBC9']],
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

  // 1. Cập nhật 5 ảnh Lookbook mới cho BST_10 (CHUYỆN NHẸ TÊNH)
  await conn.query(
    'UPDATE BOSUUTAP SET AnhGallery = ? WHERE MaBST = ?',
    [JSON.stringify(galleryUrls), 'BST_10']
  );

  // 2. Chuyển các sản phẩm cũ không thuộc bộ ảnh BST_10 sang BST_09 để BST_10 đồng bộ 100%
  const cntCodes = cntProducts.map((p) => p.maSP);
  await conn.query(
    `UPDATE SANPHAM SET MaBST = 'BST_09' WHERE MaBST = 'BST_10' AND MaSP NOT IN (?)`,
    [cntCodes]
  );

  // 3. Thêm / cập nhật 5 sản phẩm đồng bộ ảnh & biến thể màu/size
  for (const p of cntProducts) {
    const giaBan = Math.round((p.giaGoc * (100 - p.giam)) / 100 / 1000) * 1000;
    await conn.query(
      `INSERT INTO SANPHAM
       (MaSP, TenSP, MaDM, MaBST, GiaGoc, PhanTramGiam, GiaBan, DaBan, LaBanChay, LaHangMoi, ChatLieu, MoTa, AnhChinh, AnhPhu)
       VALUES (?, ?, ?, 'BST_10', ?, ?, ?, ?, 1, 1, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         TenSP = VALUES(TenSP),
         MaDM = VALUES(MaDM),
         MaBST = 'BST_10',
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

  const [[{ cnt }]] = await conn.query("SELECT COUNT(*) AS cnt FROM SANPHAM WHERE MaBST = 'BST_10'");
  console.log(`HOAN TAT! Da cap nhat ${galleryUrls.length} anh Lookbook va ${cnt} san pham dong bo cho BST 'CHUYEN NHE TENH'.`);
  await conn.end();
})().catch((err) => {
  console.error('LOI CAP NHAT BST_10:', err.message);
  process.exit(1);
});