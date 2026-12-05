const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const galleryUrls = [
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261110_AIsGbTYW.JPG?v=1794295948',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261110_qJIdHMWa.JPG?v=1794295856',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261110_unK6c2JU.JPG?v=1794295804',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261110_gyTfpCdc.JPG?v=1794295801',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261110_tv0yAYKV.JPG?v=1794295729',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261110_Il62Mtx3.JPG?v=1794295733',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261110_q45ge6sT.JPG?v=1794295683',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261110_WXfptcDj.JPG?v=1794295638',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261110_sMGDiFtj.JPG?v=1794295513',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261110_QVBMiT58.JPG?v=1794295281',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261110_8LzFmeYB.JPG?v=1794295178',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261110_Lm9Nwl8Z.JPG?v=1794295141',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261110_mL4o1go5.JPG?v=1794295139',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261110_1Q0FcdJk.JPG?v=1794295066',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20261110_4z5sejia.JPG?v=1794294412',
];

// 8 sản phẩm đồng bộ phủ trọn 15 ảnh Lookbook "GÓI GHÉM YÊU THƯƠNG"
const ggProducts = [
  {
    maSP: 'GG01',
    tenSP: 'Áo dài cách tân tơ lụa kem ngà dáng suông du xuân',
    maDM: 'DM_DAM',
    giaGoc: 1450000,
    giam: 10,
    daBan: 356,
    chatLieu: 'Tơ lụa cao cấp 2 lớp',
    moTa: 'Thiết kế áo dài dáng suông nhẹ nhàng thuộc BST "Gói Ghém Yêu Thương", gam kem ngà tôn da, mềm rủ thoáng mát cho ngày đầu xuân sum vầy.',
    anhChinh: galleryUrls[0],
    anhPhu: galleryUrls[1],
    colors: [['Kem Ngà', '#F5EFE2'], ['Vàng Bơ', '#F3E5B5']],
  },
  {
    maSP: 'GG02',
    tenSP: 'Áo dài gấm hoa chìm cổ trụ tay lỡ thanh tao',
    maDM: 'DM_DAM',
    giaGoc: 1590000,
    giam: 10,
    daBan: 329,
    chatLieu: 'Gấm tơ dệt hoa nổi',
    moTa: 'Chất gấm mềm đứng phom giúp che khuyết điểm tinh tế, chi tiết cổ trụ truyền thống phối tay lỡ trẻ trung sang trọng.',
    anhChinh: galleryUrls[2],
    anhPhu: galleryUrls[3],
    colors: [['Trắng Kem', '#F7F3EA'], ['Hồng Phấn', '#F1D4DA']],
  },
  {
    maSP: 'GG03',
    tenSP: 'Áo dài tơ organza thêu hoa thủ công kèm quần lụa',
    maDM: 'DM_DAM',
    giaGoc: 1690000,
    giam: 15,
    daBan: 341,
    chatLieu: 'Tơ Organza phối lụa mềm',
    moTa: 'Họa tiết hoa thêu nổi sắc nét trên nền tơ bay bổng, đi kèm quần lụa ống rộng đồng điệu tạo bước đi uyển chuyển.',
    anhChinh: galleryUrls[4],
    anhPhu: galleryUrls[5],
    colors: [['Trắng Sữa', '#F8F5EE'], ['Vàng Kem', '#EFE1BA']],
  },
  {
    maSP: 'GG04',
    tenSP: 'Set áo dài cách tân cổ tròn đính khuy ngọc sum vầy',
    maDM: 'DM_DAM',
    giaGoc: 1490000,
    giam: 10,
    daBan: 298,
    chatLieu: 'Lụa tuyết mềm ít nhăn',
    moTa: 'Điểm nhấn hàng khuy bọc ngọc trai tinh xảo chạy dọc thân trước, dễ mặc khi đi chúc Tết, chụp ảnh gia đình và dự tiệc đầu năm.',
    anhChinh: galleryUrls[6],
    anhPhu: galleryUrls[7],
    colors: [['Đỏ Son', '#A91D2A'], ['Kem Vani', '#F4EBDC']],
  },
  {
    maSP: 'GG05',
    tenSP: 'Áo dài lụa tơ tằm tay bồng tiểu thư cổ điển',
    maDM: 'DM_DAM',
    giaGoc: 1550000,
    giam: 12,
    daBan: 312,
    chatLieu: 'Lụa tơ tằm ánh nhẹ',
    moTa: 'Phom tay bồng nhẹ che khuyết điểm bắp tay khéo léo, bề mặt lụa bắt sáng dịu mắt mang nét đằm thắm dịu dàng.',
    anhChinh: galleryUrls[8],
    anhPhu: galleryUrls[9],
    colors: [['Hồng Đào', '#EFC7C8'], ['Kem Be', '#ECE2D3']],
  },
  {
    maSP: 'GG06',
    tenSP: 'Áo dài 4 tà bay bổng cổ yếm cách điệu lễ hội',
    maDM: 'DM_DAM',
    giaGoc: 1750000,
    giam: 15,
    daBan: 287,
    chatLieu: 'Voan tơ 4 tà lót lụa',
    moTa: 'Thiết kế 4 tà tạo hiệu ứng thướt tha trong từng khung hình, phần cổ cách điệu thanh thoát giúp gương mặt thêm rạng rỡ.',
    anhChinh: galleryUrls[10],
    anhPhu: galleryUrls[11],
    colors: [['Trắng Ngọc', '#F6F4EF'], ['Đỏ Rượu', '#841B26']],
  },
  {
    maSP: 'GG07',
    tenSP: 'Áo dài nhung tơ cổ sen viền ren ngọt ngào',
    maDM: 'DM_DAM',
    giaGoc: 1650000,
    giam: 10,
    daBan: 274,
    chatLieu: 'Nhung tơ mềm giữ ấm nhẹ',
    moTa: 'Kết hợp nét cổ điển của chất nhung mềm và chi tiết cổ sen viền ren mảnh, phù hợp thời tiết se lạnh dịp lễ Tết miền Bắc.',
    anhChinh: galleryUrls[12],
    anhPhu: galleryUrls[13],
    colors: [['Đỏ Đô', '#7E1924'], ['Kem Champagne', '#EFE4CE']],
  },
  {
    maSP: 'GG08',
    tenSP: 'Set áo dài gia đình tơ gấm truyền thống cao cấp',
    maDM: 'DM_DAM',
    giaGoc: 1890000,
    giam: 15,
    daBan: 364,
    chatLieu: 'Gấm lụa cao cấp thấm hút',
    moTa: 'Thiết kế chủ đạo trong chiến dịch "Gói Ghém Yêu Thương" — lưu giữ trọn vẹn không khí ấm áp, đoàn viên bên những người thân yêu.',
    anhChinh: galleryUrls[14],
    anhPhu: galleryUrls[0],
    colors: [['Vàng Kem', '#F2E5C6'], ['Trắng Ngà', '#F7F3EA']],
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

  // 1. Cập nhật đúng 15 ảnh Lookbook mới cho BST_02
  await conn.query(
    'UPDATE BOSUUTAP SET AnhGallery = ? WHERE MaBST = ?',
    [JSON.stringify(galleryUrls), 'BST_02']
  );

  // 2. Chuyển các sản phẩm cũ không thuộc bộ ảnh BST_02 sang BST_08 để BST_02 đồng bộ 100%
  const ggCodes = ggProducts.map((p) => p.maSP);
  await conn.query(
    `UPDATE SANPHAM SET MaBST = 'BST_08' WHERE MaBST = 'BST_02' AND MaSP NOT IN (?)`,
    [ggCodes]
  );

  // 3. Thêm / cập nhật 8 sản phẩm đồng bộ ảnh & biến thể màu/size
  for (const p of ggProducts) {
    const giaBan = Math.round((p.giaGoc * (100 - p.giam)) / 100 / 1000) * 1000;
    await conn.query(
      `INSERT INTO SANPHAM
       (MaSP, TenSP, MaDM, MaBST, GiaGoc, PhanTramGiam, GiaBan, DaBan, LaBanChay, LaHangMoi, ChatLieu, MoTa, AnhChinh, AnhPhu)
       VALUES (?, ?, ?, 'BST_02', ?, ?, ?, ?, 1, 1, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         TenSP = VALUES(TenSP),
         MaDM = VALUES(MaDM),
         MaBST = 'BST_02',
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

  const [[{ cnt }]] = await conn.query("SELECT COUNT(*) AS cnt FROM SANPHAM WHERE MaBST = 'BST_02'");
  console.log(`HOAN TAT! Da cap nhat 15 anh Lookbook va ${cnt} san pham dong bo cho BST 'GOI GHEM YEU THUONG'.`);
  await conn.end();
})().catch((err) => {
  console.error('LOI CAP NHAT BST_02:', err.message);
  process.exit(1);
});