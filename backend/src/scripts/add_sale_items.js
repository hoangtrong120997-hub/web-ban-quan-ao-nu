const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const IMG_DIR = path.join(__dirname, '../../../frontend/images');

const saleItems = [
  ['DG01', 'Áo họa tiết cutout cổ, dáng đổ', 'DM_AO', 'BST_03', 725000, 82, 129000, 294, 'Voan tơ Hàn Quốc', 'Thiết kế cổ đổ phối cutout nhẹ nhàng, chất voan tơ mềm rủ thoáng mát, tôn nét nữ tính thanh thoát.'],
  ['DG02', 'Đầm cut-out vai, tay phối thanh lịch', 'DM_DAM', 'BST_05', 1025000, 81, 199000, 308, 'Tuytsi đứng phom', 'Phom chữ A chiết eo gọn dáng, điểm nhấn vai cut-out tinh tế tạo vẻ sang trọng khi đi làm và dự tiệc.'],
  ['DG03', 'Đầm nhún bản vai dáng A tiểu thư', 'DM_DAM', 'BST_02', 1025000, 81, 199000, 336, 'Tweed mỏng cao cấp', 'Cổ vuông phối viền trắng nổi bật, tay phồng nhẹ che khuyết điểm và tôn vòng eo thon gọn.'],
  ['DG04', 'Áo bèo 3 tầng đan dây dạo phố', 'DM_AO', 'BST_03', 995000, 80, 199000, 301, 'Tơ Organza mềm', 'Ba tầng bèo xếp lớp bay bổng kết hợp chi tiết trễ vai đan dây trẻ trung cho những chuyến du lịch.'],
  ['DG05', 'Váy body trễ vai chiết eo dự tiệc', 'DM_VAYBODY', 'BST_06', 860000, 77, 199000, 285, 'Thun gân cao cấp', 'Phom ôm đường cong chuẩn mực, vải dày dặn co giãn 4 chiều mang lại cảm giác tự tin suốt buổi tiệc.'],
  ['DG06', 'Váy ngắn chữ A cổ sen đính cúc ngọc', 'DM_VAYNGAN', 'BST_02', 795000, 75, 199000, 319, 'Cotton lụa thoáng', 'Thiết kế trẻ trung tôn chân dài, cổ sen bo tròn phối cúc ngọc trai dịu dàng.'],
  ['DG07', 'Đầm lụa hai dây xẻ tà ánh ngọc', 'DM_DAM', 'BST_06', 1090000, 72, 299000, 267, 'Lụa Satin nhập khẩu', 'Bề mặt lụa mịn bắt sáng nhẹ, dây vai mảnh điều chỉnh linh hoạt và đường xẻ tà quyến rũ.'],
  ['DG08', 'Váy body cổ vuông tay dài tôn dáng', 'DM_VAYBODY', 'BST_05', 895000, 68, 289000, 274, 'Umi Hàn dày mịn', 'Cổ vuông khoe xương quai xanh tinh tế, đường chiết ly eo giúp tổng thể gọn gàng thanh thoát.'],
  ['DG09', 'Chân váy xếp ly midi tơ mềm dập nhiệt', 'DM_CHANVAY', 'BST_01', 720000, 65, 249000, 253, 'Tơ voan dập ly', 'Nếp ly sắc nét giữ phom lâu dài, dễ phối cùng áo kiểu hoặc áo blazer công sở.'],
  ['DG10', 'Váy ngắn dạ tweed viền chỉ nổi sang chảnh', 'DM_VAYNGAN', 'BST_04', 945000, 60, 379000, 291, 'Dạ Tweed dệt ánh kim', 'Phom ngắn trên gối hiện đại, hai túi nắp giả kèm cúc kim loại tạo điểm nhấn tiểu thư.'],
  ['DG11', 'Quần âu ống rộng cạp cao ly trước', 'DM_QUAN', 'BST_01', 695000, 55, 315000, 248, 'Tuytsi ít nhăn', 'Cạp cao hack dáng cực đỉnh, ống suông mềm rủ che khuyết điểm chân hoàn hảo.'],
  ['DG12', 'Áo Blazer dáng ngắn cổ vest hai khuy', 'DM_AOKHOAC', 'BST_04', 1190000, 50, 595000, 312, 'Tuytsi 2 lớp', 'Cầu vai dựng sắc nét, lớp lót lụa thoáng nhẹ giúp nàng nâng tầm mọi set đồ công sở.'],
];

(async () => {
  const files = fs.existsSync(IMG_DIR)
    ? fs.readdirSync(IMG_DIR).filter((f) => /\.(jpg|jpeg|png|webp)$/i.test(f) && !f.startsWith('hero_'))
    : [];

  const pickByPrefix = (prefix, idx) => {
    const matched = files.filter((f) => f.startsWith(prefix));
    const pool = matched.length ? matched : files;
    return pool.length ? `/images/${pool[idx % pool.length]}` : '/images/dam_01.jpg';
  };

  const prefixMap = {
    DM_DAM: 'dam_',
    DM_VAYBODY: 'body_',
    DM_VAYNGAN: 'ngan_',
    DM_AO: 'ao_',
    DM_QUAN: 'quan_',
    DM_CHANVAY: 'cv_',
    DM_AOKHOAC: 'khoac_',
  };

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'jm_fashion',
    ...(process.env.DB_SSL === 'true' ? { ssl: { rejectUnauthorized: false } } : {}),
  });

  let added = 0;
  for (let i = 0; i < saleItems.length; i++) {
    const [maSP, tenSP, maDM, maBST, giaGoc, giam, giaBan, daBan, chatLieu, moTa] = saleItems[i];
    const pf = prefixMap[maDM] || 'dam_';
    const anhChinh = pickByPrefix(pf, i + 2);
    const anhPhu = pickByPrefix(pf, i + 4);

    const [res] = await conn.query(
      `INSERT IGNORE INTO SANPHAM
       (MaSP, TenSP, MaDM, MaBST, GiaGoc, PhanTramGiam, GiaBan, DaBan, LaBanChay, LaHangMoi, ChatLieu, MoTa, AnhChinh, AnhPhu)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?, ?, ?)`,
      [maSP, tenSP, maDM, maBST, giaGoc, giam, giaBan, daBan, chatLieu, moTa, anhChinh, anhPhu]
    );
    if (res.affectedRows > 0) added++;

    const [[{ cnt }]] = await conn.query('SELECT COUNT(*) AS cnt FROM BIENTHE WHERE MaSP = ?', [maSP]);
    if (cnt === 0) {
      await conn.query(
        'INSERT INTO BIENTHE (MaSP, MauSac, MaMauHex, KichThuoc, SoLuongTon) VALUES ?',
        [[
          [maSP, 'Kem Be', '#E8DFD3', 'S', 18],
          [maSP, 'Kem Be', '#E8DFD3', 'M', 22],
          [maSP, 'Đen Than', '#1C1C1C', 'M', 20],
          [maSP, 'Đen Than', '#1C1C1C', 'L', 16],
        ]]
      );
    }
  }

  const [[{ totalSale }]] = await conn.query('SELECT COUNT(*) AS totalSale FROM SANPHAM WHERE PhanTramGiam > 0');
  console.log(`HOAN TAT! Da bo sung ${added} san pham Sale moi. Tong san pham dang giam gia: ${totalSale}`);
  await conn.end();
})().catch((err) => {
  console.error('LOI BO SUNG SALE:', err.message);
  process.exit(1);
});