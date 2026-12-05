const express = require('express');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

const router = express.Router();

function resolveJwtSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  try {
    const authSrc = fs.readFileSync(path.join(__dirname, '../middleware/auth.js'), 'utf8');
    const m = authSrc.match(/JWT_SECRET\s*\|\|\s*['"]([^'"]+)['"]/);
    if (m) return m[1];
  } catch {}
  return 'nhom2_store_secret_key';
}
const JWT_SECRET = resolveJwtSecret();

const STAFF_ROLES = new Set(['ADMIN', 'NHAN_VIEN_BAN_HANG', 'NHAN_VIEN_KHO']);
const ALL_PERMS = [
  'SAN_PHAM', 'DANH_MUC', 'NHAP_HANG', 'KHO',
  'DON_HANG', 'HOA_DON', 'THANH_TOAN', 'VAN_CHUYEN',
  'DOI_TRA', 'KHACH_HANG', 'NHAN_VIEN', 'PHAN_QUYEN', 'THONG_KE'
];

function normRole(role) {
  return String(role || '').trim().toUpperCase();
}

async function isAutoIncrement(table, col) {
  const [rows] = await pool.query(`SHOW COLUMNS FROM \`${table}\` LIKE ?`, [col]);
  return rows.length > 0 && /auto_increment/i.test(rows[0].Extra || '');
}

async function getRolePermissions(roleKey) {
  const r = normRole(roleKey);
  if (r === 'ADMIN') return [...ALL_PERMS];
  const [rows] = await pool.query('SELECT MaQuyen FROM PHANQUYEN WHERE VaiTro = ?', [r]);
  return rows.map((x) => x.MaQuyen);
}

// Kiem tra tai khoan bi khoa truoc khi cho dang nhap (UC07)
router.post('/auth/login', async (req, res, next) => {
  try {
    const loginId = String(req.body.tenDangNhap || req.body.username || req.body.email || '').trim();
    if (loginId) {
      const [rows] = await pool.query(
        'SELECT TrangThai FROM TAIKHOAN WHERE TenDangNhap = ? OR Email = ? LIMIT 1',
        [loginId, loginId]
      );
      if (rows.length && Number(rows[0].TrangThai) === 0) {
        return res.status(403).json({ message: 'Tài khoản đã bị khóa. Vui lòng liên hệ Quản trị viên.' });
      }
    }
    next();
  } catch (err) {
    next(err);
  }
});

// Middleware xac thuc + phan quyen RBAC (Bang 2.2)
function requirePerm(permCode = null) {
  return async (req, res, next) => {
    try {
      const auth = req.headers.authorization || '';
      const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
      if (!token) return res.status(401).json({ message: 'Vui lòng đăng nhập quản trị' });

      let decoded;
      try {
        decoded = jwt.verify(token, JWT_SECRET);
      } catch {
        return res.status(401).json({ message: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn' });
      }

      const id = decoded.maTK || decoded.MaTK || decoded.id;
      const uname = decoded.tenDangNhap || decoded.TenDangNhap || decoded.username;
      let rows = [];
      if (id) {
        [rows] = await pool.query('SELECT * FROM TAIKHOAN WHERE MaTK = ? LIMIT 1', [id]);
      } else if (uname) {
        [rows] = await pool.query('SELECT * FROM TAIKHOAN WHERE TenDangNhap = ? LIMIT 1', [uname]);
      }
      if (!rows.length) return res.status(401).json({ message: 'Không tìm thấy tài khoản' });

      const acc = rows[0];
      if (Number(acc.TrangThai ?? 1) === 0) {
        return res.status(403).json({ message: 'Tài khoản đã bị khóa' });
      }

      const roleUpper = normRole(acc.VaiTro);
      if (!STAFF_ROLES.has(roleUpper)) {
        return res.status(403).json({ message: 'Tài khoản không có quyền truy cập khu vực quản trị' });
      }

      const perms = await getRolePermissions(roleUpper);
      if (permCode && !perms.includes(permCode)) {
        return res.status(403).json({ message: `Vai trò ${roleUpper} không có quyền ${permCode}` });
      }

      req.staff = {
        maTK: acc.MaTK,
        tenDangNhap: acc.TenDangNhap,
        hoTen: acc.HoTen || acc.TenDangNhap,
        vaiTro: acc.VaiTro,
        roleUpper,
        permissions: perms
      };
      next();
    } catch (err) {
      next(err);
    }
  };
}

// Middleware xac thuc khach hang da dang nhap
async function requireCustomer(req, res, next) {
  try {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    if (!token) return res.status(401).json({ message: 'Vui lòng đăng nhập' });
    const decoded = jwt.verify(token, JWT_SECRET);
    const id = decoded.maTK || decoded.MaTK || decoded.id;
    const uname = decoded.tenDangNhap || decoded.TenDangNhap || decoded.username;
    let rows = [];
    if (id) {
      [rows] = await pool.query('SELECT * FROM TAIKHOAN WHERE MaTK = ? LIMIT 1', [id]);
    } else if (uname) {
      [rows] = await pool.query('SELECT * FROM TAIKHOAN WHERE TenDangNhap = ? LIMIT 1', [uname]);
    }
    if (!rows.length || Number(rows[0].TrangThai ?? 1) === 0) {
      return res.status(403).json({ message: 'Tài khoản không hợp lệ hoặc đã bị khóa' });
    }
    req.customer = rows[0];
    next();
  } catch {
    res.status(401).json({ message: 'Phiên đăng nhập hết hạn' });
  }
}

// Helper: Tim bien the phu hop va cap nhat ton kho + ghi LICHSUKHO trong cung Transaction
async function adjustStockTx(conn, { maBT, maSP, mauSac, kichThuoc, delta, loaiGiaoDich, maThamChieu, nguoiThucHien, ghiChu }) {
  let rows = [];
  if (maBT) {
    [rows] = await conn.query(
      'SELECT bt.*, sp.TenSP FROM BIENTHE bt LEFT JOIN SANPHAM sp ON bt.MaSP = sp.MaSP WHERE bt.MaBT = ? FOR UPDATE',
      [maBT]
    );
  } else {
    [rows] = await conn.query(
      'SELECT bt.*, sp.TenSP FROM BIENTHE bt LEFT JOIN SANPHAM sp ON bt.MaSP = sp.MaSP WHERE bt.MaSP = ? AND bt.MauSac = ? AND bt.KichThuoc = ? LIMIT 1 FOR UPDATE',
      [maSP, mauSac || '', kichThuoc || '']
    );
    if (!rows.length && maSP) {
      [rows] = await conn.query(
        'SELECT bt.*, sp.TenSP FROM BIENTHE bt LEFT JOIN SANPHAM sp ON bt.MaSP = sp.MaSP WHERE bt.MaSP = ? ORDER BY bt.MaBT ASC LIMIT 1 FOR UPDATE',
        [maSP]
      );
    }
  }
  if (!rows.length) return null;

  const bt = rows[0];
  const tonTruoc = Number(bt.SoLuongTon || 0);
  const tonSau = tonTruoc + Number(delta);
  if (tonSau < 0) {
    throw new Error(`Biến thể ${bt.TenSP || bt.MaSP} (${bt.MauSac} - ${bt.KichThuoc}) không đủ tồn kho (còn ${tonTruoc}, cần ${Math.abs(delta)})`);
  }

  await conn.query('UPDATE BIENTHE SET SoLuongTon = ? WHERE MaBT = ?', [tonSau, bt.MaBT]);
  await conn.query(
    `INSERT INTO LICHSUKHO (MaBT, MaSP, TenSP, BienTheLabel, LoaiGiaoDich, MaThamChieu, SoLuongThayDoi, TonTruoc, TonSau, NguoiThucHien, GhiChu)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      bt.MaBT,
      bt.MaSP,
      bt.TenSP || bt.MaSP,
      `${bt.MauSac || '-'} / ${bt.KichThuoc || '-'}`,
      loaiGiaoDich,
      String(maThamChieu || ''),
      Number(delta),
      tonTruoc,
      tonSau,
      nguoiThucHien || 'Hệ thống',
      ghiChu || ''
    ]
  );
  return { maBT: bt.MaBT, tonTruoc, tonSau };
}

// ============================================================
// 0. THONG TIN PHIEN ADMIN & XOA MEM SAN PHAM (UC07, UC09)
// ============================================================
router.get('/admin/me', requirePerm(), (req, res) => {
  res.json(req.staff);
});

// Ghi de DELETE san pham -> Xoa mem (Ngung ban, khong xoa cung du lieu lich su)
router.delete('/admin/products/:maSP', requirePerm('SAN_PHAM'), async (req, res, next) => {
  try {
    const { maSP } = req.params;
    const [sp] = await pool.query('SELECT TrangThai FROM SANPHAM WHERE MaSP = ?', [maSP]);
    if (!sp.length) return res.status(404).json({ message: 'Không tìm thấy sản phẩm' });
    const nextStatus = Number(sp[0].TrangThai ?? 1) === 1 ? 0 : 1;
    await pool.query('UPDATE SANPHAM SET TrangThai = ? WHERE MaSP = ?', [nextStatus, maSP]);
    await pool.query('UPDATE BIENTHE SET TrangThai = ? WHERE MaSP = ?', [nextStatus, maSP]);
    res.json({
      message: nextStatus === 0 ? 'Đã chuyển sản phẩm sang Ngừng bán (xóa mềm)' : 'Đã mở bán lại sản phẩm',
      trangThai: nextStatus
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// 1. QUAN LY DANH MUC (F09, UC10)
// ============================================================
router.get('/admin/categories', requirePerm('DANH_MUC'), async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT dm.*, COUNT(sp.MaSP) AS SoSanPham
      FROM DANHMUC dm
      LEFT JOIN SANPHAM sp ON sp.MaDM = dm.MaDM AND IFNULL(sp.TrangThai, 1) = 1
      GROUP BY dm.MaDM
      ORDER BY dm.ThuTu ASC, dm.MaDM ASC
    `);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/admin/categories', requirePerm('DANH_MUC'), async (req, res, next) => {
  try {
    const { maDM, tenDM, slug, moTa, anhDaiDien, thuTu } = req.body;
    if (!tenDM || !String(tenDM).trim()) return res.status(400).json({ message: 'Vui lòng nhập tên danh mục' });

    const autoSlug = (slug || tenDM)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const autoId = await isAutoIncrement('DANHMUC', 'MaDM');
    if (autoId) {
      await pool.query(
        'INSERT INTO DANHMUC (TenDM, Slug, MoTa, AnhDaiDien, ThuTu, TrangThai) VALUES (?, ?, ?, ?, ?, 1)',
        [tenDM.trim(), autoSlug, moTa || '', anhDaiDien || '', Number(thuTu || 99)]
      );
    } else {
      const code = (maDM || ('DM_' + Date.now().toString().slice(-4))).trim().toUpperCase();
      await pool.query(
        'INSERT INTO DANHMUC (MaDM, TenDM, Slug, MoTa, AnhDaiDien, ThuTu, TrangThai) VALUES (?, ?, ?, ?, ?, ?, 1)',
        [code, tenDM.trim(), autoSlug, moTa || '', anhDaiDien || '', Number(thuTu || 99)]
      );
    }
    res.status(201).json({ message: 'Đã thêm danh mục thành công' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'Mã hoặc tên danh mục đã tồn tại' });
    next(err);
  }
});

router.put('/admin/categories/:maDM', requirePerm('DANH_MUC'), async (req, res, next) => {
  try {
    const { tenDM, slug, moTa, anhDaiDien, thuTu } = req.body;
    if (!tenDM || !String(tenDM).trim()) return res.status(400).json({ message: 'Tên danh mục không được để trống' });
    await pool.query(
      'UPDATE DANHMUC SET TenDM = ?, Slug = COALESCE(NULLIF(?, ""), Slug), MoTa = ?, AnhDaiDien = COALESCE(NULLIF(?, ""), AnhDaiDien), ThuTu = ? WHERE MaDM = ?',
      [tenDM.trim(), slug || '', moTa || '', anhDaiDien || '', Number(thuTu || 0), req.params.maDM]
    );
    res.json({ message: 'Đã cập nhật danh mục' });
  } catch (err) {
    next(err);
  }
});

router.patch('/admin/categories/:maDM/status', requirePerm('DANH_MUC'), async (req, res, next) => {
  try {
    const trangThai = Number(req.body.trangThai) ? 1 : 0;
    await pool.query('UPDATE DANHMUC SET TrangThai = ? WHERE MaDM = ?', [trangThai, req.params.maDM]);
    res.json({ message: trangThai ? 'Đã kích hoạt lại danh mục' : 'Đã ngừng sử dụng danh mục' });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// 2. NHA CUNG CAP & NHAP HANG (F10, UC11, UC20)
// ============================================================
router.get('/admin/suppliers', requirePerm('NHAP_HANG'), async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT * FROM NHACUNGCAP ORDER BY NgayTao DESC');
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/admin/suppliers', requirePerm('NHAP_HANG'), async (req, res, next) => {
  try {
    const { maNCC, tenNCC, soDienThoai, email, diaChi } = req.body;
    if (!tenNCC || !String(tenNCC).trim()) return res.status(400).json({ message: 'Vui lòng nhập tên nhà cung cấp' });
    const code = (maNCC || ('NCC' + Date.now().toString().slice(-5))).trim().toUpperCase();
    await pool.query(
      'INSERT INTO NHACUNGCAP (MaNCC, TenNCC, SoDienThoai, Email, DiaChi, TrangThai) VALUES (?, ?, ?, ?, ?, 1)',
      [code, tenNCC.trim(), soDienThoai || '', email || '', diaChi || '']
    );
    res.status(201).json({ message: 'Đã thêm nhà cung cấp', maNCC: code });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'Mã nhà cung cấp đã tồn tại' });
    next(err);
  }
});

router.get('/admin/imports', requirePerm('NHAP_HANG'), async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT pn.*, ncc.TenNCC
      FROM PHIEUNHAP pn
      LEFT JOIN NHACUNGCAP ncc ON pn.MaNCC = ncc.MaNCC
      ORDER BY pn.NgayNhap DESC
      LIMIT 100
    `);
    const [details] = await pool.query('SELECT * FROM CHITIETPHIEUNHAP ORDER BY Id ASC');
    const byPn = {};
    for (const d of details) {
      if (!byPn[d.MaPN]) byPn[d.MaPN] = [];
      byPn[d.MaPN].push(d);
    }
    res.json(rows.map((r) => ({ ...r, items: byPn[r.MaPN] || [] })));
  } catch (err) {
    next(err);
  }
});

router.post('/admin/imports', requirePerm('NHAP_HANG'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { maNCC, ghiChu, items } = req.body;
    if (!maNCC) return res.status(400).json({ message: 'Vui lòng chọn nhà cung cấp' });
    if (!Array.isArray(items) || !items.length) {
      return res.status(400).json({ message: 'Phiếu nhập phải có ít nhất 1 biến thể sản phẩm' });
    }

    for (const it of items) {
      if (!it.maBT || Number(it.soLuong) <= 0 || Number(it.giaNhap) <= 0) {
        return res.status(400).json({ message: 'Số lượng nhập và giá nhập phải lớn hơn 0' });
      }
    }

    await conn.beginTransaction();
    const maPN = 'PN' + Date.now().toString().slice(-7);
    let tongTien = 0;

    for (const it of items) {
      tongTien += Number(it.soLuong) * Number(it.giaNhap);
    }

    await conn.query(
      'INSERT INTO PHIEUNHAP (MaPN, MaNCC, NguoiLap, TongTien, GhiChu, TrangThai) VALUES (?, ?, ?, ?, ?, 1)',
      [maPN, maNCC, req.staff.hoTen, tongTien, ghiChu || '']
    );

    for (const it of items) {
      const [btRows] = await conn.query(
        'SELECT bt.*, sp.TenSP FROM BIENTHE bt LEFT JOIN SANPHAM sp ON bt.MaSP = sp.MaSP WHERE bt.MaBT = ? FOR UPDATE',
        [it.maBT]
      );
      if (!btRows.length) throw new Error(`Không tìm thấy biến thể #${it.maBT}`);
      const bt = btRows[0];
      const sl = Number(it.soLuong);
      const gn = Number(it.giaNhap);

      await conn.query(
        `INSERT INTO CHITIETPHIEUNHAP (MaPN, MaBT, MaSP, TenSP, MauSac, KichThuoc, SoLuong, GiaNhap, ThanhTien)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [maPN, bt.MaBT, bt.MaSP, bt.TenSP || bt.MaSP, bt.MauSac || '', bt.KichThuoc || '', sl, gn, sl * gn]
      );

      await conn.query('UPDATE BIENTHE SET GiaNhap = ? WHERE MaBT = ?', [gn, bt.MaBT]);
      await adjustStockTx(conn, {
        maBT: bt.MaBT,
        delta: sl,
        loaiGiaoDich: 'NHAP_HANG',
        maThamChieu: maPN,
        nguoiThucHien: req.staff.hoTen,
        ghiChu: `Nhập hàng từ ${maNCC}`
      });
    }

    await conn.commit();
    res.status(201).json({ message: `Đã lập phiếu nhập ${maPN} và cộng tồn kho thành công`, maPN, tongTien });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ message: err.message || 'Lỗi lập phiếu nhập' });
  } finally {
    conn.release();
  }
});

// ============================================================
// 3. TON KHO & LICH SU BIEN DONG KHO (F10, F20, UC12, UC24)
// ============================================================
router.get('/admin/inventory', requirePerm('KHO'), async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT bt.MaBT, bt.MaSP, sp.TenSP, dm.TenDM, bt.MauSac, bt.KichThuoc,
             IFNULL(bt.GiaNhap, 0) AS GiaNhap, sp.GiaBan, bt.SoLuongTon, IFNULL(sp.TrangThai, 1) AS TrangThaiSP
      FROM BIENTHE bt
      JOIN SANPHAM sp ON bt.MaSP = sp.MaSP
      LEFT JOIN DANHMUC dm ON sp.MaDM = dm.MaDM
      ORDER BY bt.SoLuongTon ASC, sp.TenSP ASC
    `);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.get('/admin/inventory/history', requirePerm('KHO'), async (req, res, next) => {
  try {
    const { maBT, loai, from, to } = req.query;
    const conds = [];
    const params = [];
    if (maBT) { conds.push('MaBT = ?'); params.push(Number(maBT)); }
    if (loai) { conds.push('LoaiGiaoDich = ?'); params.push(loai); }
    if (from) { conds.push('DATE(NgayGhi) >= ?'); params.push(from); }
    if (to) { conds.push('DATE(NgayGhi) <= ?'); params.push(to); }

    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : '';
    const [rows] = await pool.query(
      `SELECT * FROM LICHSUKHO ${where} ORDER BY NgayGhi DESC, Id DESC LIMIT 200`,
      params
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// ============================================================
// 4. QUY TRINH DON HANG CHUAN NGHIEM NGAT (F11, UC13)
// ============================================================
const ORDER_NEXT = {
  ChoXacNhan: ['DaXacNhan', 'DaHuy'],
  DaXacNhan: ['DangGiao', 'DaHuy'],
  DangGiao: ['HoanThanh', 'DaHuy'],
  HoanThanh: [],
  DaHuy: []
};

router.post('/admin/orders/:maDH/workflow', requirePerm('DON_HANG'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { maDH } = req.params;
    const { nextStatus, ghiChu } = req.body;
    await conn.beginTransaction();

    const [orders] = await conn.query('SELECT * FROM DONHANG WHERE MaDH = ? FOR UPDATE', [maDH]);
    if (!orders.length) throw new Error('Không tìm thấy đơn hàng');
    const order = orders[0];
    const current = order.TrangThaiDH || 'ChoXacNhan';

    if (!ORDER_NEXT[current] || !ORDER_NEXT[current].includes(nextStatus)) {
      throw new Error(`Không thể chuyển trạng thái từ "${current}" sang "${nextStatus}" theo quy tắc nghiệp vụ`);
    }

    const [items] = await conn.query('SELECT * FROM CHITIETDONHANG WHERE MaDH = ?', [maDH]);

    // 1. Xac nhan don: kiem tra thanh toan/COD + tru ton kho + ghi LICHSUKHO
    if (nextStatus === 'DaXacNhan') {
      const isCod = /cod|nhan hang|nhận hàng|tien mat|tiền mặt/i.test(order.PhuongThucTT || '');
      const [paidRows] = await conn.query(
        "SELECT COALESCE(SUM(SoTien), 0) AS daTra FROM THANHTOAN WHERE MaDH = ? AND TrangThai = 'DA_THANH_TOAN'",
        [maDH]
      );
      const isPaid = order.TrangThaiTT === 'DaThanhToan' || Number(paidRows[0].daTra) >= Number(order.TongTien || 0);
      if (!isCod && !isPaid) {
        throw new Error('Đơn chuyển khoản chưa có thanh toán DA_THANH_TOAN, không thể xác nhận');
      }
      for (const it of items) {
        await adjustStockTx(conn, {
          maSP: it.MaSP,
          mauSac: it.MauSac,
          kichThuoc: it.KichThuoc,
          delta: -Number(it.SoLuong || 1),
          loaiGiaoDich: 'XAC_NHAN_DON',
          maThamChieu: maDH,
          nguoiThucHien: req.staff.hoTen,
          ghiChu: 'Trừ kho khi xác nhận đơn hàng'
        });
      }
    }

    // 2. Dang giao: bat buoc phai co van don VANCHUYEN
    if (nextStatus === 'DangGiao') {
      const [ships] = await conn.query('SELECT * FROM VANCHUYEN WHERE MaDH = ? LIMIT 1', [maDH]);
      if (!ships.length) {
        throw new Error('Cần tạo vận đơn (VANCHUYEN) trước khi chuyển đơn sang Đang giao');
      }
      await conn.query("UPDATE VANCHUYEN SET TrangThai = 'DANG_GIAO' WHERE MaDH = ?", [maDH]);
    }

    // 3. Hoan thanh: bat buoc van don phai o trang thai DA_GIAO
    if (nextStatus === 'HoanThanh') {
      const [ships] = await conn.query('SELECT * FROM VANCHUYEN WHERE MaDH = ? LIMIT 1', [maDH]);
      if (!ships.length || ships[0].TrangThai !== 'DA_GIAO') {
        throw new Error('Chỉ được hoàn thành đơn khi vận đơn đã chuyển trạng thái DA_GIAO');
      }
    }

    // 4. Huy don: hoan ton kho neu da xac nhan + hoan tien thanh toan
    if (nextStatus === 'DaHuy') {
      if (current === 'DaXacNhan' || current === 'DangGiao') {
        for (const it of items) {
          await adjustStockTx(conn, {
            maSP: it.MaSP,
            mauSac: it.MauSac,
            kichThuoc: it.KichThuoc,
            delta: Number(it.SoLuong || 1),
            loaiGiaoDich: 'HUY_DON',
            maThamChieu: maDH,
            nguoiThucHien: req.staff.hoTen,
            ghiChu: ghiChu || 'Hoàn kho do hủy đơn đã xác nhận'
          });
        }
      }
      await conn.query(
        "UPDATE THANHTOAN SET TrangThai = 'DA_HOAN_TIEN', GhiChu = CONCAT(IFNULL(GhiChu,''), ' [Hoàn tiền do hủy đơn]') WHERE MaDH = ? AND TrangThai = 'DA_THANH_TOAN'",
        [maDH]
      );
    }

    await conn.query(
      'UPDATE DONHANG SET TrangThaiDH = ?, GhiChu = COALESCE(NULLIF(?, ""), GhiChu) WHERE MaDH = ?',
      [nextStatus, ghiChu || '', maDH]
    );
    await conn.commit();
    res.json({ message: `Đã chuyển đơn ${maDH} sang ${nextStatus}` });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ message: err.message });
  } finally {
    conn.release();
  }
});

// ============================================================
// 5. QUAN LY THANH TOAN (F17, UC21)
// ============================================================
router.get('/admin/payments', requirePerm('THANH_TOAN'), async (req, res, next) => {
  try {
    const [payments] = await pool.query(`
      SELECT tt.*, dh.HoTenNguoiNhan, dh.TongTien AS TongTienDon, dh.TrangThaiDH
      FROM THANHTOAN tt
      LEFT JOIN DONHANG dh ON tt.MaDH = dh.MaDH
      ORDER BY tt.NgayTao DESC, tt.Id DESC
      LIMIT 150
    `);
    const [orders] = await pool.query(`
      SELECT dh.MaDH, dh.HoTenNguoiNhan, dh.SoDienThoai, dh.TongTien, dh.PhuongThucTT, dh.TrangThaiTT, dh.TrangThaiDH, dh.NgayDat,
             COALESCE((SELECT SUM(SoTien) FROM THANHTOAN WHERE MaDH = dh.MaDH AND TrangThai = 'DA_THANH_TOAN'), 0) AS DaThanhToan,
             vc.MaVanDon, vc.DonViVanChuyen, vc.TrangThai AS TrangThaiVanChuyen
      FROM DONHANG dh
      LEFT JOIN VANCHUYEN vc ON vc.MaDH = dh.MaDH
      ORDER BY dh.NgayDat DESC
      LIMIT 120
    `);
    res.json({ payments, orders });
  } catch (err) {
    next(err);
  }
});

router.post('/admin/payments', requirePerm('THANH_TOAN'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { maDH, phuongThuc, soTien, maGiaoDich, trangThai, ghiChu } = req.body;
    const amount = Number(soTien);
    if (!maDH) throw new Error('Vui lòng chọn đơn hàng');
    if (!amount || amount <= 0) throw new Error('Số tiền thanh toán phải lớn hơn 0');

    await conn.beginTransaction();
    const [orders] = await conn.query('SELECT * FROM DONHANG WHERE MaDH = ? FOR UPDATE', [maDH]);
    if (!orders.length) throw new Error('Không tìm thấy đơn hàng');
    const order = orders[0];
    if (order.TrangThaiDH === 'DaHuy') throw new Error('Đơn hàng đã hủy, không thể ghi nhận thanh toán');

    const [paidRows] = await conn.query(
      "SELECT COALESCE(SUM(SoTien), 0) AS daTra FROM THANHTOAN WHERE MaDH = ? AND TrangThai = 'DA_THANH_TOAN'",
      [maDH]
    );
    const daTra = Number(paidRows[0].daTra || 0);
    const conLai = Math.max(0, Number(order.TongTien || 0) - daTra);
    const st = ['CHO_THANH_TOAN', 'DA_THANH_TOAN', 'THAT_BAI'].includes(trangThai) ? trangThai : 'DA_THANH_TOAN';

    if (st === 'DA_THANH_TOAN' && amount > conLai) {
      throw new Error(`Số tiền vượt quá số còn phải thanh toán (${conLai.toLocaleString('vi-VN')}đ)`);
    }

    const [hd] = await conn.query('SELECT MaHD FROM HOADON WHERE MaDH = ? LIMIT 1', [maDH]);
    await conn.query(
      `INSERT INTO THANHTOAN (MaDH, MaHD, PhuongThuc, SoTien, MaGiaoDich, TrangThai, NgayThanhToan, GhiChu)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        maDH,
        hd.length ? hd[0].MaHD : null,
        phuongThuc || order.PhuongThucTT || 'Chuyển khoản',
        amount,
        maGiaoDich || null,
        st,
        st === 'DA_THANH_TOAN' ? new Date() : null,
        ghiChu || ''
      ]
    );

    if (st === 'DA_THANH_TOAN' && daTra + amount >= Number(order.TongTien || 0)) {
      await conn.query("UPDATE DONHANG SET TrangThaiTT = 'DaThanhToan' WHERE MaDH = ?", [maDH]);
    }

    await conn.commit();
    res.status(201).json({ message: 'Đã ghi nhận giao dịch thanh toán' });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ message: err.message });
  } finally {
    conn.release();
  }
});

router.patch('/admin/payments/:id/refund', requirePerm('THANH_TOAN'), async (req, res, next) => {
  try {
    await pool.query(
      "UPDATE THANHTOAN SET TrangThai = 'DA_HOAN_TIEN', GhiChu = CONCAT(IFNULL(GhiChu,''), ' [Đã hoàn tiền]') WHERE Id = ? AND TrangThai = 'DA_THANH_TOAN'",
      [req.params.id]
    );
    res.json({ message: 'Đã chuyển giao dịch sang trạng thái Đã hoàn tiền' });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// 6. QUAN LY VAN CHUYEN (F18, UC22)
// ============================================================
router.get('/admin/shippings', requirePerm('VAN_CHUYEN'), async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT vc.*, dh.HoTenNguoiNhan, dh.SoDienThoai, dh.DiaChiGiaoHang, dh.TrangThaiDH, dh.TongTien
      FROM VANCHUYEN vc
      JOIN DONHANG dh ON vc.MaDH = dh.MaDH
      ORDER BY vc.Id DESC
      LIMIT 150
    `);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/admin/shippings', requirePerm('VAN_CHUYEN'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { maDH, donViVanChuyen, maVanDon, phiVanChuyen, ngayGuiHang, ngayGiaoDuKien, ghiChu } = req.body;
    if (!maDH || !donViVanChuyen || !maVanDon) {
      throw new Error('Vui lòng nhập đủ Mã đơn, Đơn vị vận chuyển và Mã vận đơn');
    }

    await conn.beginTransaction();
    const [orders] = await conn.query('SELECT * FROM DONHANG WHERE MaDH = ? FOR UPDATE', [maDH]);
    if (!orders.length) throw new Error('Không tìm thấy đơn hàng');
    if (orders[0].TrangThaiDH === 'DaHuy') throw new Error('Không thể tạo vận đơn cho đơn đã hủy');

    const [exist] = await conn.query('SELECT Id FROM VANCHUYEN WHERE MaDH = ?', [maDH]);
    if (exist.length) throw new Error('Đơn hàng này đã có vận đơn (mỗi đơn tối đa 1 vận đơn)');

    await conn.query(
      `INSERT INTO VANCHUYEN (MaDH, DonViVanChuyen, MaVanDon, PhiVanChuyen, NgayGuiHang, NgayGiaoDuKien, TrangThai, GhiChu)
       VALUES (?, ?, ?, ?, ?, ?, 'CHO_LAY_HANG', ?)`,
      [
        maDH,
        donViVanChuyen.trim(),
        maVanDon.trim(),
        Number(phiVanChuyen || 0),
        ngayGuiHang || new Date(),
        ngayGiaoDuKien || null,
        ghiChu || ''
      ]
    );
    await conn.commit();
    res.status(201).json({ message: 'Đã tạo vận đơn thành công' });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ message: 'Mã vận đơn đã tồn tại trong hệ thống' });
    res.status(400).json({ message: err.message });
  } finally {
    conn.release();
  }
});

router.patch('/admin/shippings/:id', requirePerm('VAN_CHUYEN'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { trangThai, ghiChu } = req.body;
    const valid = ['CHO_LAY_HANG', 'DANG_GIAO', 'DA_GIAO', 'GIAO_THAT_BAI', 'HOAN_VE'];
    if (!valid.includes(trangThai)) throw new Error('Trạng thái vận chuyển không hợp lệ');

    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT * FROM VANCHUYEN WHERE Id = ? FOR UPDATE', [req.params.id]);
    if (!rows.length) throw new Error('Không tìm thấy vận đơn');
    const vc = rows[0];

    await conn.query(
      'UPDATE VANCHUYEN SET TrangThai = ?, NgayGiaoThucTe = ?, GhiChu = COALESCE(NULLIF(?, ""), GhiChu) WHERE Id = ?',
      [trangThai, trangThai === 'DA_GIAO' ? new Date() : vc.NgayGiaoThucTe, ghiChu || '', req.params.id]
    );

    if (trangThai === 'DANG_GIAO') {
      await conn.query("UPDATE DONHANG SET TrangThaiDH = 'DangGiao' WHERE MaDH = ? AND TrangThaiDH IN ('DaXacNhan','ChoXacNhan')", [vc.MaDH]);
    } else if (trangThai === 'DA_GIAO') {
      await conn.query("UPDATE DONHANG SET TrangThaiDH = 'HoanThanh' WHERE MaDH = ? AND TrangThaiDH <> 'DaHuy'", [vc.MaDH]);
    }

    await conn.commit();
    res.json({ message: `Đã cập nhật vận đơn sang ${trangThai}` });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ message: err.message });
  } finally {
    conn.release();
  }
});

// ============================================================
// 7. QUAN LY HOA DON (F12, UC14) & HOAN TAT DOI TRA (F19, UC23)
// ============================================================
router.get('/admin/invoices', requirePerm('HOA_DON'), async (req, res, next) => {
  try {
    const [invoices] = await pool.query('SELECT * FROM HOADON ORDER BY NgayLap DESC LIMIT 150');
    const [details] = await pool.query('SELECT * FROM CHITIETHOADON ORDER BY Id ASC');
    const map = {};
    for (const d of details) {
      if (!map[d.MaHD]) map[d.MaHD] = [];
      map[d.MaHD].push(d);
    }
    const [eligibleOrders] = await pool.query(`
      SELECT dh.MaDH, dh.HoTenNguoiNhan, dh.SoDienThoai, dh.TongTien, dh.NgayDat
      FROM DONHANG dh
      LEFT JOIN HOADON hd ON hd.MaDH = dh.MaDH
      WHERE dh.TrangThaiDH = 'HoanThanh' AND hd.MaHD IS NULL
      ORDER BY dh.NgayDat DESC
    `);
    res.json({
      invoices: invoices.map((inv) => ({ ...inv, items: map[inv.MaHD] || [] })),
      eligibleOrders
    });
  } catch (err) {
    next(err);
  }
});

router.post('/admin/invoices', requirePerm('HOA_DON'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { maDH, ghiChu } = req.body;
    if (!maDH) throw new Error('Vui lòng chọn đơn hàng đã hoàn thành');

    await conn.beginTransaction();
    const [orders] = await conn.query('SELECT * FROM DONHANG WHERE MaDH = ? FOR UPDATE', [maDH]);
    if (!orders.length) throw new Error('Không tìm thấy đơn hàng');
    const order = orders[0];
    if (order.TrangThaiDH !== 'HoanThanh') {
      throw new Error('Chỉ được lập hóa đơn từ đơn hàng ở trạng thái Hoàn thành (HOAN_THANH)');
    }

    const [exist] = await conn.query('SELECT MaHD FROM HOADON WHERE MaDH = ?', [maDH]);
    if (exist.length) throw new Error(`Đơn ${maDH} đã có hóa đơn ${exist[0].MaHD}`);

    const maHD = 'HD' + Date.now().toString().slice(-7);
    await conn.query(
      `INSERT INTO HOADON (MaHD, MaDH, HoTenKhach, SoDienThoai, NhanVienLap, TongTien, PhuongThucTT, TrangThai, GhiChu)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'HOAN_THANH', ?)`,
      [maHD, maDH, order.HoTenNguoiNhan, order.SoDienThoai, req.staff.hoTen, order.TongTien, order.PhuongThucTT, ghiChu || '']
    );

    const [items] = await conn.query('SELECT * FROM CHITIETDONHANG WHERE MaDH = ?', [maDH]);
    for (const it of items) {
      const sl = Number(it.SoLuong || 1);
      const dg = Number(it.DonGia || 0);
      await conn.query(
        `INSERT INTO CHITIETHOADON (MaHD, MaSP, TenSP, MauSac, KichThuoc, SoLuong, DonGia, ThanhTien)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [maHD, it.MaSP, it.TenSP, it.MauSac || '', it.KichThuoc || '', sl, dg, sl * dg]
      );
    }

    await conn.query('UPDATE THANHTOAN SET MaHD = ? WHERE MaDH = ?', [maHD, maDH]);
    await conn.commit();
    res.status(201).json({ message: `Đã lập hóa đơn ${maHD} thành công`, maHD });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ message: err.message });
  } finally {
    conn.release();
  }
});

router.post('/admin/invoices/:maHD/cancel', requirePerm('HOA_DON'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { maHD } = req.params;
    const { lyDo } = req.body;
    if (!lyDo || !String(lyDo).trim()) throw new Error('Vui lòng nhập lý do hủy hóa đơn');

    await conn.beginTransaction();
    const [hds] = await conn.query('SELECT * FROM HOADON WHERE MaHD = ? FOR UPDATE', [maHD]);
    if (!hds.length) throw new Error('Không tìm thấy hóa đơn');
    const hd = hds[0];
    if (hd.TrangThai !== 'HOAN_THANH') throw new Error('Hóa đơn này đã bị hủy trước đó');

    // Rang buoc #7: Chan huy neu da co phieu doi tra duyet/hoan thanh
    const [rets] = await conn.query(
      "SELECT MaYC FROM HOANHANG WHERE MaDH = ? AND TrangThai IN ('DaDuyet', 'HoanThanh', 'DA_DUYET', 'HOAN_THANH', 'Đã duyệt', 'Hoàn thành') LIMIT 1",
      [hd.MaDH]
    );
    if (rets.length) {
      throw new Error(`Không thể hủy hóa đơn vì đã có phiếu đổi/trả đã duyệt hoặc hoàn thành (${rets[0].MaYC})`);
    }

    await conn.query("UPDATE HOADON SET TrangThai = 'DA_HUY', GhiChu = ? WHERE MaHD = ?", [lyDo.trim(), maHD]);

    const [items] = await conn.query('SELECT * FROM CHITIETHOADON WHERE MaHD = ?', [maHD]);
    for (const it of items) {
      await adjustStockTx(conn, {
        maSP: it.MaSP,
        mauSac: it.MauSac,
        kichThuoc: it.KichThuoc,
        delta: Number(it.SoLuong || 1),
        loaiGiaoDich: 'HUY_HOA_DON',
        maThamChieu: maHD,
        nguoiThucHien: req.staff.hoTen,
        ghiChu: `Hoàn kho do hủy hóa đơn: ${lyDo.trim()}`
      });
    }

    await conn.query(
      "UPDATE THANHTOAN SET TrangThai = 'DA_HOAN_TIEN', GhiChu = CONCAT(IFNULL(GhiChu,''), ' [Hoàn tiền hủy HĐ]') WHERE MaDH = ? AND TrangThai = 'DA_THANH_TOAN'",
      [hd.MaDH]
    );

    await conn.commit();
    res.json({ message: `Đã hủy hóa đơn ${maHD}, hoàn tồn kho và hoàn tiền thành công` });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ message: err.message });
  } finally {
    conn.release();
  }
});

// Xu ly hoan tat doi tra kem tuy chon NhapLaiKho (UC23)
router.post('/admin/returns/:maYC/complete', requirePerm('DOI_TRA'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { maYC } = req.params;
    const nhapLaiKho = Number(req.body.nhapLaiKho) ? 1 : 0;
    const phanHoi = String(req.body.phanHoi || '').trim();

    await conn.beginTransaction();
    const [rows] = await conn.query('SELECT * FROM HOANHANG WHERE MaYC = ? FOR UPDATE', [maYC]);
    if (!rows.length) throw new Error('Không tìm thấy phiếu đổi/trả');
    const yc = rows[0];
    if (['HoanThanh', 'HOAN_THANH'].includes(yc.TrangThai)) {
      throw new Error('Phiếu đổi/trả này đã hoàn thành trước đó');
    }

    await conn.query(
      "UPDATE HOANHANG SET TrangThai = 'HoanThanh', NhapLaiKho = ?, NgayXuLy = NOW(), NhanVienXuLy = ?, PhanHoiAdmin = COALESCE(NULLIF(?, ''), PhanHoiAdmin) WHERE MaYC = ?",
      [nhapLaiKho, req.staff.hoTen, phanHoi, maYC]
    );

    if (nhapLaiKho === 1 && yc.MaDH) {
      const [items] = await conn.query('SELECT * FROM CHITIETDONHANG WHERE MaDH = ?', [yc.MaDH]);
      for (const it of items) {
        await adjustStockTx(conn, {
          maSP: it.MaSP,
          mauSac: it.MauSac,
          kichThuoc: it.KichThuoc,
          delta: Number(it.SoLuong || 1),
          loaiGiaoDich: 'DOI_TRA',
          maThamChieu: maYC,
          nguoiThucHien: req.staff.hoTen,
          ghiChu: `Nhập lại kho từ phiếu đổi/trả ${maYC}`
        });
      }
    }

    if (yc.MaDH && Number(yc.SoTienHoan || 0) > 0) {
      await conn.query(
        "UPDATE THANHTOAN SET TrangThai = 'DA_HOAN_TIEN', GhiChu = CONCAT(IFNULL(GhiChu,''), ' [Hoàn tiền đổi trả]') WHERE MaDH = ? AND TrangThai = 'DA_THANH_TOAN'",
        [yc.MaDH]
      );
    }

    await conn.commit();
    res.json({
      message: nhapLaiKho
        ? `Đã hoàn thành phiếu ${maYC}, cộng lại tồn kho và ghi lịch sử kho`
        : `Đã hoàn thành phiếu ${maYC} (hàng lỗi không nhập lại kho)`
    });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ message: err.message });
  } finally {
    conn.release();
  }
});

// ============================================================
// 8. NHAN VIEN, TAI KHOAN & PHAN QUYEN (F14, F15, UC16, UC17)
// ============================================================
router.get('/admin/staff', requirePerm('NHAN_VIEN'), async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT MaTK, TenDangNhap, HoTen, Email, SoDienThoai, DiaChi, ChucVu, NgayVaoLam, VaiTro, IFNULL(TrangThai, 1) AS TrangThai, NgayTao
      FROM TAIKHOAN
      WHERE LOWER(VaiTro) IN ('admin', 'nhan_vien_ban_hang', 'nhan_vien_kho')
      ORDER BY NgayTao DESC
    `);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.post('/admin/staff', requirePerm('NHAN_VIEN'), async (req, res, next) => {
  try {
    const { tenDangNhap, matKhau, hoTen, email, soDienThoai, diaChi, chucVu, ngayVaoLam, vaiTro } = req.body;
    if (!tenDangNhap || !matKhau || !hoTen) {
      return res.status(400).json({ message: 'Vui lòng nhập Tên đăng nhập, Mật khẩu và Họ tên' });
    }
    const roleVal = ['admin', 'nhan_vien_ban_hang', 'nhan_vien_kho'].includes(String(vaiTro).toLowerCase())
      ? String(vaiTro).toLowerCase()
      : 'nhan_vien_ban_hang';

    const [dup] = await pool.query('SELECT MaTK FROM TAIKHOAN WHERE TenDangNhap = ?', [tenDangNhap.trim()]);
    if (dup.length) return res.status(400).json({ message: 'Tên đăng nhập đã tồn tại' });

    const hash = await bcrypt.hash(String(matKhau), 10);
    const autoId = await isAutoIncrement('TAIKHOAN', 'MaTK');
    if (autoId) {
      await pool.query(
        `INSERT INTO TAIKHOAN (TenDangNhap, MatKhau, HoTen, Email, SoDienThoai, DiaChi, ChucVu, NgayVaoLam, VaiTro, TrangThai)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [tenDangNhap.trim(), hash, hoTen.trim(), email || '', soDienThoai || '', diaChi || '', chucVu || '', ngayVaoLam || null, roleVal]
      );
    } else {
      const maTK = 'NV' + Date.now().toString().slice(-6);
      await pool.query(
        `INSERT INTO TAIKHOAN (MaTK, TenDangNhap, MatKhau, HoTen, Email, SoDienThoai, DiaChi, ChucVu, NgayVaoLam, VaiTro, TrangThai)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [maTK, tenDangNhap.trim(), hash, hoTen.trim(), email || '', soDienThoai || '', diaChi || '', chucVu || '', ngayVaoLam || null, roleVal]
      );
    }
    res.status(201).json({ message: 'Đã tạo tài khoản nhân viên thành công' });
  } catch (err) {
    next(err);
  }
});

router.put('/admin/staff/:maTK', requirePerm('NHAN_VIEN'), async (req, res, next) => {
  try {
    const { hoTen, email, soDienThoai, diaChi, chucVu, vaiTro } = req.body;
    await pool.query(
      'UPDATE TAIKHOAN SET HoTen = ?, Email = ?, SoDienThoai = ?, DiaChi = ?, ChucVu = ?, VaiTro = ? WHERE MaTK = ?',
      [hoTen || '', email || '', soDienThoai || '', diaChi || '', chucVu || '', String(vaiTro || 'nhan_vien_ban_hang').toLowerCase(), req.params.maTK]
    );
    res.json({ message: 'Đã cập nhật hồ sơ nhân viên' });
  } catch (err) {
    next(err);
  }
});

router.patch('/admin/staff/:maTK/status', requirePerm('PHAN_QUYEN'), async (req, res, next) => {
  try {
    if (String(req.params.maTK) === String(req.staff.maTK)) {
      return res.status(400).json({ message: 'Không thể tự khóa tài khoản đang đăng nhập' });
    }
    const st = Number(req.body.trangThai) ? 1 : 0;
    await pool.query('UPDATE TAIKHOAN SET TrangThai = ? WHERE MaTK = ?', [st, req.params.maTK]);
    res.json({ message: st ? 'Đã mở khóa tài khoản' : 'Đã khóa tài khoản nhân viên' });
  } catch (err) {
    next(err);
  }
});

router.patch('/admin/staff/:maTK/password', requirePerm('PHAN_QUYEN'), async (req, res, next) => {
  try {
    const { matKhauMoi } = req.body;
    if (!matKhauMoi || String(matKhauMoi).length < 6) {
      return res.status(400).json({ message: 'Mật khẩu mới phải tối thiểu 6 ký tự' });
    }
    const hash = await bcrypt.hash(String(matKhauMoi), 10);
    await pool.query('UPDATE TAIKHOAN SET MatKhau = ? WHERE MaTK = ?', [hash, req.params.maTK]);
    res.json({ message: 'Đã đặt lại mật khẩu thành công' });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/permissions', requirePerm('PHAN_QUYEN'), async (req, res, next) => {
  try {
    const [rows] = await pool.query('SELECT VaiTro, MaQuyen FROM PHANQUYEN');
    const matrix = { ADMIN: [], NHAN_VIEN_BAN_HANG: [], NHAN_VIEN_KHO: [] };
    for (const r of rows) {
      if (!matrix[r.VaiTro]) matrix[r.VaiTro] = [];
      matrix[r.VaiTro].push(r.MaQuyen);
    }
    res.json({ allPermissions: ALL_PERMS, matrix });
  } catch (err) {
    next(err);
  }
});

router.put('/admin/permissions', requirePerm('PHAN_QUYEN'), async (req, res, next) => {
  const conn = await pool.getConnection();
  try {
    const { vaiTro, permissions } = req.body;
    const roleKey = normRole(vaiTro);
    if (!['NHAN_VIEN_BAN_HANG', 'NHAN_VIEN_KHO'].includes(roleKey)) {
      return res.status(400).json({ message: 'Chỉ điều chỉnh phân quyền cho vai trò Nhân viên (Admin luôn toàn quyền)' });
    }
    const list = Array.isArray(permissions) ? permissions.filter((p) => ALL_PERMS.includes(p)) : [];
    await conn.beginTransaction();
    await conn.query('DELETE FROM PHANQUYEN WHERE VaiTro = ?', [roleKey]);
    for (const p of list) {
      await conn.query('INSERT INTO PHANQUYEN (VaiTro, MaQuyen) VALUES (?, ?)', [roleKey, p]);
    }
    await conn.commit();
    res.json({ message: `Đã lưu phân quyền cho ${roleKey}` });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// ============================================================
// 9. THONG KE DOANH THU NANG CAO (F16, UC18)
// ============================================================
router.get('/admin/reports', requirePerm('THONG_KE'), async (req, res, next) => {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const firstDay = today.slice(0, 8) + '01';
    const from = req.query.from || firstDay;
    const to = req.query.to || today;
    if (from > to) {
      return res.status(400).json({ message: 'Khoảng thời gian không hợp lệ: ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc' });
    }

    const [[invSum]] = await pool.query(
      "SELECT COUNT(*) AS soHoaDon, COALESCE(SUM(TongTien), 0) AS tongHoaDon FROM HOADON WHERE TrangThai = 'HOAN_THANH' AND DATE(NgayLap) BETWEEN ? AND ?",
      [from, to]
    );
    const [[ordSum]] = await pool.query(
      "SELECT COUNT(*) AS soDonHopLe, COALESCE(SUM(TongTien), 0) AS tongDonHoanThanh FROM DONHANG WHERE TrangThaiDH = 'HoanThanh' AND DATE(NgayDat) BETWEEN ? AND ?",
      [from, to]
    );
    const [[retSum]] = await pool.query(
      "SELECT COUNT(*) AS soPhieuHoan, COALESCE(SUM(SoTienHoan), 0) AS tongTienHoan FROM HOANHANG WHERE TrangThai IN ('HoanThanh', 'HOAN_THANH') AND DATE(COALESCE(NgayXuLy, NgayTao)) BETWEEN ? AND ?",
      [from, to]
    );
    const [topProducts] = await pool.query(`
      SELECT ct.MaSP, ct.TenSP, SUM(ct.SoLuong) AS TongBan, SUM(ct.SoLuong * ct.DonGia) AS DoanhSo
      FROM CHITIETDONHANG ct
      JOIN DONHANG dh ON ct.MaDH = dh.MaDH
      WHERE dh.TrangThaiDH <> 'DaHuy' AND DATE(dh.NgayDat) BETWEEN ? AND ?
      GROUP BY ct.MaSP, ct.TenSP
      ORDER BY TongBan DESC
      LIMIT 10
    `, [from, to]);

    const [lowStock] = await pool.query(`
      SELECT bt.MaBT, bt.MaSP, sp.TenSP, bt.MauSac, bt.KichThuoc, bt.SoLuongTon
      FROM BIENTHE bt
      JOIN SANPHAM sp ON bt.MaSP = sp.MaSP
      WHERE IFNULL(sp.TrangThai, 1) = 1 AND bt.SoLuongTon <= 5
      ORDER BY bt.SoLuongTon ASC
      LIMIT 30
    `);

    const tongHoaDon = Number(invSum.tongHoaDon || 0);
    const tongTienHoan = Number(retSum.tongTienHoan || 0);
    res.json({
      from,
      to,
      soHoaDon: Number(invSum.soHoaDon || 0),
      tongHoaDon,
      soDonHoanThanh: Number(ordSum.soDonHopLe || 0),
      tongDonHoanThanh: Number(ordSum.tongDonHoanThanh || 0),
      soPhieuHoan: Number(retSum.soPhieuHoan || 0),
      tongTienHoan,
      doanhThuThucHoaDon: Math.max(0, tongHoaDon - tongTienHoan),
      doanhThuThucDonHang: Math.max(0, Number(ordSum.tongDonHoanThanh || 0) - tongTienHoan),
      topProducts,
      lowStock
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// 10. BAT BUOC DANG NHAP KHI MUA HANG, HO SO KHACH & TRA CUU (F05, F06, 2.3.12)
// ============================================================

// Bat buoc khach hang phai dang nhap truoc khi tao don hang + tu dong gan MaTK
router.post('/orders', requireCustomer, (req, res, next) => {
  try {
    const c = req.customer;
    if (!req.body) req.body = {};
    if (!req.body.email && c.Email) req.body.email = c.Email;
    if (!req.body.hoTenNguoiNhan && !req.body.hoTen && c.HoTen) {
      req.body.hoTenNguoiNhan = c.HoTen;
    }

    const origJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode >= 200 && res.statusCode < 300 && body) {
        const maDH = body.maDH || body.MaDH || (body.order && (body.order.MaDH || body.order.maDH));
        if (maDH) {
          pool.query('UPDATE DONHANG SET MaTK = ? WHERE MaDH = ?', [c.MaTK, maDH]).catch(() => {});
        }
      }
      return origJson(body);
    };
    next();
  } catch (err) {
    next(err);
  }
});

router.get('/orders/lookup-extra', async (req, res, next) => {
  try {
    const maDH = String(req.query.maDH || '').trim();
    const sdt = String(req.query.soDienThoai || req.query.sdt || '').trim();
    if (!maDH || !sdt) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ Mã đơn hàng và Số điện thoại nhận hàng' });
    }

    const [orders] = await pool.query(
      "SELECT * FROM DONHANG WHERE UPPER(TRIM(MaDH)) = UPPER(?) AND REPLACE(SoDienThoai, ' ', '') = REPLACE(?, ' ', '') LIMIT 1",
      [maDH, sdt]
    );
    if (!orders.length) {
      return res.status(404).json({ message: 'Không tìm thấy đơn hàng khớp với số điện thoại xác thực' });
    }

    const realMaDH = orders[0].MaDH;
    const [items] = await pool.query('SELECT * FROM CHITIETDONHANG WHERE MaDH = ?', [realMaDH]);
    const [ship] = await pool.query('SELECT * FROM VANCHUYEN WHERE MaDH = ? LIMIT 1', [realMaDH]);
    const [payments] = await pool.query(
      'SELECT PhuongThuc, SoTien, MaGiaoDich, TrangThai, NgayThanhToan, NgayTao FROM THANHTOAN WHERE MaDH = ? ORDER BY Id DESC',
      [realMaDH]
    );
    const [invoice] = await pool.query('SELECT MaHD, NgayLap, TongTien, TrangThai FROM HOADON WHERE MaDH = ? LIMIT 1', [realMaDH]);

    res.json({
      order: orders[0],
      items,
      shipping: ship[0] || null,
      payments,
      invoice: invoice[0] || null
    });
  } catch (err) {
    next(err);
  }
});

router.get('/customer/me', requireCustomer, async (req, res, next) => {
  try {
    const c = req.customer;
    const conds = ['MaTK = ?'];
    const params = [c.MaTK];
    if (c.SoDienThoai && String(c.SoDienThoai).trim()) {
      conds.push("REPLACE(SoDienThoai, ' ', '') = REPLACE(?, ' ', '')");
      params.push(String(c.SoDienThoai).trim());
    }
    if (c.Email && String(c.Email).trim()) {
      conds.push('LOWER(Email) = LOWER(?)');
      params.push(String(c.Email).trim());
    }

    const [ordRows] = await pool.query(
      `SELECT * FROM DONHANG WHERE ${conds.join(' OR ')} ORDER BY NgayDat DESC LIMIT 50`,
      params
    );

    let orders = [];
    let returns = [];
    if (ordRows.length) {
      const codes = ordRows.map((o) => o.MaDH);
      const ph = codes.map(() => '?').join(',');
      const [items] = await pool.query(`SELECT * FROM CHITIETDONHANG WHERE MaDH IN (${ph})`, codes);
      const [ships] = await pool.query(`SELECT * FROM VANCHUYEN WHERE MaDH IN (${ph})`, codes);
      const [pays] = await pool.query(`SELECT * FROM THANHTOAN WHERE MaDH IN (${ph}) ORDER BY Id DESC`, codes);
      const [invs] = await pool.query(`SELECT MaHD, MaDH, NgayLap, TongTien, TrangThai FROM HOADON WHERE MaDH IN (${ph})`, codes);
      const [rets] = await pool.query(`SELECT * FROM HOANHANG WHERE MaDH IN (${ph}) ORDER BY NgayTao DESC`, codes);

      const byItems = {};
      for (const it of items) (byItems[it.MaDH] ||= []).push(it);
      const byShip = {};
      for (const s of ships) byShip[s.MaDH] = s;
      const byPay = {};
      for (const p of pays) (byPay[p.MaDH] ||= []).push(p);
      const byInv = {};
      for (const h of invs) byInv[h.MaDH] = h;

      orders = ordRows.map((o) => ({
        ...o,
        items: byItems[o.MaDH] || [],
        shipping: byShip[o.MaDH] || null,
        payments: byPay[o.MaDH] || [],
        invoice: byInv[o.MaDH] || null
      }));
      returns = rets;
    } else if (c.SoDienThoai && String(c.SoDienThoai).trim()) {
      const [rets] = await pool.query(
        "SELECT * FROM HOANHANG WHERE REPLACE(SoDienThoai, ' ', '') = REPLACE(?, ' ', '') ORDER BY NgayTao DESC LIMIT 20",
        [String(c.SoDienThoai).trim()]
      );
      returns = rets;
    }

    const stats = {
      totalOrders: orders.length,
      processingOrders: orders.filter((o) => ['ChoXacNhan', 'DaXacNhan', 'DangGiao'].includes(o.TrangThaiDH)).length,
      completedOrders: orders.filter((o) => o.TrangThaiDH === 'HoanThanh').length,
      cancelledOrders: orders.filter((o) => o.TrangThaiDH === 'DaHuy').length,
      totalSpent: orders
        .filter((o) => o.TrangThaiDH !== 'DaHuy')
        .reduce((sum, o) => sum + Number(o.TongTien || 0), 0)
    };

    res.json({
      user: {
        maTK: c.MaTK,
        tenDangNhap: c.TenDangNhap,
        hoTen: c.HoTen || '',
        email: c.Email || '',
        soDienThoai: c.SoDienThoai || '',
        diaChi: c.DiaChi || '',
        vaiTro: c.VaiTro || 'khach_hang',
        ngayTao: c.NgayTao || null
      },
      stats,
      orders,
      returns
    });
  } catch (err) {
    next(err);
  }
});

// Cho phep khach tu huy don hang khi don con o trang thai ChoXacNhan
router.post('/customer/orders/:maDH/cancel', requireCustomer, async (req, res, next) => {
  try {
    const c = req.customer;
    const { maDH } = req.params;
    const lyDo = String(req.body.lyDo || 'Khách hàng tự hủy đơn').trim();

    const [rows] = await pool.query('SELECT * FROM DONHANG WHERE MaDH = ? LIMIT 1', [maDH]);
    if (!rows.length) return res.status(404).json({ message: 'Không tìm thấy đơn hàng' });
    const ord = rows[0];

    const isOwner =
      (ord.MaTK && String(ord.MaTK) === String(c.MaTK)) ||
      (c.SoDienThoai && String(ord.SoDienThoai || '').replace(/\s+/g, '') === String(c.SoDienThoai).replace(/\s+/g, '')) ||
      (c.Email && String(ord.Email || '').toLowerCase() === String(c.Email).toLowerCase());

    if (!isOwner) return res.status(403).json({ message: 'Bạn không có quyền thao tác trên đơn hàng này' });
    if (ord.TrangThaiDH !== 'ChoXacNhan') {
      return res.status(400).json({ message: 'Chỉ có thể hủy đơn khi đơn hàng đang ở trạng thái Chờ xác nhận' });
    }

    await pool.query(
      "UPDATE DONHANG SET TrangThaiDH = 'DaHuy', GhiChu = CONCAT(IFNULL(GhiChu, ''), ' [Khách hủy: ', ?, ']') WHERE MaDH = ?",
      [lyDo, maDH]
    );
    res.json({ message: `Đã hủy đơn hàng ${maDH} thành công` });
  } catch (err) {
    next(err);
  }
});

router.put('/customer/password', requireCustomer, async (req, res, next) => {
  try {
    const { matKhauCu, matKhauMoi } = req.body;
    if (!matKhauCu || !matKhauMoi || String(matKhauMoi).length < 6) {
      return res.status(400).json({ message: 'Mật khẩu mới phải có ít nhất 6 ký tự' });
    }
    const ok = await bcrypt.compare(String(matKhauCu), req.customer.MatKhau);
    if (!ok) return res.status(400).json({ message: 'Mật khẩu hiện tại không chính xác' });
    const hash = await bcrypt.hash(String(matKhauMoi), 10);
    await pool.query('UPDATE TAIKHOAN SET MatKhau = ? WHERE MaTK = ?', [hash, req.customer.MaTK]);
    res.json({ message: 'Đổi mật khẩu thành công!' });
  } catch (err) {
    next(err);
  }
});

router.put('/customer/profile', requireCustomer, async (req, res, next) => {
  try {
    const { hoTen, email, soDienThoai, diaChi } = req.body;
    if (!hoTen || !String(hoTen).trim()) {
      return res.status(400).json({ message: 'Họ tên không được để trống' });
    }
    await pool.query(
      'UPDATE TAIKHOAN SET HoTen = ?, Email = ?, SoDienThoai = ?, DiaChi = ? WHERE MaTK = ?',
      [String(hoTen).trim(), String(email || '').trim(), String(soDienThoai || '').trim(), String(diaChi || '').trim(), req.customer.MaTK]
    );
    res.json({
      message: 'Đã cập nhật thông tin cá nhân thành công!',
      user: {
        hoTen: String(hoTen).trim(),
        email: String(email || '').trim(),
        soDienThoai: String(soDienThoai || '').trim(),
        diaChi: String(diaChi || '').trim()
      }
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;