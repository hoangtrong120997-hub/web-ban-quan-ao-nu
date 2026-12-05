const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const galleryUrls = [
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20260729_O0dZXk5i.JPG?v=1785315779',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20260729_msJqKot4.JPG?v=1785315745',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20260729_8GkwHZ1T.JPG?v=1785315780',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20260729_KbUChpuG.JPG?v=1785315761',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20260729_rgOjrduA.JPG?v=1785315649',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20260729_stHdpGJh.JPG?v=1785315516',
  'https://pos.nvncdn.com/790194-223281/album/albumItem/20260729_bQRc6GNw.JPG?v=1785315291',
];

const albumInfo = {
  maBST: 'BST_07',
  tenBST: 'GIẤC MƠ DỊU DÀNG',
  ngayDang: '29-07-2026',
  moTaNgan: 'Những thiết kế mềm mại, bay bổng mang nét nữ tính dịu dàng cho ngày dạo phố và tiệc nhẹ',
  anhBanner: galleryUrls[0],
  noiDung: `
    <p class="alb-lead"><em>Giữa nhịp sống hối hả, bộ sưu tập "Giấc Mơ Dịu Dàng" mở ra một khoảng lặng nhẹ nhàng đầy chất thơ. Mỗi thiết kế được chăm chút tỉ mỉ từ chất liệu voan lụa, tơ mềm đến phom dáng bay bổng, tôn lên nét thanh thoát và nữ tính rất riêng của người mặc.</em></p>
    <p><strong>Vẻ đẹp dịu dàng trong từng chi tiết</strong> dễ dàng đồng hành cùng bạn trong nhiều khoảnh khắc:</p>
    <ul class="alb-bullets">
      <li><strong>Sắc thái chủ đạo:</strong> Bảng màu kem ngà, hồng phấn, xanh dịu và sắc trầm ấm áp mang lại cảm giác nhẹ nhàng, dễ thương và cuốn hút.</li>
      <li><strong>Phom dáng &amp; chất liệu:</strong> Tôn vòng eo thanh mảnh, che khuyết điểm khéo léo với chất vải mềm mại, thoáng nhẹ và lên dáng chuẩn đẹp.</li>
    </ul>
    <p>Khám phá ngay trọn bộ thiết kế trong BST "Giấc Mơ Dịu Dàng" để lưu giữ vẻ đẹp ngọt ngào theo cách của riêng bạn</p>
  `,
};

const gmProducts = [
  {
    maSP: 'GM01',
    tenSP: 'Đầm dịu dàng dáng xòe cổ thanh lịch',
    maDM: 'DM_DAM',
    giaGoc: 1090000,
    giam: 10,
    daBan: 324,
    chatLieu: 'Voan tơ 2 lớp mềm mại',
    moTa: 'Thiết kế mở màn BST "Giấc Mơ Dịu Dàng", tùng váy xòe rủ nhẹ nhàng tạo nét thanh thoát và nữ tính trong từng bước chân.',
    anhChinh: galleryUrls[0],
    anhPhu: galleryUrls[1],
    colors: [['Kem Ngà', '#F5EFE4'], ['Hồng Phấn', '#F2D6DC']],
  },
  {
    maSP: 'GM02',
    tenSP: 'Đầm tay bồng chiết eo phong cách tiểu thư',
    maDM: 'DM_DAM',
    giaGoc: 1150000,
    giam: 12,
    daBan: 298,
    chatLieu: 'Tơ lụa cao cấp ít nhăn',
    moTa: 'Tay bồng nhẹ nhàng giúp cân đối bờ vai và tôn vòng eo thon gọn, lý tưởng cho những buổi dạo phố hay gặp gỡ bạn bè.',
    anhChinh: galleryUrls[1],
    anhPhu: galleryUrls[2],
    colors: [['Trắng Kem', '#F7F4EC'], ['Beige Nhạt', '#E8DFD2']],
  },
  {
    maSP: 'GM03',
    tenSP: 'Đầm dáng dài bay bổng tôn dáng thanh thoát',
    maDM: 'DM_DAM',
    giaGoc: 1250000,
    giam: 10,
    daBan: 315,
    chatLieu: 'Lụa mềm rủ có lớp lót',
    moTa: 'Phom dáng dài thướt tha mang lại vẻ duyên dáng và nổi bật, phù hợp diện đi tiệc nhẹ, du lịch hoặc chụp ảnh lookbook.',
    anhChinh: galleryUrls[2],
    anhPhu: galleryUrls[3],
    colors: [['Kem Sữa', '#F4EFE6'], ['Đen Than', '#1B1B1B']],
  },
  {
    maSP: 'GM04',
    tenSP: 'Đầm cổ cách điệu xếp ly nhẹ ngọt ngào',
    maDM: 'DM_DAM',
    giaGoc: 1050000,
    giam: 10,
    daBan: 287,
    chatLieu: 'Voan lụa thoáng nhẹ',
    moTa: 'Chi tiết cổ cách điệu tinh tế kết hợp đường xếp ly mềm mại tạo cảm giác dịu dàng, dễ thương cho ngày mới.',
    anhChinh: galleryUrls[3],
    anhPhu: galleryUrls[4],
    colors: [['Hồng Đào', '#EFC7C8'], ['Trắng Ngà', '#F6F3EC']],
  },
  {
    maSP: 'GM05',
    tenSP: 'Đầm nữ tính phối bèo tay dịu dàng',
    maDM: 'DM_DAM',
    giaGoc: 1120000,
    giam: 15,
    daBan: 339,
    chatLieu: 'Tơ organza phối lót mềm',
    moTa: 'Điểm nhấn bèo tay mềm mại tôn nét yêu kiều, chất vải bay bổng nhẹ tênh mang đến sự thoải mái suốt cả ngày.',
    anhChinh: galleryUrls[4],
    anhPhu: galleryUrls[5],
    colors: [['Kem Be', '#EAE0D2'], ['Xanh Pastel', '#C2D5DE']],
  },
  {
    maSP: 'GM06',
    tenSP: 'Đầm midi dáng A cổ điển thanh nhã',
    maDM: 'DM_DAM',
    giaGoc: 1190000,
    giam: 10,
    daBan: 276,
    chatLieu: 'Tuytsi lụa cao cấp',
    moTa: 'Phom chữ A dài qua gối giữ dáng chuẩn đẹp, dễ dàng phối cùng giày búp bê hoặc sandals quai mảnh.',
    anhChinh: galleryUrls[5],
    anhPhu: galleryUrls[6],
    colors: [['Trắng Kem', '#F6F2EA'], ['Nâu Nhạt', '#B5967B']],
  },
  {
    maSP: 'GM07',
    tenSP: 'Đầm dự tiệc nhẹ dáng xòe cổ V tinh tế',
    maDM: 'DM_DAM',
    giaGoc: 1290000,
    giam: 15,
    daBan: 342,
    chatLieu: 'Lụa Satin kết hợp tơ mềm',
    moTa: 'Cổ chữ V thanh thoát khéo léo tôn vóc dáng, khép lại bộ sưu tập "Giấc Mơ Dịu Dàng" đầy cuốn hút.',
    anhChinh: galleryUrls[6],
    anhPhu: galleryUrls[0],
    colors: [['Kem Vani', '#F2EBD9'], ['Đỏ Rượu', '#821B26']],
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

  await conn.query(
    `INSERT INTO BOSUUTAP (MaBST, TenBST, MoTaNgan, AnhBanner, LaHero, ThuTu, NgayDang, NoiDung, AnhGallery)
     VALUES (?, ?, ?, ?, 0, 7, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       TenBST = VALUES(TenBST),
       MoTaNgan = VALUES(MoTaNgan),
       AnhBanner = VALUES(AnhBanner),
       NgayDang = VALUES(NgayDang),
       NoiDung = VALUES(NoiDung),
       AnhGallery = VALUES(AnhGallery)`,
    [
      albumInfo.maBST,
      albumInfo.tenBST,
      albumInfo.moTaNgan,
      albumInfo.anhBanner,
      albumInfo.ngayDang,
      albumInfo.noiDung.trim(),
      JSON.stringify(galleryUrls),
    ]
  );

  const gmCodes = gmProducts.map((p) => p.maSP);
  await conn.query(
    `UPDATE SANPHAM SET MaBST = 'BST_08' WHERE MaBST = 'BST_07' AND MaSP NOT IN (?)`,
    [gmCodes]
  );

  for (const p of gmProducts) {
    const giaBan = Math.round((p.giaGoc * (100 - p.giam)) / 100 / 1000) * 1000;
    await conn.query(
      `INSERT INTO SANPHAM
       (MaSP, TenSP, MaDM, MaBST, GiaGoc, PhanTramGiam, GiaBan, DaBan, LaBanChay, LaHangMoi, ChatLieu, MoTa, AnhChinh, AnhPhu)
       VALUES (?, ?, ?, 'BST_07', ?, ?, ?, ?, 1, 1, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         TenSP = VALUES(TenSP),
         MaDM = VALUES(MaDM),
         MaBST = 'BST_07',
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

  const [[{ cnt }]] = await conn.query("SELECT COUNT(*) AS cnt FROM SANPHAM WHERE MaBST = 'BST_07'");
  console.log(`HOAN TAT! Da cap nhat ${galleryUrls.length} anh Lookbook va ${cnt} san pham dong bo cho BST 'GIAC MO DIU DANG'.`);
  await conn.end();
})().catch((err) => {
  console.error('LOI CAP NHAT BST_07:', err.message);
  process.exit(1);
});