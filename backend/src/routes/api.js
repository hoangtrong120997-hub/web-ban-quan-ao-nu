const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

// === N2S_RAM_CACHE: Tăng tốc API đọc sản phẩm & album (giảm 95% độ trễ MySQL Aiven) ===
const apiRamCache = new Map();
const RAM_CACHE_TTL = 60 * 1000;
const CACHEABLE_PATHS = /^\/(storefront|albums(\/[^/?]+)?|products\/[^/?]+)$/;

router.use((req, res, next) => {
  if (req.method !== 'GET') {
    if ((req.path.startsWith('/admin/products') || req.path.startsWith('/admin/categories') || req.path.startsWith('/admin/imports'))) apiRamCache.clear();
    return next();
  }
  if (!CACHEABLE_PATHS.test(req.path)) return next();

  const key = req.originalUrl;
  const hit = apiRamCache.get(key);
  if (hit && Date.now() - hit.ts < RAM_CACHE_TTL) {
    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    res.set('X-Cache', 'HIT');
    return res.json(hit.data);
  }

  const origJson = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode >= 200 && res.statusCode < 300) {
      apiRamCache.set(key, { ts: Date.now(), data: body });
      res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
      res.set('X-Cache', 'MISS');
    }
    return origJson(body);
  };
  next();
});
// === END N2S_RAM_CACHE ===

// Dữ liệu tổng hợp cho trang chủ GIANG’S CLOSET
router.get('/storefront', async (req, res, next) => {
  try {
    const [categories] = await pool.query('SELECT * FROM DANHMUC WHERE IFNULL(TrangThai, 1) = 1 ORDER BY ThuTu ASC');
    const [collections] = await pool.query('SELECT * FROM BOSUUTAP ORDER BY ThuTu ASC');
    const [products] = await pool.query(`
      SELECT sp.*, dm.TenDM, dm.Slug AS DanhMucSlug, bst.TenBST
      FROM SANPHAM sp
      JOIN DANHMUC dm ON sp.MaDM = dm.MaDM
      LEFT JOIN BOSUUTAP bst ON sp.MaBST = bst.MaBST
      WHERE IFNULL(sp.TrangThai, 1) = 1 AND IFNULL(dm.TrangThai, 1) = 1
      ORDER BY sp.LaBanChay DESC, sp.DaBan DESC, sp.MaSP ASC
    `);
    res.json({ categories, collections, products });
  } catch (err) {
    next(err);
  }
});

// Chi tiết sản phẩm kèm biến thể Màu/Size và sản phẩm gợi ý
router.get('/products/:maSP', async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT sp.*, dm.TenDM, dm.Slug AS DanhMucSlug, bst.TenBST
      FROM SANPHAM sp
      JOIN DANHMUC dm ON sp.MaDM = dm.MaDM
      LEFT JOIN BOSUUTAP bst ON sp.MaBST = bst.MaBST
      WHERE sp.MaSP = ?
    `, [req.params.maSP]);
    if (!rows.length) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });

    const [variants] = await pool.query(
      'SELECT * FROM BIENTHE WHERE MaSP = ? ORDER BY MaBT ASC',
      [req.params.maSP]
    );
    const [related] = await pool.query(
      'SELECT * FROM SANPHAM WHERE MaDM = ? AND MaSP <> ? ORDER BY DaBan DESC LIMIT 4',
      [rows[0].MaDM, req.params.maSP]
    );
    res.json({ product: rows[0], variants, related });
  } catch (err) {
    next(err);
  }
});

// Đặt hàng (COD hoặc VietQR)
router.post('/orders', async (req, res, next) => {
  const { hoTen, soDienThoai, email, diaChi, ghiChu, phuongThucTT, items } = req.body || {};
  const cleanName = String(hoTen || '').trim();
  const cleanPhone = String(soDienThoai || '').replace(/\s+/g, '');
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanAddr = String(diaChi || '').trim();

  if (!cleanName) {
    return res.status(400).json({ message: 'Vui lòng nhập họ và tên người nhận' });
  }
  if (!/^0\d{9,10}$/.test(cleanPhone)) {
    return res.status(400).json({ message: 'Số điện thoại bắt buộc bắt đầu bằng số 0 và gồm 10–11 chữ số' });
  }
  if (!/^[a-z0-9._%+-]+@gmail\.com$/i.test(cleanEmail)) {
    return res.status(400).json({ message: 'Email bắt buộc phải có đuôi @gmail.com' });
  }
  if (!cleanAddr) {
    return res.status(400).json({ message: 'Vui lòng nhập địa chỉ giao hàng' });
  }
  if (!Array.isArray(items) || !items.length) {
    return res.status(400).json({ message: 'Giỏ hàng đang trống' });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    let tongTien = 0;
    const verifiedItems = [];

    for (const item of items) {
      const qty = Math.max(1, Number(item.soLuong) || 1);
      const [spRows] = await conn.query(
        'SELECT MaSP, TenSP, AnhChinh, GiaBan FROM SANPHAM WHERE MaSP = ?',
        [item.maSP]
      );
      if (!spRows.length) throw new Error(`Sản phẩm ${item.maSP} không tồn tại`);
      const sp = spRows[0];
      tongTien += Number(sp.GiaBan) * qty;
      verifiedItems.push({
        maSP: sp.MaSP,
        tenSP: sp.TenSP,
        anhChinh: sp.AnhChinh,
        mauSac: item.mauSac || 'Mặc định',
        kichThuoc: item.kichThuoc || 'M',
        donGia: Number(sp.GiaBan),
        soLuong: qty,
      });
    }

    const maDH = 'N2S' + Date.now().toString().slice(-8);
    const pt = phuongThucTT === 'QR' ? 'QR' : 'COD';

    await conn.query(
      `INSERT INTO DONHANG (MaDH, HoTenNguoiNhan, SoDienThoai, Email, DiaChiGiaoHang, GhiChu, PhuongThucTT, TrangThaiTT, TrangThaiDH, TongTien)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'ChuaThanhToan', 'ChoXacNhan', ?)`,
      [maDH, cleanName, cleanPhone, cleanEmail, cleanAddr, String(ghiChu || '').trim(), pt, tongTien]
    );

    for (const it of verifiedItems) {
      await conn.query(
        `INSERT INTO CHITIETDONHANG (MaDH, MaSP, TenSP, AnhChinh, MauSac, KichThuoc, DonGia, SoLuong)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [maDH, it.maSP, it.tenSP, it.anhChinh, it.mauSac, it.kichThuoc, it.donGia, it.soLuong]
      );
      await conn.query('UPDATE SANPHAM SET DaBan = DaBan + ? WHERE MaSP = ?', [it.soLuong, it.maSP]);
      await conn.query(
        'UPDATE BIENTHE SET SoLuongTon = GREATEST(0, SoLuongTon - ?) WHERE MaSP = ? AND MauSac = ? AND KichThuoc = ?',
        [it.soLuong, it.maSP, it.mauSac, it.kichThuoc]
      );
    }

    await conn.commit();

    const productCodes = verifiedItems.map((it) => `${it.maSP}x${it.soLuong}`);
    const transferContent = `${maDH} ${productCodes.join(' ')}`.slice(0, 50);
    const qrUrl = pt === 'QR'
      ? `https://img.vietqr.io/image/MB-14082007888111-compact2.png?amount=${tongTien}&addInfo=${encodeURIComponent(transferContent)}&accountName=${encodeURIComponent('NGUYEN HOANG TRONG')}`
      : null;

    res.status(201).json({
      ok: true,
      maDH,
      tongTien,
      phuongThucTT: pt,
      productCodes,
      transferContent,
      qrUrl,
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});
// Tra cứu đơn hàng theo Mã đơn hoặc SĐT
router.get('/orders/lookup', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) return res.status(400).json({ message: 'Nhập mã đơn hàng hoặc số điện thoại' });
    const [orders] = await pool.query(
      'SELECT * FROM DONHANG WHERE MaDH = ? OR SoDienThoai = ? ORDER BY NgayDat DESC LIMIT 10',
      [q, q]
    );
    for (const ord of orders) {
      const [items] = await pool.query('SELECT * FROM CHITIETDONHANG WHERE MaDH = ?', [ord.MaDH]);
      ord.items = items;
    }
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

// Đăng ký nhận ưu đãi qua Email
router.post('/newsletter', async (req, res, next) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: 'Địa chỉ email không hợp lệ' });
    }
    await pool.query('INSERT IGNORE INTO DANGKY_UUDAI (Email) VALUES (?)', [email]);
    res.json({ ok: true, message: 'Đăng ký nhận ưu đãi từ GIANG’S CLOSET thành công!' });
  } catch (err) {
    next(err);
  }
});

// Đăng nhập tài khoản / Quản trị (hỗ trợ Tên đăng nhập, Email hoặc SĐT)
router.post('/auth/login', async (req, res, next) => {
  try {
    const { tenDangNhap, matKhau } = req.body || {};
    const identifier = String(tenDangNhap || '').trim();
    if (!identifier || !matKhau) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ SĐT/Email và mật khẩu' });
    }
    const [rows] = await pool.query(
      'SELECT * FROM TAIKHOAN WHERE TenDangNhap = ? OR Email = ? OR SoDienThoai = ? LIMIT 1',
      [identifier, identifier.toLowerCase(), identifier.replace(/\s+/g, '')]
    );
    if (!rows.length) return res.status(401).json({ message: 'Sai tài khoản hoặc mật khẩu' });

    const user = rows[0];
    const ok = await bcrypt.compare(matKhau, user.MatKhau);
    if (!ok) return res.status(401).json({ message: 'Sai tài khoản hoặc mật khẩu' });

    const token = jwt.sign(
      { maTK: user.MaTK, tenDangNhap: user.TenDangNhap, hoTen: user.HoTen, vaiTro: user.VaiTro },
      process.env.JWT_SECRET || 'jm_fashion_secret_2026',
      { expiresIn: process.env.JWT_EXPIRES || '7d' }
    );
    res.json({
      token,
      user: {
        maTK: user.MaTK,
        tenDangNhap: user.TenDangNhap,
        hoTen: user.HoTen,
        email: user.Email,
        soDienThoai: user.SoDienThoai,
        vaiTro: user.VaiTro,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Đăng ký tài khoản khách hàng mới
router.post('/auth/register', async (req, res, next) => {
  try {
    const { soDienThoai, email, hoTen, matKhau } = req.body || {};
    const cleanPhone = String(soDienThoai || '').replace(/\s+/g, '');
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanName = String(hoTen || '').trim();
    const cleanPass = String(matKhau || '');

    if (!/^0\d{9,10}$/.test(cleanPhone)) {
      return res.status(400).json({ message: 'Số điện thoại bắt buộc bắt đầu bằng số 0 (10–11 chữ số)' });
    }
    if (!/^[a-z0-9._%+-]+@gmail\.com$/i.test(cleanEmail)) {
      return res.status(400).json({ message: 'Email bắt buộc phải có đuôi @gmail.com' });
    }
    if (!cleanName) {
      return res.status(400).json({ message: 'Vui lòng nhập họ và tên' });
    }
    if (cleanPass.length < 6) {
      return res.status(400).json({ message: 'Mật khẩu phải có ít nhất 6 ký tự' });
    }

    const [exists] = await pool.query(
      'SELECT MaTK FROM TAIKHOAN WHERE TenDangNhap = ? OR Email = ? OR SoDienThoai = ? LIMIT 1',
      [cleanEmail, cleanEmail, cleanPhone]
    );
    if (exists.length) {
      return res.status(409).json({ message: 'Email hoặc số điện thoại này đã được đăng ký' });
    }

    const hash = await bcrypt.hash(cleanPass, 10);
    const [result] = await pool.query(
      `INSERT INTO TAIKHOAN (TenDangNhap, MatKhau, HoTen, Email, SoDienThoai, VaiTro)
       VALUES (?, ?, ?, ?, ?, 'customer')`,
      [cleanEmail, hash, cleanName, cleanEmail, cleanPhone]
    );

    const user = {
      maTK: result.insertId,
      tenDangNhap: cleanEmail,
      hoTen: cleanName,
      email: cleanEmail,
      soDienThoai: cleanPhone,
      vaiTro: 'customer',
    };
    const token = jwt.sign(
      { maTK: user.maTK, tenDangNhap: user.tenDangNhap, hoTen: user.hoTen, vaiTro: user.vaiTro },
      process.env.JWT_SECRET || 'jm_fashion_secret_2026',
      { expiresIn: process.env.JWT_EXPIRES || '7d' }
    );

    res.status(201).json({ ok: true, message: 'Tạo tài khoản thành công! Bạn nhận được mã giảm 10%: NHOM2NEW10', token, user });
  } catch (err) {
    next(err);
  }
});
// ==================== ADMIN APIs ====================
router.get('/admin/stats', requireAdmin, async (req, res, next) => {
  try {
    const [[rev]] = await pool.query(
      "SELECT COALESCE(SUM(TongTien),0) AS doanhThu, COUNT(*) AS tongDon FROM DONHANG WHERE TrangThaiDH <> 'DaHuy'"
    );
    const [[sp]] = await pool.query('SELECT COUNT(*) AS tongSP FROM SANPHAM');
    const [[sub]] = await pool.query('SELECT COUNT(*) AS tongEmail FROM DANGKY_UUDAI');
    const [recentOrders] = await pool.query('SELECT * FROM DONHANG ORDER BY NgayDat DESC LIMIT 10');
    res.json({
      doanhThu: Number(rev.doanhThu),
      tongDon: Number(rev.tongDon),
      tongSP: Number(sp.tongSP),
      tongEmail: Number(sub.tongEmail),
      recentOrders,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/orders', requireAdmin, async (req, res, next) => {
  try {
    const [orders] = await pool.query('SELECT * FROM DONHANG ORDER BY NgayDat DESC');
    for (const ord of orders) {
      const [items] = await pool.query('SELECT * FROM CHITIETDONHANG WHERE MaDH = ?', [ord.MaDH]);
      ord.items = items;
    }
    res.json({ orders });
  } catch (err) {
    next(err);
  }
});

router.patch('/admin/orders/:maDH', requireAdmin, async (req, res, next) => {
  try {
    const { trangThaiDH, trangThaiTT } = req.body || {};
    await pool.query(
      'UPDATE DONHANG SET TrangThaiDH = COALESCE(?, TrangThaiDH), TrangThaiTT = COALESCE(?, TrangThaiTT) WHERE MaDH = ?',
      [trangThaiDH || null, trangThaiTT || null, req.params.maDH]
    );
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/admin/products', requireAdmin, async (req, res, next) => {
  try {
    const { maSP, tenSP, maDM, giaGoc, phanTramGiam, chatLieu, moTa, anhChinh, anhPhu } = req.body || {};
    if (!tenSP || !maDM || !giaGoc) {
      return res.status(400).json({ message: 'Thiếu tên sản phẩm, danh mục hoặc giá gốc' });
    }
    const code = (maSP || 'N2_' + Date.now().toString().slice(-5)).trim().toUpperCase();
    const gGoc = Number(giaGoc);
    const giam = Math.min(90, Math.max(0, Number(phanTramGiam) || 0));
    const giaBan = Math.round((gGoc * (100 - giam)) / 100 / 1000) * 1000;

    await pool.query(
      `INSERT INTO SANPHAM (MaSP, TenSP, MaDM, GiaGoc, PhanTramGiam, GiaBan, DaBan, LaBanChay, LaHangMoi, ChatLieu, MoTa, AnhChinh, AnhPhu)
       VALUES (?, ?, ?, ?, ?, ?, 0, 0, 1, ?, ?, ?, ?)`,
      [code, tenSP.trim(), maDM, gGoc, giam, giaBan, chatLieu || 'Cao cấp', moTa || '', anhChinh || '', anhPhu || anhChinh || '']
    );
    await pool.query(
      'INSERT INTO BIENTHE (MaSP, MauSac, MaMauHex, KichThuoc, SoLuongTon) VALUES ?',
      [[
        [code, 'Kem Be', '#E8DFD3', 'S', 20],
        [code, 'Kem Be', '#E8DFD3', 'M', 20],
        [code, 'Đen Than', '#1C1C1C', 'M', 20],
        [code, 'Đen Than', '#1C1C1C', 'L', 20],
      ]]
    );
    res.status(201).json({ ok: true, maSP: code });
  } catch (err) {
    next(err);
  }
});

router.put('/admin/products/:maSP', requireAdmin, async (req, res, next) => {
  try {
    const { tenSP, maDM, giaGoc, phanTramGiam, chatLieu, moTa, anhChinh } = req.body || {};
    const gGoc = Number(giaGoc);
    const giam = Math.min(90, Math.max(0, Number(phanTramGiam) || 0));
    const giaBan = Math.round((gGoc * (100 - giam)) / 100 / 1000) * 1000;
    await pool.query(
      `UPDATE SANPHAM SET TenSP=?, MaDM=?, GiaGoc=?, PhanTramGiam=?, GiaBan=?, ChatLieu=?, MoTa=?, AnhChinh=? WHERE MaSP=?`,
      [tenSP, maDM, gGoc, giam, giaBan, chatLieu || '', moTa || '', anhChinh || '', req.params.maSP]
    );
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/admin/products/:maSP', requireAdmin, async (req, res, next) => {
  try {
    await pool.query('DELETE FROM SANPHAM WHERE MaSP = ?', [req.params.maSP]);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/customers', requireAdmin, async (req, res, next) => {
  try {
    const [accounts] = await pool.query(
      'SELECT MaTK, TenDangNhap, HoTen, Email, SoDienThoai, VaiTro, NgayTao FROM TAIKHOAN ORDER BY NgayTao DESC'
    );
    const [subscribers] = await pool.query(
      'SELECT Id, Email, NgayDangKy FROM DANGKY_UUDAI ORDER BY NgayDangKy DESC'
    );
    res.json({ accounts, subscribers });
  } catch (err) {
    next(err);
  }
});

// ==================== HOÀN HÀNG / ĐỔI TRẢ ====================
router.post('/returns', async (req, res, next) => {
  try {
    const {
      maDH, soDienThoai, loaiYeuCau, lyDo, moTaChiTiet,
      nganHangHoan, soTaiKhoanHoan, chuTaiKhoanHoan,
    } = req.body || {};

    const cleanMaDH = String(maDH || '').trim().toUpperCase();
    const cleanPhone = String(soDienThoai || '').replace(/\s+/g, '');
    const cleanType = ['HoanTien', 'DoiSize', 'DoiSanPham'].includes(loaiYeuCau) ? loaiYeuCau : 'HoanTien';
    const cleanReason = String(lyDo || '').trim();

    if (!cleanMaDH) return res.status(400).json({ message: 'Vui lòng nhập mã đơn hàng' });
    if (!/^0\d{9,10}$/.test(cleanPhone)) {
      return res.status(400).json({ message: 'Số điện thoại bắt buộc bắt đầu bằng số 0 (10–11 chữ số)' });
    }
    if (!cleanReason) return res.status(400).json({ message: 'Vui lòng chọn lý do hoàn hàng' });

    if (cleanType === 'HoanTien') {
      if (!String(nganHangHoan || '').trim() || !String(soTaiKhoanHoan || '').trim() || !String(chuTaiKhoanHoan || '').trim()) {
        return res.status(400).json({ message: 'Vui lòng nhập đủ tên ngân hàng, số tài khoản và chủ tài khoản để nhận tiền hoàn' });
      }
    }

    const [orders] = await pool.query('SELECT * FROM DONHANG WHERE UPPER(MaDH) = ? LIMIT 1', [cleanMaDH]);
    if (!orders.length) {
      return res.status(404).json({ message: `Không tìm thấy đơn hàng #${cleanMaDH}` });
    }
    const order = orders[0];
    if (String(order.SoDienThoai || '').replace(/\s+/g, '') !== cleanPhone) {
      return res.status(403).json({ message: 'Số điện thoại không khớp với số đã dùng khi đặt đơn hàng này' });
    }
    if (order.TrangThaiDH === 'DaHuy') {
      return res.status(400).json({ message: 'Đơn hàng này đã bị hủy nên không thể tạo yêu cầu hoàn hàng' });
    }

    const [existing] = await pool.query(
      "SELECT MaYC FROM HOANHANG WHERE MaDH = ? AND TrangThai IN ('ChoDuyet', 'DaDuyet') LIMIT 1",
      [order.MaDH]
    );
    if (existing.length) {
      return res.status(409).json({
        message: `Đơn #${order.MaDH} đã có yêu cầu hoàn hàng (${existing[0].MaYC}) đang được xử lý`,
      });
    }

    const maYC = 'HH' + Date.now().toString().slice(-8);
    await pool.query(
      `INSERT INTO HOANHANG
       (MaYC, MaDH, HoTen, SoDienThoai, LoaiYeuCau, LyDo, MoTaChiTiet, NganHangHoan, SoTaiKhoanHoan, ChuTaiKhoanHoan, SoTienHoan, TrangThai)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ChoDuyet')`,
      [
        maYC,
        order.MaDH,
        order.HoTenNguoiNhan,
        cleanPhone,
        cleanType,
        cleanReason,
        String(moTaChiTiet || '').trim(),
        cleanType === 'HoanTien' ? String(nganHangHoan || '').trim() : '',
        cleanType === 'HoanTien' ? String(soTaiKhoanHoan || '').trim() : '',
        cleanType === 'HoanTien' ? String(chuTaiKhoanHoan || '').trim().toUpperCase() : '',
        Number(order.TongTien) || 0,
      ]
    );

    res.status(201).json({
      ok: true,
      maYC,
      maDH: order.MaDH,
      soTienHoan: Number(order.TongTien) || 0,
      message: `Đã gửi yêu cầu hoàn hàng #${maYC} thành công! GIANG’S CLOSET sẽ liên hệ xác nhận trong 24h.`,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/returns/lookup', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) return res.status(400).json({ message: 'Nhập mã yêu cầu, mã đơn hàng hoặc số điện thoại' });
    const [rows] = await pool.query(
      `SELECT hh.*, dh.TrangThaiDH, dh.TongTien
       FROM HOANHANG hh
       JOIN DONHANG dh ON hh.MaDH = dh.MaDH
       WHERE hh.MaYC = ? OR hh.MaDH = ? OR hh.SoDienThoai = ?
       ORDER BY hh.NgayTao DESC LIMIT 15`,
      [q, q, q]
    );
    for (const r of rows) {
      const [items] = await pool.query('SELECT MaSP, TenSP, MauSac, KichThuoc, SoLuong FROM CHITIETDONHANG WHERE MaDH = ?', [r.MaDH]);
      r.items = items;
    }
    res.json({ returns: rows });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/returns', requireAdmin, async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT hh.*, dh.TrangThaiDH, dh.PhuongThucTT, dh.DiaChiGiaoHang
      FROM HOANHANG hh
      JOIN DONHANG dh ON hh.MaDH = dh.MaDH
      ORDER BY FIELD(hh.TrangThai, 'ChoDuyet', 'DaDuyet', 'DaHoanThanh', 'TuChoi'), hh.NgayTao DESC
    `);
    for (const r of rows) {
      const [items] = await pool.query('SELECT MaSP, TenSP, MauSac, KichThuoc, SoLuong, DonGia FROM CHITIETDONHANG WHERE MaDH = ?', [r.MaDH]);
      r.items = items;
    }
    res.json({ returns: rows });
  } catch (err) {
    next(err);
  }
});

router.patch('/admin/returns/:maYC', requireAdmin, async (req, res, next) => {
  try {
    const { trangThai, phanHoiAdmin } = req.body || {};
    const validStatuses = ['ChoDuyet', 'DaDuyet', 'DaHoanThanh', 'TuChoi'];
    const nextStatus = validStatuses.includes(trangThai) ? trangThai : null;
    await pool.query(
      `UPDATE HOANHANG
       SET TrangThai = COALESCE(?, TrangThai),
           PhanHoiAdmin = COALESCE(?, PhanHoiAdmin)
       WHERE MaYC = ?`,
      [nextStatus, phanHoiAdmin !== undefined ? String(phanHoiAdmin).trim() : null, req.params.maYC]
    );
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ==================== ALBUM / BỘ SƯU TẬP ====================
router.get('/albums', async (req, res, next) => {
  try {
    const [albums] = await pool.query('SELECT * FROM BOSUUTAP ORDER BY ThuTu ASC');
    res.json({ albums });
  } catch (err) {
    next(err);
  }
});

router.get('/albums/:maBST', async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM BOSUUTAP WHERE MaBST = ? LIMIT 1', [req.params.maBST]);
    if (!rows.length) return res.status(404).json({ message: 'Không tìm thấy bộ sưu tập này' });
    const album = rows[0];
    let gallery = [];
    try { gallery = JSON.parse(album.AnhGallery || '[]'); } catch { gallery = []; }

    let [products] = await pool.query(`
      SELECT sp.*, dm.TenDM, dm.Slug AS DanhMucSlug
      FROM SANPHAM sp
      JOIN DANHMUC dm ON sp.MaDM = dm.MaDM
      WHERE sp.MaBST = ?
      ORDER BY sp.LaHangMoi DESC, sp.DaBan DESC
    `, [album.MaBST]);

    if (products.length < 4) {
      const [extra] = await pool.query(`
        SELECT sp.*, dm.TenDM, dm.Slug AS DanhMucSlug
        FROM SANPHAM sp
        JOIN DANHMUC dm ON sp.MaDM = dm.MaDM
        WHERE sp.MaBST IS NULL OR sp.MaBST <> ?
        ORDER BY sp.DaBan DESC LIMIT ?
      `, [album.MaBST, 4 - products.length]);
      products = [...products, ...extra];
    }

    const [otherAlbums] = await pool.query(
      'SELECT MaBST, TenBST, MoTaNgan, AnhBanner, NgayDang FROM BOSUUTAP WHERE MaBST <> ? ORDER BY ThuTu ASC',
      [album.MaBST]
    );

    res.json({ album: { ...album, gallery }, products, otherAlbums });
  } catch (err) {
    next(err);
  }
});

module.exports = router;