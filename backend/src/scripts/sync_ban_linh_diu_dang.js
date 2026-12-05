const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const galleryUrls = [
  'https://pos.nvncdn.com/790194-223281/ps/Ao-Blazer-co-tron-dinh-no.jpg?v=1791346075',
  'https://pos.nvncdn.com/790194-223281/ps/Chan-vay-ngan-do.jpg?v=1791346051',
  'https://pos.nvncdn.com/790194-223281/ps/Ao-kieu-dang-suong-ngan-co-sen.jpg?v=1794388192',
  'https://pos.nvncdn.com/790194-223281/ps/Ao-Blazer-dang-suong-ngan-co-tron.jpg?v=1791345975',
  'https://pos.nvncdn.com/790194-223281/ps/Chan-vay-dai-vai-luoi-bo-tam-giac.jpg?v=1791345883',
  'https://pos.nvncdn.com/790194-223281/ps/Chan-vay-ngan-A-phoi-dai.jpg?v=1791345819',
  'https://pos.nvncdn.com/790194-223281/ps/Ao-so-mi-form-suong-co-no-cach-dieu.jpg?v=1791345763',
  'https://pos.nvncdn.com/790194-223281/ps/Dam-ngan-tay-chan-A-phoi-beo.png?v=1791251631',
  'https://pos.nvncdn.com/790194-223281/ps/Dam-ngan-tay-phoi-ren-nguc.jpg?v=1791345585',
];

// 9 sản phẩm tương ứng chính xác 1-1 với 9 ảnh BST "BẢN LĨNH DỊU DÀNG"
const blProducts = [
  {
    maSP: 'BL01',
    tenSP: 'Áo Blazer cổ tròn đính nơ',
    maDM: 'DM_AOKHOAC',
    giaGoc: 1290000,
    giam: 10,
    daBan: 342,
    chatLieu: 'Tuytsi 2 lớp cao cấp',
    moTa: 'Thiết kế blazer cổ tròn đứng phom kết hợp chi tiết đính nơ tinh tế, mang lại vẻ chuyên nghiệp nhưng vẫn đầy nữ tính cho quý cô công sở.',
    anhChinh: galleryUrls[0],
    anhPhu: galleryUrls[1],
    colors: [['Đen Than', '#1A1A1A'], ['Kem Be', '#EAE0D2']],
  },
  {
    maSP: 'BL02',
    tenSP: 'Chân váy ngắn đổ',
    maDM: 'DM_CHANVAY',
    giaGoc: 695000,
    giam: 10,
    daBan: 298,
    chatLieu: 'Tuytsi mềm kèm quần bảo hộ',
    moTa: 'Điểm nhấn vạt đổ mềm mại tạo chiều sâu cho trang phục, cạp cao hack dáng cực đỉnh khi phối cùng áo blazer hoặc sơ mi công sở.',
    anhChinh: galleryUrls[1],
    anhPhu: galleryUrls[0],
    colors: [['Đen Tuyền', '#181818'], ['Nâu Tây', '#7A5641']],
  },
  {
    maSP: 'BL03',
    tenSP: 'Áo kiểu dáng suông ngắn cổ sen',
    maDM: 'DM_AO',
    giaGoc: 625000,
    giam: 10,
    daBan: 315,
    chatLieu: 'Tơ lụa mềm ít nhăn',
    moTa: 'Phom dáng suông ngắn gọn gàng kết hợp cổ sen bo tròn ngọt ngào, dễ dàng phối cùng chân váy dài hoặc quần âu cạp cao.',
    anhChinh: galleryUrls[2],
    anhPhu: galleryUrls[6],
    colors: [['Trắng Ngà', '#F6F3EC'], ['Kem Sữa', '#F1E9DC']],
  },
  {
    maSP: 'BL04',
    tenSP: 'Áo Blazer dáng suông ngắn cổ tròn',
    maDM: 'DM_AOKHOAC',
    giaGoc: 1250000,
    giam: 12,
    daBan: 331,
    chatLieu: 'Tuytsi dựng vai chuẩn 2 lớp',
    moTa: 'Phom blazer dáng ngắn hiện đại giúp cân đối tỷ lệ cơ thể, phù hợp cả đi họp, đi làm lẫn những buổi gặp gỡ đối tác.',
    anhChinh: galleryUrls[3],
    anhPhu: galleryUrls[5],
    colors: [['Kem Beige', '#E6DBC9'], ['Đen Kinh Điển', '#171717']],
  },
  {
    maSP: 'BL05',
    tenSP: 'Chân váy dài vải lưới bổ tam giác',
    maDM: 'DM_CHANVAY',
    giaGoc: 845000,
    giam: 10,
    daBan: 276,
    chatLieu: 'Vải lưới cao cấp lót lụa mềm',
    moTa: 'Kỹ thuật cắt bổ tam giác tạo độ xòe rủ bay bổng, mang lại nét dịu dàng thanh thoát trong từng bước di chuyển.',
    anhChinh: galleryUrls[4],
    anhPhu: galleryUrls[3],
    colors: [['Đen Huyền', '#181818'], ['Kem Nude', '#E5D8C8']],
  },
  {
    maSP: 'BL06',
    tenSP: 'Chân váy ngắn chữ A phối đai',
    maDM: 'DM_VAYNGAN',
    giaGoc: 685000,
    giam: 10,
    daBan: 309,
    chatLieu: 'Tuytsi đứng phom kèm đai rời',
    moTa: 'Phom chữ A gọn gàng đi kèm đai thắt eo tạo điểm nhấn sắc nét, dễ phối cùng áo sơ mi hoặc áo blazer đồng bộ.',
    anhChinh: galleryUrls[5],
    anhPhu: galleryUrls[3],
    colors: [['Đen Than', '#1B1B1B'], ['Xanh Navy', '#243146']],
  },
  {
    maSP: 'BL07',
    tenSP: 'Áo sơ mi form suông cổ nơ cách điệu',
    maDM: 'DM_AO',
    giaGoc: 645000,
    giam: 10,
    daBan: 324,
    chatLieu: 'Lụa Satin mềm rủ chống nhăn',
    moTa: 'Chi tiết cổ nơ cách điệu tinh tế giúp nâng tầm diện mạo công sở, chất vải mềm mát thoải mái suốt 8 tiếng làm việc.',
    anhChinh: galleryUrls[6],
    anhPhu: galleryUrls[2],
    colors: [['Trắng Kem', '#F7F4ED'], ['Xanh Pastel', '#C4D7E0']],
  },
  {
    maSP: 'BL08',
    tenSP: 'Đầm ngắn tay chân A phối bèo',
    maDM: 'DM_DAM',
    giaGoc: 1050000,
    giam: 15,
    daBan: 338,
    chatLieu: 'Tuytsi mềm cao cấp 2 lớp',
    moTa: 'Phom đầm chữ A thanh lịch kết hợp chi tiết phối bèo mềm mại che khuyết điểm khéo léo, chuẩn phong thái bản lĩnh dịu dàng.',
    anhChinh: galleryUrls[7],
    anhPhu: galleryUrls[8],
    colors: [['Đen Tuyền', '#181818'], ['Kem Be', '#EAE0D2']],
  },
  {
    maSP: 'BL09',
    tenSP: 'Đầm ngắn tay phối ren ngực',
    maDM: 'DM_DAM',
    giaGoc: 1120000,
    giam: 10,
    daBan: 312,
    chatLieu: 'Tuytsi phối ren chỉ tinh xảo',
    moTa: 'Điểm nhấn phối ren ngực tinh tế vừa kín đáo lịch sự vừa tôn nét quyến rũ, phù hợp từ văn phòng đến những buổi tiệc nhẹ.',
    anhChinh: galleryUrls[8],
    anhPhu: galleryUrls[7],
    colors: [['Đen Kinh Điển', '#171717'], ['Trắng Ngà', '#F5F1E8']],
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

  // 1. Cập nhật 9 ảnh Lookbook mới cho BST_06 (BẢN LĨNH DỊU DÀNG)
  await conn.query(
    'UPDATE BOSUUTAP SET AnhGallery = ? WHERE MaBST = ?',
    [JSON.stringify(galleryUrls), 'BST_06']
  );

  // 2. Chuyển các sản phẩm cũ không thuộc bộ ảnh BST_06 sang BST_07 để BST_06 đồng bộ 100%
  const blCodes = blProducts.map((p) => p.maSP);
  await conn.query(
    `UPDATE SANPHAM SET MaBST = 'BST_07' WHERE MaBST = 'BST_06' AND MaSP NOT IN (?)`,
    [blCodes]
  );

  // 3. Thêm / cập nhật 9 sản phẩm đồng bộ ảnh & biến thể màu/size
  for (const p of blProducts) {
    const giaBan = Math.round((p.giaGoc * (100 - p.giam)) / 100 / 1000) * 1000;
    await conn.query(
      `INSERT INTO SANPHAM
       (MaSP, TenSP, MaDM, MaBST, GiaGoc, PhanTramGiam, GiaBan, DaBan, LaBanChay, LaHangMoi, ChatLieu, MoTa, AnhChinh, AnhPhu)
       VALUES (?, ?, ?, 'BST_06', ?, ?, ?, ?, 1, 1, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         TenSP = VALUES(TenSP),
         MaDM = VALUES(MaDM),
         MaBST = 'BST_06',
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

  const [[{ cnt }]] = await conn.query("SELECT COUNT(*) AS cnt FROM SANPHAM WHERE MaBST = 'BST_06'");
  console.log(`HOAN TAT! Da cap nhat ${galleryUrls.length} anh Lookbook va ${cnt} san pham dong bo cho BST 'BAN LINH DIU DANG'.`);
  await conn.end();
})().catch((err) => {
  console.error('LOI CAP NHAT BST_06:', err.message);
  process.exit(1);
});