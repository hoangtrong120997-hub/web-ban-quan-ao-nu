const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const rawUrls = [
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261023_JfP698Z8.JPG?v=1792720035',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261023_j6tlqVvJ.JPG?v=1792720027',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261023_WUffv5aT.JPG?v=1792720030',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261023_XMIC7xZb.JPG?v=1792719996',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261023_2vBQnq33.JPG?v=1792719961',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261023_4MpZqeq2.JPG?v=1792719923',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261023_fP7asASR.JPG?v=1792719921',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261023_0QU0lh8F.JPG?v=1792719897',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261023_0QU0lh8F.JPG?v=1792719897',
];

// Loại bỏ link trùng để lưới 4 cột hiển thị tròn 2 hàng x 4 ảnh
const galleryUrls = [...new Set(rawUrls)];

// 8 sản phẩm đồng bộ phủ trọn 8 ảnh Lookbook "CHẠM THU"
const ctProducts = [
  {
    maSP: 'CT01',
    tenSP: 'Set áo khoác dạ Tweed lửng nâu hạt dẻ & chân váy ngắn',
    maDM: 'DM_AOKHOAC',
    giaGoc: 1590000,
    giam: 10,
    daBan: 348,
    chatLieu: 'Dạ Tweed mềm 2 lớp',
    moTa: 'Thiết kế chủ đạo BST "Chạm Thu": áo khoác dáng lửng chiết phom gọn gàng kết hợp chân váy ngắn đồng điệu mang đậm hơi thở thu châu Âu.',
    anhChinh: galleryUrls[0],
    anhPhu: galleryUrls[1],
    colors: [['Nâu Hạt Dẻ', '#6E4734'], ['Kem Sữa', '#F1E9DC']],
  },
  {
    maSP: 'CT02',
    tenSP: 'Váy ngắn chữ A dạ kẻ cổ điển cạp cao tôn dáng',
    maDM: 'DM_VAYNGAN',
    giaGoc: 725000,
    giam: 10,
    daBan: 319,
    chatLieu: 'Dạ kẻ mỏng có lót lụa',
    moTa: 'Phom ngắn trên gối hack chiều cao tối đa, phối cùng boots cao cổ và áo len mỏng tạo nên bản phối chiều thu cực kỳ cuốn hút.',
    anhChinh: galleryUrls[1],
    anhPhu: galleryUrls[0],
    colors: [['Nâu Kẻ', '#7D5A44'], ['Ghi Xám', '#6E7073']],
  },
  {
    maSP: 'CT03',
    tenSP: 'Đầm midi thu đông cổ đức chiết eo thắt đai bản mảnh',
    maDM: 'DM_DAM',
    giaGoc: 1190000,
    giam: 12,
    daBan: 304,
    chatLieu: 'Tuytsi dạ mỏng ít nhăn',
    moTa: 'Đường cắt chiết eo chuẩn mực giúp tôn dáng thanh thoát, phù hợp từ môi trường công sở đến những buổi dạo phố cuối tuần.',
    anhChinh: galleryUrls[2],
    anhPhu: galleryUrls[3],
    colors: [['Camel', '#B8926A'], ['Đen Than', '#1D1D1D']],
  },
  {
    maSP: 'CT04',
    tenSP: 'Áo khoác Blazer dáng ngắn tông Camel hai hàng khuy',
    maDM: 'DM_AOKHOAC',
    giaGoc: 1390000,
    giam: 15,
    daBan: 336,
    chatLieu: 'Tuytsi cao cấp dựng vai chuẩn',
    moTa: 'Cầu vai sắc nét kết hợp hàng khuy cổ điển, dễ dàng khoác ngoài đầm liền hoặc phối cùng chân váy chữ A trong tiết trời se lạnh.',
    anhChinh: galleryUrls[3],
    anhPhu: galleryUrls[2],
    colors: [['Camel Nhạt', '#C6A37E'], ['Nâu Tây', '#7A543E']],
  },
  {
    maSP: 'CT05',
    tenSP: 'Váy ngắn dạ Tweed cổ vuông phối cúc kim loại tiểu thư',
    maDM: 'DM_VAYNGAN',
    giaGoc: 945000,
    giam: 10,
    daBan: 292,
    chatLieu: 'Dạ Tweed dệt mịn',
    moTa: 'Thiết kế cổ vuông khoe xương quai xanh tinh tế, điểm nhấn hàng cúc kim loại sáng bóng mang nét sang trọng cổ điển.',
    anhChinh: galleryUrls[4],
    anhPhu: galleryUrls[5],
    colors: [['Kem Be', '#EAE0D0'], ['Đen Tuyền', '#181818']],
  },
  {
    maSP: 'CT06',
    tenSP: 'Áo sơ mi lụa cổ nơ tay bồng màu kem sữa thanh lịch',
    maDM: 'DM_AO',
    giaGoc: 625000,
    giam: 10,
    daBan: 281,
    chatLieu: 'Lụa Satin mềm rủ',
    moTa: 'Chất lụa mịn mướt hạn chế nhăn, dây nơ cổ tháo rời linh hoạt dễ kết hợp cùng chân váy dạ hoặc quần âu ống suông.',
    anhChinh: galleryUrls[5],
    anhPhu: galleryUrls[4],
    colors: [['Kem Sữa', '#F4EFE6'], ['Nâu Nhạt', '#B08D72']],
  },
  {
    maSP: 'CT07',
    tenSP: 'Váy body len tăm dáng ôm cổ tròn giao mùa',
    maDM: 'DM_VAYBODY',
    giaGoc: 825000,
    giam: 15,
    daBan: 315,
    chatLieu: 'Len tăm mịn co giãn 4 chiều',
    moTa: 'Ôm nhẹ đường cong cơ thể mà vẫn thoải mái khi vận động, giữ ấm dịu nhẹ và cực kỳ ăn ý khi layer cùng áo khoác dạ.',
    anhChinh: galleryUrls[6],
    anhPhu: galleryUrls[7],
    colors: [['Nâu Chocolate', '#5A3A29'], ['Ghi Đá', '#76777A']],
  },
  {
    maSP: 'CT08',
    tenSP: 'Chân váy xếp ly chữ A phối đai da phong cách chiều thu',
    maDM: 'DM_CHANVAY',
    giaGoc: 685000,
    giam: 10,
    daBan: 274,
    chatLieu: 'Tuytsi đứng phom kèm quần lót',
    moTa: 'Nếp ly sắc nét kết hợp đai da bản nhỏ tạo điểm nhấn vòng eo gọn gàng, ứng dụng linh hoạt trong nhiều bản phối mùa thu.',
    anhChinh: galleryUrls[7],
    anhPhu: galleryUrls[6],
    colors: [['Ghi Xám', '#6C6E72'], ['Nâu Hạt Dẻ', '#6B4431']],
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

  // 1. Cập nhật 8 ảnh Lookbook mới cho BST_03
  await conn.query(
    'UPDATE BOSUUTAP SET AnhGallery = ? WHERE MaBST = ?',
    [JSON.stringify(galleryUrls), 'BST_03']
  );

  // 2. Chuyển các sản phẩm cũ không thuộc bộ ảnh BST_03 sang BST_07 để BST_03 đồng bộ 100%
  const ctCodes = ctProducts.map((p) => p.maSP);
  await conn.query(
    `UPDATE SANPHAM SET MaBST = 'BST_07' WHERE MaBST = 'BST_03' AND MaSP NOT IN (?)`,
    [ctCodes]
  );

  // 3. Thêm / cập nhật 8 sản phẩm đồng bộ ảnh & biến thể màu/size
  for (const p of ctProducts) {
    const giaBan = Math.round((p.giaGoc * (100 - p.giam)) / 100 / 1000) * 1000;
    await conn.query(
      `INSERT INTO SANPHAM
       (MaSP, TenSP, MaDM, MaBST, GiaGoc, PhanTramGiam, GiaBan, DaBan, LaBanChay, LaHangMoi, ChatLieu, MoTa, AnhChinh, AnhPhu)
       VALUES (?, ?, ?, 'BST_03', ?, ?, ?, ?, 1, 1, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         TenSP = VALUES(TenSP),
         MaDM = VALUES(MaDM),
         MaBST = 'BST_03',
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

  const [[{ cnt }]] = await conn.query("SELECT COUNT(*) AS cnt FROM SANPHAM WHERE MaBST = 'BST_03'");
  console.log(`HOAN TAT! Da cap nhat ${galleryUrls.length} anh Lookbook va ${cnt} san pham dong bo cho BST 'CHAM THU'.`);
  await conn.end();
})().catch((err) => {
  console.error('LOI CAP NHAT BST_03:', err.message);
  process.exit(1);
});