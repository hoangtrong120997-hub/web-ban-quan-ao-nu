const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const galleryUrls = [
  'https://pos.nvncdn.com/790194-223281/ps/Ao-tweed-dang-ngan-phoi-to.jpg?v=1790933117',
  'https://pos.nvncdn.com/790194-223281/ps/Chan-vay-dai-tweed-phoi-to.jpg?v=1790932820',
  'https://pos.nvncdn.com/790194-223281/ps/Chan-vay-Thu-dong-gia-quan.jpg?v=1790932041',
  'https://pos.nvncdn.com/790194-223281/ps/Ao-dang-ngan-co-va-tay-phoi-long.jpg?v=1790932629',
  'https://pos.nvncdn.com/790194-223281/ps/Dam-Party-co-tron-chan-nhun.png?v=1791250718',
  'https://pos.nvncdn.com/790194-223281/ps/Ao-Tweed-dang-ngan-co-tron-luon-gau.jpg?v=1790933861',
  'https://pos.nvncdn.com/790194-223281/ps/Dam-Party-co-V-phoi-ren-chan-nhun.jpg?v=1790930232',
  'https://pos.nvncdn.com/790194-223281/ps/Dam-Party-co-U-phoi-ren-xep-nep.jpg?v=1790930487',
  'https://pos.nvncdn.com/790194-223281/ps/Dam-Party-co-U-chan-do-phoi-to-cat-lazer.png?v=1791196331',
  'https://pos.nvncdn.com/790194-223281/ps/Ao-Tweed-2-day-1-hang-cuc-dinh-hoa.jpg?v=1790927337',
  'https://pos.nvncdn.com/790194-223281/ps/Chan-vay-dai-xe-lech.jpg?v=1790927593',
  'https://pos.nvncdn.com/790194-223281/ps/Ao-tweed-co-tron-tui-op.jpg?v=1790926822',
  'https://pos.nvncdn.com/790194-223281/ps/Chan-vay-ngan-A-nho.jpg?v=1790926171',
  'https://pos.nvncdn.com/790194-223281/ps/Chan-vay-ngan-dang-A-phoi-chan-dap-ly.jpg?v=1790925002',
  'https://pos.nvncdn.com/790194-223281/ps/Dam-Party-co-duc-chan-nhun-tang.jpg?v=1790922510',
];

// 15 sản phẩm tương ứng chính xác 1-1 với 15 ảnh BST "HẸN EM!"
const heProducts = [
  {
    maSP: 'HE01',
    tenSP: 'Áo tweed dáng ngắn phối tơ',
    maDM: 'DM_AOKHOAC',
    giaGoc: 1190000,
    giam: 10,
    daBan: 328,
    chatLieu: 'Dạ Tweed phối tơ mềm cao cấp',
    moTa: 'Thiết kế dáng ngắn hack chiều cao, phối chi tiết tơ mềm mại tạo nét sang trọng và nữ tính cho những buổi hẹn hò.',
    anhChinh: galleryUrls[0],
    anhPhu: galleryUrls[1],
    colors: [['Trắng Kem', '#F6F2EA'], ['Đen Tuyền', '#181818']],
  },
  {
    maSP: 'HE02',
    tenSP: 'Chân váy dài tweed phối tơ',
    maDM: 'DM_CHANVAY',
    giaGoc: 895000,
    giam: 10,
    daBan: 294,
    chatLieu: 'Dạ Tweed mỏng phối tơ rủ',
    moTa: 'Phom chân váy dài qua gối thanh lịch, phần đuôi phối tơ bay bổng cực kỳ ăn ý khi kết hợp cùng áo tweed dáng ngắn.',
    anhChinh: galleryUrls[1],
    anhPhu: galleryUrls[0],
    colors: [['Trắng Kem', '#F6F2EA'], ['Kem Be', '#E8DFD2']],
  },
  {
    maSP: 'HE03',
    tenSP: 'Chân váy Thu Đông giả quần',
    maDM: 'DM_CHANVAY',
    giaGoc: 695000,
    giam: 10,
    daBan: 312,
    chatLieu: 'Tuytsi dày dặn đứng phom',
    moTa: 'Thiết kế giả quần tinh tế giúp di chuyển tự tin tuyệt đối, cạp cao tôn eo gọn dáng chuẩn phong cách thành thị.',
    anhChinh: galleryUrls[2],
    anhPhu: galleryUrls[3],
    colors: [['Đen Than', '#1B1B1B'], ['Nâu Tây', '#7B5843']],
  },
  {
    maSP: 'HE04',
    tenSP: 'Áo dáng ngắn cổ và tay phối lông',
    maDM: 'DM_AOKHOAC',
    giaGoc: 1390000,
    giam: 15,
    daBan: 346,
    chatLieu: 'Dạ mịn phối lông nhân tạo cao cấp',
    moTa: 'Điểm nhấn viền lông mềm ở cổ và cổ tay mang lại vẻ kiêu kỳ, giữ ấm dịu nhẹ cho những buổi tối se lạnh.',
    anhChinh: galleryUrls[3],
    anhPhu: galleryUrls[2],
    colors: [['Kem Sữa', '#F4EFE6'], ['Hồng Phấn', '#F2D6DC']],
  },
  {
    maSP: 'HE05',
    tenSP: 'Đầm Party cổ tròn chân nhún',
    maDM: 'DM_DAM',
    giaGoc: 1150000,
    giam: 10,
    daBan: 365,
    chatLieu: 'Tơ lụa cao cấp 2 lớp',
    moTa: 'Phom đầm dự tiệc cổ tròn thanh nhã, phần chân váy nhún bồng nhẹ nhàng giúp nàng nổi bật đầy cuốn hút.',
    anhChinh: galleryUrls[4],
    anhPhu: galleryUrls[6],
    colors: [['Đen Huyền', '#161616'], ['Trắng Ngọc', '#F7F5F0']],
  },
  {
    maSP: 'HE06',
    tenSP: 'Áo Tweed dáng ngắn cổ tròn lượn gấu',
    maDM: 'DM_AOKHOAC',
    giaGoc: 1250000,
    giam: 12,
    daBan: 289,
    chatLieu: 'Dạ Tweed dệt ánh nhẹ',
    moTa: 'Đường cắt lượn gấu mềm mại tôn vòng eo nhỏ nhắn, dễ dàng phối cùng chân váy ngắn hoặc quần âu cạp cao.',
    anhChinh: galleryUrls[5],
    anhPhu: galleryUrls[11],
    colors: [['Kem Be', '#ECE3D5'], ['Đen Than', '#1C1C1C']],
  },
  {
    maSP: 'HE07',
    tenSP: 'Đầm Party cổ V phối ren chân nhún',
    maDM: 'DM_DAM',
    giaGoc: 1290000,
    giam: 15,
    daBan: 341,
    chatLieu: 'Ren chỉ Pháp phối lót lụa mềm',
    moTa: 'Cổ chữ V tôn dáng thanh thoát, kết hợp ren tinh xảo và chân váy nhún nhẹ mang vẻ đẹp lãng mạn dự tiệc.',
    anhChinh: galleryUrls[6],
    anhPhu: galleryUrls[7],
    colors: [['Đen Tuyền', '#171717'], ['Đỏ Rượu', '#821B26']],
  },
  {
    maSP: 'HE08',
    tenSP: 'Đầm Party cổ U phối ren xếp nếp',
    maDM: 'DM_DAM',
    giaGoc: 1320000,
    giam: 10,
    daBan: 318,
    chatLieu: 'Ren cao cấp phối tuytsi mềm',
    moTa: 'Thiết kế cổ U khoe khéo phần xương quai xanh, kỹ thuật xếp nếp eo tỉ mỉ giúp tôn trọn đường cong nữ tính.',
    anhChinh: galleryUrls[7],
    anhPhu: galleryUrls[6],
    colors: [['Trắng Ngà', '#F6F2EA'], ['Đen Huyền', '#181818']],
  },
  {
    maSP: 'HE09',
    tenSP: 'Đầm Party cổ U chân đổ phối tơ cắt lazer',
    maDM: 'DM_DAM',
    giaGoc: 1450000,
    giam: 15,
    daBan: 354,
    chatLieu: 'Tơ Organza cắt lazer tinh xảo',
    moTa: 'Điểm nhấn tơ cắt lazer độc đáo cùng phần chân đổ uyển chuyển tạo hiệu ứng bắt sáng cực kỳ sang trọng trong tiệc tối.',
    anhChinh: galleryUrls[8],
    anhPhu: galleryUrls[4],
    colors: [['Trắng Kem', '#F7F4EC'], ['Hồng Pastel', '#F0D3D8']],
  },
  {
    maSP: 'HE10',
    tenSP: 'Áo Tweed 2 dây 1 hàng cúc đính hoa',
    maDM: 'DM_AO',
    giaGoc: 795000,
    giam: 10,
    daBan: 276,
    chatLieu: 'Dạ Tweed mềm có lớp lót lụa',
    moTa: 'Thiết kế 2 dây trẻ trung kết hợp hàng cúc dọc thân trước và hoa đính thủ công tinh tế, diện đơn hay layer đều nổi bật.',
    anhChinh: galleryUrls[9],
    anhPhu: galleryUrls[10],
    colors: [['Kem Sữa', '#F3EDE3'], ['Đen Than', '#1D1D1D']],
  },
  {
    maSP: 'HE11',
    tenSP: 'Chân váy dài xẻ lệch',
    maDM: 'DM_CHANVAY',
    giaGoc: 785000,
    giam: 10,
    daBan: 284,
    chatLieu: 'Tuytsi cao cấp mềm rủ',
    moTa: 'Đường xẻ lệch vừa phải giúp bước đi thanh thoát và khéo léo khoe đôi chân thon gọn, phù hợp đi tiệc và công sở.',
    anhChinh: galleryUrls[10],
    anhPhu: galleryUrls[9],
    colors: [['Đen Kinh Điển', '#181818'], ['Kem Be', '#E8DFD2']],
  },
  {
    maSP: 'HE12',
    tenSP: 'Áo tweed cổ tròn túi ốp',
    maDM: 'DM_AOKHOAC',
    giaGoc: 1290000,
    giam: 12,
    daBan: 309,
    chatLieu: 'Dạ Tweed dệt cao cấp 2 lớp',
    moTa: 'Phom cổ tròn kinh điển với hai túi ốp nổi bật phía trước, mang lại diện mạo thanh lịch kiểu Pháp cho mọi buổi hẹn.',
    anhChinh: galleryUrls[11],
    anhPhu: galleryUrls[12],
    colors: [['Trắng Ngà', '#F5F1E8'], ['Đen Tuyền', '#181818']],
  },
  {
    maSP: 'HE13',
    tenSP: 'Chân váy ngắn chữ A nhỏ',
    maDM: 'DM_VAYNGAN',
    giaGoc: 645000,
    giam: 10,
    daBan: 322,
    chatLieu: 'Tuytsi đứng phom kèm quần lót',
    moTa: 'Phom chữ A gọn gàng hack chiều cao tối đa, dễ dàng phối cùng áo tweed cổ tròn hoặc áo sơ mi lụa.',
    anhChinh: galleryUrls[12],
    anhPhu: galleryUrls[11],
    colors: [['Đen Than', '#1A1A1A'], ['Kem Be', '#EAE1D3']],
  },
  {
    maSP: 'HE14',
    tenSP: 'Chân váy ngắn dáng A phối chân dập ly',
    maDM: 'DM_VAYNGAN',
    giaGoc: 695000,
    giam: 15,
    daBan: 297,
    chatLieu: 'Tuytsi phối tơ dập ly nhiệt',
    moTa: 'Sự kết hợp giữa phom chữ A gọn gàng và phần gấu dập ly mềm mại tạo chuyển động trẻ trung, ngọt ngào.',
    anhChinh: galleryUrls[13],
    anhPhu: galleryUrls[12],
    colors: [['Đen Tuyền', '#181818'], ['Ghi Xám', '#74767A']],
  },
  {
    maSP: 'HE15',
    tenSP: 'Đầm Party cổ đức chân nhún tầng',
    maDM: 'DM_DAM',
    giaGoc: 1250000,
    giam: 10,
    daBan: 334,
    chatLieu: 'Tơ lụa đứng phom 2 lớp',
    moTa: 'Cổ đức thanh lịch kết hợp chân váy nhún tầng bồng bềnh, lý tưởng cho những buổi tiệc tối và sự kiện quan trọng.',
    anhChinh: galleryUrls[14],
    anhPhu: galleryUrls[4],
    colors: [['Kem Ivory', '#F5F0E6'], ['Đen Huyền', '#171717']],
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

  // 1. Cập nhật 15 ảnh Lookbook mới cho BST_04 (HẸN EM!)
  await conn.query(
    'UPDATE BOSUUTAP SET AnhGallery = ? WHERE MaBST = ?',
    [JSON.stringify(galleryUrls), 'BST_04']
  );

  // 2. Chuyển các sản phẩm cũ không thuộc bộ ảnh BST_04 sang BST_09 để BST_04 đồng bộ 100%
  const heCodes = heProducts.map((p) => p.maSP);
  await conn.query(
    `UPDATE SANPHAM SET MaBST = 'BST_09' WHERE MaBST = 'BST_04' AND MaSP NOT IN (?)`,
    [heCodes]
  );

  // 3. Thêm / cập nhật 15 sản phẩm đồng bộ ảnh & biến thể màu/size
  for (const p of heProducts) {
    const giaBan = Math.round((p.giaGoc * (100 - p.giam)) / 100 / 1000) * 1000;
    await conn.query(
      `INSERT INTO SANPHAM
       (MaSP, TenSP, MaDM, MaBST, GiaGoc, PhanTramGiam, GiaBan, DaBan, LaBanChay, LaHangMoi, ChatLieu, MoTa, AnhChinh, AnhPhu)
       VALUES (?, ?, ?, 'BST_04', ?, ?, ?, ?, 1, 1, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         TenSP = VALUES(TenSP),
         MaDM = VALUES(MaDM),
         MaBST = 'BST_04',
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

  const [[{ cnt }]] = await conn.query("SELECT COUNT(*) AS cnt FROM SANPHAM WHERE MaBST = 'BST_04'");
  console.log(`HOAN TAT! Da cap nhat ${galleryUrls.length} anh Lookbook va ${cnt} san pham dong bo cho BST 'HEN EM!'.`);
  await conn.end();
})().catch((err) => {
  console.error('LOI CAP NHAT BST_04:', err.message);
  process.exit(1);
});