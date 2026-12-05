const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const galleryUrls = [
  'https://pos.nvncdn.com/790194-223281/ps/Dam-Xuan-He-chan-A-mi-gan-co-no.jpg?v=1781835560',
  'https://pos.nvncdn.com/790194-223281/ps/Dam-Xuan-He-co-duc-2-tui-op-tay-phoi.jpg?v=1781842748',
  'https://pos.nvncdn.com/790194-223281/ps/Ao-kieu-co-duc-xe-tay-xep-ly-than.jpg?v=1781840698',
  'https://pos.nvncdn.com/790194-223281/ps/Ao-kieu-co-buoc-dang-suong.jpg?v=1781841390',
  'https://pos.nvncdn.com/790194-223281/ps/Ao-kieu-dang-suong-co-duc-theu-nguc-1.jpg?v=1781836593',
];

// 5 sản phẩm tương ứng chính xác 1-1 với 5 ảnh BST "Ý NIỆM NGỌT NGÀO"
const ynProducts = [
  {
    maSP: 'YN01',
    tenSP: 'Đầm Xuân Hè chân A mí gắn cổ nơ',
    maDM: 'DM_DAM',
    giaGoc: 1090000,
    giam: 10,
    daBan: 328,
    chatLieu: 'Tuytsi mềm cao cấp 2 lớp',
    moTa: 'Phom đầm chữ A mí thanh lịch kết hợp chi tiết gắn cổ nơ ngọt ngào, mang lại nét dịu dàng chuẩn phong cách BST "Ý Niệm Ngọt Ngào".',
    anhChinh: galleryUrls[0],
    anhPhu: galleryUrls[1],
    colors: [['Hồng Phấn', '#F2D6DC'], ['Trắng Kem', '#F6F2EA']],
  },
  {
    maSP: 'YN02',
    tenSP: 'Đầm Xuân Hè cổ đức 2 túi ốp tay phối',
    maDM: 'DM_DAM',
    giaGoc: 1150000,
    giam: 12,
    daBan: 304,
    chatLieu: 'Tuytsi phối tơ mềm mại',
    moTa: 'Thiết kế cổ đức gọn gàng đi kèm 2 túi ốp cân đối và phần tay phối tinh tế, dễ diện từ công sở đến những buổi dạo phố nhẹ nhàng.',
    anhChinh: galleryUrls[1],
    anhPhu: galleryUrls[0],
    colors: [['Kem Sữa', '#F4EFE6'], ['Hồng Nhạt', '#EED4D9']],
  },
  {
    maSP: 'YN03',
    tenSP: 'Áo kiểu cổ đức xẻ tay xếp ly thân',
    maDM: 'DM_AO',
    giaGoc: 645000,
    giam: 10,
    daBan: 291,
    chatLieu: 'Voan tơ mềm rủ ít nhăn',
    moTa: 'Chi tiết xẻ tay thanh thoát kết hợp đường xếp ly thân mềm mại tạo độ bồng nhẹ nhàng, dễ phối cùng chân váy hoặc quần âu.',
    anhChinh: galleryUrls[2],
    anhPhu: galleryUrls[3],
    colors: [['Trắng Ngà', '#F7F4EC'], ['Kem Vani', '#F2EBD9']],
  },
  {
    maSP: 'YN04',
    tenSP: 'Áo kiểu cổ buộc dáng suông',
    maDM: 'DM_AO',
    giaGoc: 595000,
    giam: 10,
    daBan: 316,
    chatLieu: 'Lụa tơ thoáng nhẹ',
    moTa: 'Phom dáng suông thoải mái kết hợp phần cổ buộc duyên dáng, mang đến sự dịu ngọt và thanh thoát cho ngày dài năng động.',
    anhChinh: galleryUrls[3],
    anhPhu: galleryUrls[4],
    colors: [['Kem Be', '#EAE0D2'], ['Hồng Phấn', '#F1D4DA']],
  },
  {
    maSP: 'YN05',
    tenSP: 'Áo kiểu dáng suông cổ đức thêu ngực',
    maDM: 'DM_AO',
    giaGoc: 665000,
    giam: 15,
    daBan: 334,
    chatLieu: 'Cotton lụa thêu họa tiết tinh xảo',
    moTa: 'Điểm nhấn thêu ngực tinh tế trên nền dáng suông cổ đức thanh lịch, giúp tổng thể thêm nữ tính và cuốn hút.',
    anhChinh: galleryUrls[4],
    anhPhu: galleryUrls[2],
    colors: [['Trắng Kem', '#F6F3EC'], ['Xanh Pastel', '#C4D7E0']],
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

  // 1. Cập nhật 5 ảnh Lookbook mới cho BST_08 (Ý NIỆM NGỌT NGÀO)
  await conn.query(
    'UPDATE BOSUUTAP SET AnhGallery = ? WHERE MaBST = ?',
    [JSON.stringify(galleryUrls), 'BST_08']
  );

  // 2. Chuyển các sản phẩm cũ không thuộc bộ ảnh BST_08 sang BST_09 để BST_08 đồng bộ 100%
  const ynCodes = ynProducts.map((p) => p.maSP);
  await conn.query(
    `UPDATE SANPHAM SET MaBST = 'BST_09' WHERE MaBST = 'BST_08' AND MaSP NOT IN (?)`,
    [ynCodes]
  );

  // 3. Thêm / cập nhật 5 sản phẩm đồng bộ ảnh & biến thể màu/size
  for (const p of ynProducts) {
    const giaBan = Math.round((p.giaGoc * (100 - p.giam)) / 100 / 1000) * 1000;
    await conn.query(
      `INSERT INTO SANPHAM
       (MaSP, TenSP, MaDM, MaBST, GiaGoc, PhanTramGiam, GiaBan, DaBan, LaBanChay, LaHangMoi, ChatLieu, MoTa, AnhChinh, AnhPhu)
       VALUES (?, ?, ?, 'BST_08', ?, ?, ?, ?, 1, 1, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         TenSP = VALUES(TenSP),
         MaDM = VALUES(MaDM),
         MaBST = 'BST_08',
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

  const [[{ cnt }]] = await conn.query("SELECT COUNT(*) AS cnt FROM SANPHAM WHERE MaBST = 'BST_08'");
  console.log(`HOAN TAT! Da cap nhat ${galleryUrls.length} anh Lookbook va ${cnt} san pham dong bo cho BST 'Y NIEM NGOT NGAO'.`);
  await conn.end();
})().catch((err) => {
  console.error('LOI CAP NHAT BST_08:', err.message);
  process.exit(1);
});