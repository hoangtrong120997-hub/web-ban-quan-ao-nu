const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const galleryUrls = [
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261125_kK6SLSF8.JPG?v=1795591041',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261125_bEmsG9Ez.JPG?v=1795591039',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261125_b6S8GvyH.JPG?v=1795591038',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261125_pqW5ThBK.JPG?v=1795590953',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261125_UUNMlYru.JPG?v=1795590883',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261125_ZieCsYIm.JPG?v=1795590727',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261125_crwsHONQ.JPG?v=1795590846',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261125_eiNR16kn.JPG?v=1795590657',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261125_flp2vO3u.JPG?v=1795590659',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261125_MCpgSBdm.JPG?v=1795590618',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261125_VRiqLdXO.JPG?v=1795590624',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261125_yo2cf9FZ.JPG?v=1795590538',
];

// 8 sản phẩm tương ứng trực tiếp với 12 ảnh Lookbook "MỘT MÙA THANH LỊCH"
const mtlProducts = [
  {
    maSP: 'ML01',
    tenSP: 'Đầm dạ midi trắng Ivory cổ đức thắt đai da đen',
    maDM: 'DM_DAM',
    giaGoc: 1290000,
    giam: 10,
    daBan: 342,
    chatLieu: 'Tuytsi dạ mỏng giữ ấm',
    moTa: 'Phom chữ A dài qua gối thanh lịch chuẩn quý cô cổ điển, tặng kèm thắt lưng da đen bản mảnh tôn vòng eo gọn gàng.',
    anhChinh: galleryUrls[0],
    anhPhu: galleryUrls[1],
    colors: [['Trắng Ivory', '#F5F2EB'], ['Đen Kinh Điển', '#181818']],
  },
  {
    maSP: 'ML02',
    tenSP: 'Áo choàng Cape dạ lông cừu trắng Ivory thanh lịch',
    maDM: 'DM_AOKHOAC',
    giaGoc: 1690000,
    giam: 10,
    daBan: 318,
    chatLieu: 'Dạ lông cừu Úc 2 lớp',
    moTa: 'Thiết kế áo choàng cape phủ vai mềm rủ sang trọng, kết hợp hoàn hảo cùng đầm midi trắng ivory và mũ beret mùa Thu Đông.',
    anhChinh: galleryUrls[2],
    anhPhu: galleryUrls[3],
    colors: [['Trắng Ivory', '#F5F2EB'], ['Kem Beige', '#E6DBC9']],
  },
  {
    maSP: 'ML03',
    tenSP: 'Áo khoác da nâu Chocolate cổ kem dáng ngắn',
    maDM: 'DM_AOKHOAC',
    giaGoc: 1550000,
    giam: 15,
    daBan: 296,
    chatLieu: 'Da mềm cao cấp lót lụa',
    moTa: 'Gam nâu chocolate thời thượng phối cổ bẻ màu kem nổi bật, phom dáng gọn gàng dễ layer cùng chân váy tầng hoặc quần âu.',
    anhChinh: galleryUrls[4],
    anhPhu: galleryUrls[5],
    colors: [['Nâu Chocolate', '#523426'], ['Đen Tuyền', '#171717']],
  },
  {
    maSP: 'ML04',
    tenSP: 'Set áo khoác da nâu Chocolate phối đầm tầng trắng',
    maDM: 'DM_DAM',
    giaGoc: 1890000,
    giam: 12,
    daBan: 284,
    chatLieu: 'Da mềm phối voan tơ 2 lớp',
    moTa: 'Bản phối giao thoa giữa nét cá tính của áo khoác da nâu chocolate và sự mềm mại của đầm tầng trắng kem bay bổng.',
    anhChinh: galleryUrls[6],
    anhPhu: galleryUrls[7],
    colors: [['Nâu / Kem', '#6A4636'], ['Đen / Trắng', '#222222']],
  },
  {
    maSP: 'MTL05',
    tenSP: 'Áo khoác dạ Tweed hồng phấn cổ và tay viền lông',
    maDM: 'DM_AOKHOAC',
    giaGoc: 1490000,
    giam: 10,
    daBan: 335,
    chatLieu: 'Dạ Tweed mềm phối lông mịn',
    moTa: 'Cổ sen và cổ tay viền lông trắng mịn giữ ấm êm ái, hàng cúc bọc đồng màu tạo diện mạo tiểu thư sang trọng.',
    anhChinh: galleryUrls[8],
    anhPhu: galleryUrls[10],
    colors: [['Hồng Phấn', '#F2D7DC'], ['Trắng Kem', '#F6F3EC']],
  },
  {
    maSP: 'MTL06',
    tenSP: 'Set dạ Tweed hồng phấn viền lông & chân váy ngắn',
    maDM: 'DM_VAYNGAN',
    giaGoc: 1790000,
    giam: 15,
    daBan: 361,
    chatLieu: 'Dạ Tweed 2 lớp cao cấp',
    moTa: 'Trọn bộ áo khoác lửng viền lông kết hợp chân váy ngắn chữ A hack dáng tối đa, tỏa sáng trong những ngày Thu Đông.',
    anhChinh: galleryUrls[9],
    anhPhu: galleryUrls[11],
    colors: [['Hồng Phấn', '#F2D7DC'], ['Kem Beige', '#EAE0D2']],
  },
  {
    maSP: 'MTL07',
    tenSP: 'Set đầm dạ trắng Ivory kèm áo choàng Cape cổ điển',
    maDM: 'DM_DAM',
    giaGoc: 2150000,
    giam: 15,
    daBan: 279,
    chatLieu: 'Dạ lông cừu & Tuytsi cao cấp',
    moTa: 'Combo trọn vẹn tinh thần BST "Một Mùa Thanh Lịch": đầm midi chiết eo phối đai đen đi kèm áo choàng cape đồng màu.',
    anhChinh: galleryUrls[3],
    anhPhu: galleryUrls[0],
    colors: [['Trắng Ivory', '#F5F2EB'], ['Beige Nhạt', '#E4D8C7']],
  },
  {
    maSP: 'MTL08',
    tenSP: 'Chân váy ngắn dạ Tweed hồng phấn cạp cao tiểu thư',
    maDM: 'DM_CHANVAY',
    giaGoc: 695000,
    giam: 10,
    daBan: 268,
    chatLieu: 'Dạ Tweed mịn có quần bảo hộ',
    moTa: 'Phom chữ A cạp cao kéo dài đôi chân, may kèm lớp lót lụa mềm bên trong dễ phối với áo len cổ lọ và áo khoác tweed.',
    anhChinh: galleryUrls[11],
    anhPhu: galleryUrls[9],
    colors: [['Hồng Phấn', '#F2D7DC'], ['Đen Than', '#1D1D1D']],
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

  // 1. Cập nhật đúng 12 ảnh Lookbook mới cho BST_01
  await conn.query(
    'UPDATE BOSUUTAP SET AnhGallery = ? WHERE MaBST = ?',
    [JSON.stringify(galleryUrls), 'BST_01']
  );

  // 2. Chuyển các sản phẩm cũ không thuộc bộ ảnh BST_01 sang BST_06 để BST_01 đồng bộ 100%
  const mtlCodes = mtlProducts.map((p) => p.maSP);
  await conn.query(
    `UPDATE SANPHAM SET MaBST = 'BST_06' WHERE MaBST = 'BST_01' AND MaSP NOT IN (?)`,
    [mtlCodes]
  );

  // 3. Thêm / cập nhật 8 sản phẩm đồng bộ ảnh & biến thể màu/size
  for (const p of mtlProducts) {
    const giaBan = Math.round((p.giaGoc * (100 - p.giam)) / 100 / 1000) * 1000;
    await conn.query(
      `INSERT INTO SANPHAM
       (MaSP, TenSP, MaDM, MaBST, GiaGoc, PhanTramGiam, GiaBan, DaBan, LaBanChay, LaHangMoi, ChatLieu, MoTa, AnhChinh, AnhPhu)
       VALUES (?, ?, ?, 'BST_01', ?, ?, ?, ?, 1, 1, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         TenSP = VALUES(TenSP),
         MaDM = VALUES(MaDM),
         MaBST = 'BST_01',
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

  const [[{ cnt }]] = await conn.query("SELECT COUNT(*) AS cnt FROM SANPHAM WHERE MaBST = 'BST_01'");
  console.log(`HOAN TAT! Da cap nhat 12 anh Lookbook va ${cnt} san pham dong bo cho BST 'MOT MUA THANH LICH'.`);
  await conn.end();
})().catch((err) => {
  console.error('LOI CAP NHAT BST_01:', err.message);
  process.exit(1);
});