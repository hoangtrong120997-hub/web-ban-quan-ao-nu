const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const galleryUrls = [
  'https://pos.nvncdn.com/790194-223281/ps/Quan-dai-ong-rong-cap-chun.jpg?v=1790312171',
  'https://pos.nvncdn.com/790194-223281/ps/Dam-dai-tay-2-day-phoi-ren.jpg?v=1790312310',
  'https://pos.nvncdn.com/790194-223281/ps/Ao-kieu-co-V-phoi-ren-vat-no-nguc.jpg?v=1790312114',
  'https://pos.nvncdn.com/790194-223281/ps/Dam-ngan-tay-dang-dai-co-buoc-day.jpg?v=1790311461',
  'https://pos.nvncdn.com/790194-223281/ps/Dam-ngan-tay-co-Duc-chan-phoi-ren.jpg?v=1790311385',
  'https://pos.nvncdn.com/790194-223281/ps/Chan-vay-dai-cap-tre-bo-mui.jpg?v=1790312648',
  'https://pos.nvncdn.com/790194-223281/ps/Dam-dai-tay-chan-nhun-mix-ao.jpg?v=1790311166',
  'https://pos.nvncdn.com/790194-223281/ps/Dam-ngan-tay-co-duc-phoi-khan.jpg?v=1790311656',
];

// 8 sản phẩm tương ứng chính xác 1-1 với 8 ảnh BST "CHỚM THU"
const cthProducts = [
  {
    maSP: 'CTH01',
    tenSP: 'Quần dài ống rộng cạp chun',
    maDM: 'DM_QUAN',
    giaGoc: 685000,
    giam: 10,
    daBan: 312,
    chatLieu: 'Tuytsi mềm rủ ít nhăn',
    moTa: 'Thiết kế ống rộng hack dáng tối đa, phần cạp chun co giãn linh hoạt mang lại sự thoải mái suốt ngày dài đi làm và dạo phố.',
    anhChinh: galleryUrls[0],
    anhPhu: galleryUrls[2],
    colors: [['Kem Be', '#EBE2D4'], ['Đen Than', '#1C1C1C']],
  },
  {
    maSP: 'CTH02',
    tenSP: 'Đầm dài tay 2 dây phối ren',
    maDM: 'DM_DAM',
    giaGoc: 1090000,
    giam: 10,
    daBan: 294,
    chatLieu: 'Voan tơ phối ren chỉ mềm',
    moTa: 'Sự kết hợp ngọt ngào giữa dáng đầm dài tay thanh lịch và chi tiết 2 dây phối ren tinh xảo, cực kỳ cuốn hút cho tiết trời chớm thu.',
    anhChinh: galleryUrls[1],
    anhPhu: galleryUrls[4],
    colors: [['Trắng Kem', '#F6F2EA'], ['Nâu Nhạt', '#B5967B']],
  },
  {
    maSP: 'CTH03',
    tenSP: 'Áo kiểu cổ V phối ren vạt nơ ngực',
    maDM: 'DM_AO',
    giaGoc: 625000,
    giam: 10,
    daBan: 328,
    chatLieu: 'Tơ lụa mềm phối ren mảnh',
    moTa: 'Cổ chữ V tôn nét thanh thoát, điểm nhấn vạt nơ ngực điệu đà dễ phối cùng quần ống rộng cạp chun hoặc chân váy dài.',
    anhChinh: galleryUrls[2],
    anhPhu: galleryUrls[0],
    colors: [['Trắng Ngà', '#F7F4EC'], ['Hồng Phấn', '#F0D5DB']],
  },
  {
    maSP: 'CTH04',
    tenSP: 'Đầm ngắn tay dáng dài cổ buộc dây',
    maDM: 'DM_DAM',
    giaGoc: 995000,
    giam: 12,
    daBan: 286,
    chatLieu: 'Cotton lụa thoáng mát',
    moTa: 'Phom đầm dài qua gối nhẹ nhàng, chi tiết cổ buộc dây nữ tính tạo vẻ ngoài dịu dàng cho những buổi cà phê chiều thu.',
    anhChinh: galleryUrls[3],
    anhPhu: galleryUrls[7],
    colors: [['Kem Sữa', '#F3EDE3'], ['Xanh Pastel', '#C2D5DE']],
  },
  {
    maSP: 'CTH05',
    tenSP: 'Đầm ngắn tay cổ Đức chân phối ren',
    maDM: 'DM_DAM',
    giaGoc: 1050000,
    giam: 10,
    daBan: 319,
    chatLieu: 'Tuytsi mỏng phối ren cao cấp',
    moTa: 'Cổ Đức đứng phom lịch sự kết hợp chân váy phối ren mềm mại, phù hợp cả môi trường công sở lẫn dạo phố cuối tuần.',
    anhChinh: galleryUrls[4],
    anhPhu: galleryUrls[1],
    colors: [['Trắng Kem', '#F5F1E8'], ['Đen Tuyền', '#181818']],
  },
  {
    maSP: 'CTH06',
    tenSP: 'Chân váy dài cạp trễ bổ múi',
    maDM: 'DM_CHANVAY',
    giaGoc: 745000,
    giam: 10,
    daBan: 274,
    chatLieu: 'Tuytsi mềm đứng phom',
    moTa: 'Đường cắt bổ múi tạo độ xòe tự nhiên uyển chuyển theo từng bước chân, dễ dàng mix cùng áo kiểu hoặc áo sơ mi.',
    anhChinh: galleryUrls[5],
    anhPhu: galleryUrls[2],
    colors: [['Kem Be', '#E8DFD1'], ['Đen Than', '#1D1D1D']],
  },
  {
    maSP: 'CTH07',
    tenSP: 'Đầm dài tay chân nhún mix áo',
    maDM: 'DM_DAM',
    giaGoc: 1190000,
    giam: 15,
    daBan: 341,
    chatLieu: 'Cotton tuytsi phối tơ mềm',
    moTa: 'Bản phối layer thông minh chuẩn phong cách chớm thu, phần chân nhún bồng nhẹ giúp che khuyết điểm và tôn dáng hiệu quả.',
    anhChinh: galleryUrls[6],
    anhPhu: galleryUrls[3],
    colors: [['Nâu Be', '#A98A70'], ['Đen / Trắng', '#222222']],
  },
  {
    maSP: 'CTH08',
    tenSP: 'Đầm ngắn tay cổ đức phối khăn',
    maDM: 'DM_DAM',
    giaGoc: 1025000,
    giam: 10,
    daBan: 305,
    chatLieu: 'Tuytsi Hàn ít nhăn kèm khăn lụa',
    moTa: 'Thiết kế cổ đức thanh lịch đi kèm khăn lụa phối cổ tạo điểm nhấn nổi bật, giúp nàng ghi điểm ngay từ ánh nhìn đầu tiên.',
    anhChinh: galleryUrls[7],
    anhPhu: galleryUrls[4],
    colors: [['Kem Vani', '#F2EBD9'], ['Xanh Navy', '#253245']],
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

  // 1. Cập nhật 8 ảnh Lookbook mới cho BST_05 (CHỚM THU)
  await conn.query(
    'UPDATE BOSUUTAP SET AnhGallery = ? WHERE MaBST = ?',
    [JSON.stringify(galleryUrls), 'BST_05']
  );

  // 2. Chuyển các sản phẩm cũ không thuộc bộ ảnh BST_05 sang BST_10 để BST_05 đồng bộ 100%
  const cthCodes = cthProducts.map((p) => p.maSP);
  await conn.query(
    `UPDATE SANPHAM SET MaBST = 'BST_10' WHERE MaBST = 'BST_05' AND MaSP NOT IN (?)`,
    [cthCodes]
  );

  // 3. Thêm / cập nhật 8 sản phẩm đồng bộ ảnh & biến thể màu/size
  for (const p of cthProducts) {
    const giaBan = Math.round((p.giaGoc * (100 - p.giam)) / 100 / 1000) * 1000;
    await conn.query(
      `INSERT INTO SANPHAM
       (MaSP, TenSP, MaDM, MaBST, GiaGoc, PhanTramGiam, GiaBan, DaBan, LaBanChay, LaHangMoi, ChatLieu, MoTa, AnhChinh, AnhPhu)
       VALUES (?, ?, ?, 'BST_05', ?, ?, ?, ?, 1, 1, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         TenSP = VALUES(TenSP),
         MaDM = VALUES(MaDM),
         MaBST = 'BST_05',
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

  const [[{ cnt }]] = await conn.query("SELECT COUNT(*) AS cnt FROM SANPHAM WHERE MaBST = 'BST_05'");
  console.log(`HOAN TAT! Da cap nhat ${galleryUrls.length} anh Lookbook va ${cnt} san pham dong bo cho BST 'CHOM THU'.`);
  await conn.end();
})().catch((err) => {
  console.error('LOI CAP NHAT BST_05:', err.message);
  process.exit(1);
});