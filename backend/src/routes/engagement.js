const express = require('express');
const fs = require('fs');
const path = require('path');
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

const STATUS_VI = {
  ChoXacNhan: 'Chờ xác nhận',
  DaXacNhan: 'Đã xác nhận',
  DangGiao: 'Đang giao hàng',
  HoanThanh: 'Hoàn thành',
  DaHuy: 'Đã hủy'
};

async function findAccountFromToken(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const id = decoded.maTK || decoded.MaTK || decoded.id;
    const uname = decoded.tenDangNhap || decoded.TenDangNhap || decoded.username;
    let rows = [];
    if (id) [rows] = await pool.query('SELECT * FROM TAIKHOAN WHERE MaTK = ? LIMIT 1', [id]);
    else if (uname) [rows] = await pool.query('SELECT * FROM TAIKHOAN WHERE TenDangNhap = ? LIMIT 1', [uname]);
    if (!rows.length || Number(rows[0].TrangThai ?? 1) === 0) return null;
    return rows[0];
  } catch {
    return null;
  }
}

async function optionalCustomer(req, res, next) {
  req.customer = await findAccountFromToken(req);
  next();
}

async function requireCustomer(req, res, next) {
  const acc = await findAccountFromToken(req);
  if (!acc) return res.status(401).json({ message: 'Vui lòng đăng nhập tài khoản để thực hiện chức năng này' });
  req.customer = acc;
  next();
}

function requireStaff(permCode = 'KHACH_HANG') {
  return async (req, res, next) => {
    try {
      const acc = await findAccountFromToken(req);
      if (!acc) return res.status(401).json({ message: 'Vui lòng đăng nhập quản trị' });
      const roleUpper = String(acc.VaiTro || '').trim().toUpperCase();
      if (!STAFF_ROLES.has(roleUpper)) {
        return res.status(403).json({ message: 'Không có quyền truy cập khu vực quản trị' });
      }
      if (roleUpper !== 'ADMIN' && permCode) {
        const [perms] = await pool.query('SELECT MaQuyen FROM PHANQUYEN WHERE VaiTro = ?', [roleUpper]);
        if (!perms.some((p) => p.MaQuyen === permCode)) {
          return res.status(403).json({ message: `Vai trò ${roleUpper} không có quyền ${permCode}` });
        }
      }
      req.staff = {
        maTK: acc.MaTK,
        hoTen: acc.HoTen || acc.TenDangNhap,
        roleUpper
      };
      next();
    } catch (err) {
      next(err);
    }
  };
}

// ============================================================
// MUC 5: CHI CHO PHEP HOAN/DOI HANG KHI SHOP DA BAM HOAN THANH DON
// ============================================================
router.post('/returns', async (req, res, next) => {
  try {
    const rawCode = String(req.body.maDH || req.body.MaDH || req.body.orderCode || '').trim();
    if (!rawCode) {
      return res.status(400).json({ message: 'Vui lòng nhập Mã đơn hàng cần yêu cầu hoàn/đổi' });
    }
    const [orders] = await pool.query(
      'SELECT MaDH, TrangThaiDH FROM DONHANG WHERE UPPER(TRIM(MaDH)) = UPPER(?) LIMIT 1',
      [rawCode]
    );
    if (!orders.length) {
      return res.status(404).json({ message: `Không tìm thấy đơn hàng ${rawCode} trong hệ thống` });
    }
    const ord = orders[0];
    if (ord.TrangThaiDH !== 'HoanThanh') {
      const stLabel = STATUS_VI[ord.TrangThaiDH] || ord.TrangThaiDH;
      return res.status(400).json({
        message: `Chỉ được gửi yêu cầu hoàn/đổi hàng sau khi GIANG’S CLOSET xác nhận Hoàn thành đơn hàng (trạng thái hiện tại của đơn ${ord.MaDH}: ${stLabel}).`
      });
    }
    next();
  } catch (err) {
    next(err);
  }
});

// ============================================================
// MUC 3: CHAT TRUC TUYEN GIUA KHACH HANG & SHOP
// ============================================================
router.get('/chat/messages', optionalCustomer, async (req, res, next) => {
  try {
    let phienChat = String(req.query.phienChat || '').trim();
    if (req.customer && !STAFF_ROLES.has(String(req.customer.VaiTro || '').toUpperCase())) {
      phienChat = 'TK_' + req.customer.MaTK;
    }
    if (!phienChat) return res.json({ phienChat: '', messages: [], unreadFromShop: 0 });

    const [messages] = await pool.query(
      'SELECT Id, PhienChat, NguoiGui, TenNguoiGui, NoiDung, DaDoc, NgayGui FROM TINNHAN_CHAT WHERE PhienChat = ? ORDER BY Id ASC LIMIT 120',
      [phienChat]
    );

    if (String(req.query.markRead || '') === '1') {
      await pool.query("UPDATE TINNHAN_CHAT SET DaDoc = 1 WHERE PhienChat = ? AND NguoiGui = 'SHOP' AND DaDoc = 0", [phienChat]);
    }

    const unreadFromShop = messages.filter((m) => m.NguoiGui === 'SHOP' && Number(m.DaDoc) === 0).length;
    res.json({ phienChat, messages, unreadFromShop });
  } catch (err) {
    next(err);
  }
});

router.post('/chat/messages', optionalCustomer, async (req, res, next) => {
  try {
    const noiDung = String(req.body.noiDung || '').trim();
    if (!noiDung) return res.status(400).json({ message: 'Vui lòng nhập nội dung tin nhắn' });
    if (noiDung.length > 1000) return res.status(400).json({ message: 'Tin nhắn tối đa 1000 ký tự' });

    const isCust = req.customer && !STAFF_ROLES.has(String(req.customer.VaiTro || '').toUpperCase());
    const phienChat = isCust
      ? 'TK_' + req.customer.MaTK
      : String(req.body.phienChat || ('GUEST_' + Date.now())).trim().slice(0, 75);
    const maTK = isCust ? String(req.customer.MaTK) : null;
    const tenKhach = isCust
      ? (req.customer.HoTen || req.customer.TenDangNhap || 'Khách hàng')
      : (String(req.body.tenKhach || '').trim() || 'Khách ghé thăm');
    const soDienThoai = isCust
      ? (req.customer.SoDienThoai || '')
      : String(req.body.soDienThoai || '').trim();

    await pool.query(
      `INSERT INTO TINNHAN_CHAT (PhienChat, MaTK, TenKhach, SoDienThoai, NguoiGui, TenNguoiGui, NoiDung, DaDoc)
       VALUES (?, ?, ?, ?, 'KHACH', ?, ?, 0)`,
      [phienChat, maTK, tenKhach, soDienThoai, tenKhach, noiDung]
    );
    res.status(201).json({ message: 'Đã gửi tin nhắn', phienChat });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/chat/unread-count', requireStaff('KHACH_HANG'), async (req, res, next) => {
  try {
    const [[row]] = await pool.query("SELECT COUNT(*) AS unread FROM TINNHAN_CHAT WHERE NguoiGui = 'KHACH' AND DaDoc = 0");
    res.json({ unread: Number(row.unread || 0) });
  } catch (err) {
    next(err);
  }
});

router.get('/admin/chat/conversations', requireStaff('KHACH_HANG'), async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        t.PhienChat,
        MAX(t.TenKhach) AS TenKhach,
        MAX(t.SoDienThoai) AS SoDienThoai,
        MAX(t.MaTK) AS MaTK,
        MAX(t.NgayGui) AS LanCuoi,
        SUM(CASE WHEN t.NguoiGui = 'KHACH' AND t.DaDoc = 0 THEN 1 ELSE 0 END) AS ChuaDoc,
        (SELECT NoiDung FROM TINNHAN_CHAT t2 WHERE t2.PhienChat = t.PhienChat ORDER BY t2.Id DESC LIMIT 1) AS TinCuoi,
        (SELECT NguoiGui FROM TINNHAN_CHAT t3 WHERE t3.PhienChat = t.PhienChat ORDER BY t3.Id DESC LIMIT 1) AS NguoiGuiCuoi
      FROM TINNHAN_CHAT t
      GROUP BY t.PhienChat
      ORDER BY LanCuoi DESC
      LIMIT 100
    `);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.get('/admin/chat/messages/:phienChat', requireStaff('KHACH_HANG'), async (req, res, next) => {
  try {
    const phien = req.params.phienChat;
    await pool.query("UPDATE TINNHAN_CHAT SET DaDoc = 1 WHERE PhienChat = ? AND NguoiGui = 'KHACH' AND DaDoc = 0", [phien]);
    const [messages] = await pool.query(
      'SELECT * FROM TINNHAN_CHAT WHERE PhienChat = ? ORDER BY Id ASC LIMIT 200',
      [phien]
    );
    res.json(messages);
  } catch (err) {
    next(err);
  }
});

router.post('/admin/chat/messages/:phienChat', requireStaff('KHACH_HANG'), async (req, res, next) => {
  try {
    const phien = req.params.phienChat;
    const noiDung = String(req.body.noiDung || '').trim();
    if (!noiDung) return res.status(400).json({ message: 'Vui lòng nhập nội dung trả lời' });

    const [meta] = await pool.query(
      'SELECT TenKhach, SoDienThoai, MaTK FROM TINNHAN_CHAT WHERE PhienChat = ? ORDER BY Id DESC LIMIT 1',
      [phien]
    );
    if (!meta.length) return res.status(404).json({ message: 'Không tìm thấy cuộc hội thoại' });

    await pool.query(
      `INSERT INTO TINNHAN_CHAT (PhienChat, MaTK, TenKhach, SoDienThoai, NguoiGui, TenNguoiGui, NoiDung, DaDoc)
       VALUES (?, ?, ?, ?, 'SHOP', ?, ?, 0)`,
      [phien, meta[0].MaTK, meta[0].TenKhach, meta[0].SoDienThoai, `GIANG’S CLOSET (${req.staff.hoTen})`, noiDung]
    );
    await pool.query("UPDATE TINNHAN_CHAT SET DaDoc = 1 WHERE PhienChat = ? AND NguoiGui = 'KHACH'", [phien]);
    res.status(201).json({ message: 'Đã gửi phản hồi tới khách hàng' });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// MUC 4: DANH GIA SAN PHAM CHI CHO KHACH DA MUA DON HOAN THANH
// ============================================================
async function getEligibleOrdersForProduct(customer, maSP) {
  const conds = ['dh.MaTK = ?'];
  const params = [customer.MaTK];
  if (customer.SoDienThoai && String(customer.SoDienThoai).trim()) {
    conds.push("REPLACE(dh.SoDienThoai, ' ', '') = REPLACE(?, ' ', '')");
    params.push(String(customer.SoDienThoai).trim());
  }
  if (customer.Email && String(customer.Email).trim()) {
    conds.push('LOWER(dh.Email) = LOWER(?)');
    params.push(String(customer.Email).trim());
  }
  params.push(maSP);

  const [bought] = await pool.query(`
    SELECT DISTINCT dh.MaDH, dh.NgayDat
    FROM DONHANG dh
    JOIN CHITIETDONHANG ct ON ct.MaDH = dh.MaDH
    WHERE dh.TrangThaiDH = 'HoanThanh'
      AND (${conds.join(' OR ')})
      AND ct.MaSP = ?
    ORDER BY dh.NgayDat DESC
  `, params);

  if (!bought.length) return { bought: [], pending: [] };

  const [reviewed] = await pool.query(
    'SELECT MaDH FROM DANHGIA_SP WHERE MaSP = ? AND MaTK = ?',
    [maSP, String(customer.MaTK)]
  );
  const doneSet = new Set(reviewed.map((r) => r.MaDH));
  return {
    bought: bought.map((b) => b.MaDH),
    pending: bought.filter((b) => !doneSet.has(b.MaDH)).map((b) => b.MaDH)
  };
}

router.get('/products/:maSP/reviews', optionalCustomer, async (req, res, next) => {
  try {
    const { maSP } = req.params;
    const [reviews] = await pool.query(
      'SELECT Id, MaSP, MaDH, HoTen, SoSao, NoiDung, PhanHoiShop, NgayPhanHoi, NgayTao FROM DANHGIA_SP WHERE MaSP = ? AND TrangThai = 1 ORDER BY NgayTao DESC, Id DESC',
      [maSP]
    );

    const total = reviews.length;
    const avg = total ? Number((reviews.reduce((s, r) => s + Number(r.SoSao), 0) / total).toFixed(1)) : 0;

    let canReview = false;
    let alreadyReviewed = false;
    let eligibleOrders = [];

    if (req.customer) {
      const check = await getEligibleOrdersForProduct(req.customer, maSP);
      eligibleOrders = check.pending;
      canReview = check.pending.length > 0;
      alreadyReviewed = check.bought.length > 0 && check.pending.length === 0;
    }

    res.json({
      maSP,
      avgRating: avg,
      totalReviews: total,
      canReview,
      alreadyReviewed,
      eligibleOrders,
      reviews
    });
  } catch (err) {
    next(err);
  }
});

router.post('/products/:maSP/reviews', requireCustomer, async (req, res, next) => {
  try {
    const { maSP } = req.params;
    const soSao = Number(req.body.soSao);
    const noiDung = String(req.body.noiDung || '').trim();
    const reqMaDH = String(req.body.maDH || '').trim();

    if (!Number.isInteger(soSao) || soSao < 1 || soSao > 5) {
      return res.status(400).json({ message: 'Vui lòng chọn số sao từ 1 đến 5' });
    }
    if (!noiDung || noiDung.length < 3) {
      return res.status(400).json({ message: 'Vui lòng nhập nhận xét (tối thiểu 3 ký tự)' });
    }

    const check = await getEligibleOrdersForProduct(req.customer, maSP);
    if (!check.bought.length) {
      return res.status(403).json({
        message: 'Chỉ khách hàng đã mua và hoàn thành đơn hàng chứa sản phẩm này mới được đánh giá.'
      });
    }
    if (!check.pending.length) {
      return res.status(400).json({ message: 'Bạn đã đánh giá sản phẩm này cho tất cả đơn hàng đã mua.' });
    }

    const targetMaDH = reqMaDH && check.pending.includes(reqMaDH) ? reqMaDH : check.pending[0];
    await pool.query(
      `INSERT INTO DANHGIA_SP (MaSP, MaDH, MaTK, HoTen, SoSao, NoiDung, TrangThai)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [maSP, targetMaDH, String(req.customer.MaTK), req.customer.HoTen || req.customer.TenDangNhap, soSao, noiDung]
    );
    res.status(201).json({ message: 'Cảm ơn bạn đã gửi đánh giá sản phẩm!', maDH: targetMaDH });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Bạn đã đánh giá sản phẩm này cho đơn hàng này rồi' });
    }
    next(err);
  }
});

// Lay danh sach san pham da danh gia cua khach hang (de hien trang thai tren trang ca nhan)
router.get('/customer/my-reviews', requireCustomer, async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      'SELECT MaSP, MaDH, SoSao, NoiDung, NgayTao FROM DANHGIA_SP WHERE MaTK = ? ORDER BY NgayTao DESC',
      [String(req.customer.MaTK)]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.get('/admin/reviews', requireStaff('KHACH_HANG'), async (req, res, next) => {
  try {
    const [rows] = await pool.query(`
      SELECT dg.*, sp.TenSP, sp.AnhChinh
      FROM DANHGIA_SP dg
      LEFT JOIN SANPHAM sp ON dg.MaSP = sp.MaSP
      ORDER BY dg.NgayTao DESC, dg.Id DESC
      LIMIT 200
    `);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

router.patch('/admin/reviews/:id', requireStaff('KHACH_HANG'), async (req, res, next) => {
  try {
    const { phanHoiShop, trangThai } = req.body;
    if (phanHoiShop !== undefined) {
      await pool.query(
        'UPDATE DANHGIA_SP SET PhanHoiShop = ?, NgayPhanHoi = NOW() WHERE Id = ?',
        [String(phanHoiShop).trim(), req.params.id]
      );
    }
    if (trangThai !== undefined) {
      await pool.query(
        'UPDATE DANHGIA_SP SET TrangThai = ? WHERE Id = ?',
        [Number(trangThai) ? 1 : 0, req.params.id]
      );
    }
    res.json({ message: 'Đã cập nhật đánh giá sản phẩm' });
  } catch (err) {
    next(err);
  }
});

// === PRO_REVENUE_REPORT_API ===
function normVi(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .trim();
}

function toYmdVN(val) {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val).slice(0, 10);
  const vn = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  return vn.toISOString().slice(0, 10);
}

router.get('/admin/reports/pro', requireStaff(null), async (req, res, next) => {
  try {
    const nowVN = new Date(Date.now() + 7 * 60 * 60 * 1000);
    const today = nowVN.toISOString().slice(0, 10);
    const defaultFrom = today.slice(0, 8) + '01';
    const isAll = String(req.query.all || '') === '1';
    const from = String(req.query.from || defaultFrom).slice(0, 10);
    const to = String(req.query.to || today).slice(0, 10);

    // 1. Don hang trong ky
    const ordSql = isAll
      ? 'SELECT MaDH, TongTien, TrangThaiDH, NgayDat FROM DONHANG'
      : 'SELECT MaDH, TongTien, TrangThaiDH, NgayDat FROM DONHANG WHERE DATE(NgayDat) BETWEEN ? AND ?';
    const [orders] = await pool.query(ordSql, isAll ? [] : [from, to]);

    const completedOrders = orders.filter((o) => o.TrangThaiDH === 'HoanThanh');
    const processingOrders = orders.filter((o) => ['ChoXacNhan', 'DaXacNhan', 'DangGiao'].includes(o.TrangThaiDH));
    const cancelledOrders = orders.filter((o) => o.TrangThaiDH === 'DaHuy');
    const grossRevenue = completedOrders.reduce((s, o) => s + Number(o.TongTien || 0), 0);

    // 2. Hoa don da xuat trong ky
    let invoices = [];
    try {
      const invSql = isAll
        ? 'SELECT MaHD, MaDH, TongTien, TrangThai, NgayLap FROM HOADON'
        : 'SELECT MaHD, MaDH, TongTien, TrangThai, NgayLap FROM HOADON WHERE DATE(NgayLap) BETWEEN ? AND ?';
      [invoices] = await pool.query(invSql, isAll ? [] : [from, to]);
    } catch {}
    const validInvoices = invoices.filter((h) => !['DA_HUY', 'DaHuy', 'HUY'].includes(String(h.TrangThai || '')));
    const invoiceTotal = validInvoices.reduce((s, h) => s + Number(h.TongTien || 0), 0);

    // 3. Doi soat Hoan hang & Doi san pham tu bang HOANHANG
    let rawReturns = [];
    try {
      [rawReturns] = await pool.query('SELECT * FROM HOANHANG ORDER BY NgayTao DESC');
    } catch {}

    const inRange = (r) => {
      if (isAll) return true;
      const d1 = toYmdVN(r.NgayTao);
      const d2 = toYmdVN(r.NgayXuLy);
      return (d1 && d1 >= from && d1 <= to) || (d2 && d2 >= from && d2 <= to);
    };

    const returnsInPeriod = rawReturns.filter(inRange).map((r) => {
      const loaiRaw = r.LoaiYeuCau || r.HinhThuc || '';
      const loaiNorm = normVi(loaiRaw);
      const isExchange = loaiNorm.includes('doi') && !loaiNorm.includes('hoan tien') && !loaiNorm.includes('hoantien');

      const stRaw = r.TrangThai || '';
      const stNorm = normVi(stRaw).replace(/[\s_-]+/g, '');
      let stage = 'PENDING';
      if (['hoanthanh', 'dahoanthanh', 'dahoantien', 'completed'].includes(stNorm)) stage = 'COMPLETED';
      else if (['daduyet', 'dangxuly', 'approved'].includes(stNorm)) stage = 'APPROVED';
      else if (['tuchoi', 'dahuy', 'rejected'].includes(stNorm)) stage = 'REJECTED';

      const amount = Number(r.SoTienHoan ?? r.TongTienHoan ?? 0);
      let impact = 'NONE';
      let impactLabel = 'Chưa trừ doanh thu';
      if (isExchange) {
        impact = 'EXCHANGE';
        impactLabel = 'Đổi SP — Không trừ doanh thu';
      } else if (stage === 'COMPLETED') {
        impact = 'DEDUCTED';
        impactLabel = 'Đã trừ doanh thu';
      } else if (stage === 'APPROVED') {
        impact = 'PENDING_REFUND';
        impactLabel = 'Chờ nhận hàng & bấm Hoàn thành';
      } else if (stage === 'REJECTED') {
        impact = 'NONE';
        impactLabel = 'Đã từ chối — Không trừ';
      } else {
        impact = 'NONE';
        impactLabel = 'Chờ duyệt — Chưa trừ';
      }

      return {
        maYC: r.MaYC || r.Id,
        maDH: r.MaDH || '',
        loaiYeuCau: loaiRaw || (isExchange ? 'Đổi sản phẩm' : 'Hoàn hàng & Hoàn tiền'),
        isExchange,
        soTienHoan: amount,
        trangThai: stRaw,
        stage,
        impact,
        impactLabel,
        ngayTao: r.NgayTao,
        ngayXuLy: r.NgayXuLy
      };
    });

    const completedRefunds = returnsInPeriod.filter((r) => !r.isExchange && r.stage === 'COMPLETED');
    const approvedRefunds = returnsInPeriod.filter((r) => !r.isExchange && r.stage === 'APPROVED');
    const completedExchanges = returnsInPeriod.filter((r) => r.isExchange && r.stage === 'COMPLETED');

    const refundedAmount = completedRefunds.reduce((s, r) => s + r.soTienHoan, 0);
    const pendingRefundAmount = approvedRefunds.reduce((s, r) => s + r.soTienHoan, 0);
    const exchangeValue = completedExchanges.reduce((s, r) => s + r.soTienHoan, 0);

    // Doanh thu thuan (Thuc thu) = Doanh thu don hoan thanh - Tien da hoan tra khach
    const netRevenue = grossRevenue - refundedAmount;

    // 4. Top san pham ban chay trong ky (tinh cac don khong bi huy)
    const topSql = isAll
      ? `SELECT ct.MaSP, MAX(ct.TenSP) AS TenSP, SUM(ct.SoLuong) AS SoLuongBan,
                SUM(ct.SoLuong * ct.DonGia) AS DoanhSo
         FROM CHITIETDONHANG ct
         JOIN DONHANG dh ON ct.MaDH = dh.MaDH
         WHERE dh.TrangThaiDH != 'DaHuy'
         GROUP BY ct.MaSP
         ORDER BY SoLuongBan DESC, DoanhSo DESC
         LIMIT 10`
      : `SELECT ct.MaSP, MAX(ct.TenSP) AS TenSP, SUM(ct.SoLuong) AS SoLuongBan,
                SUM(ct.SoLuong * ct.DonGia) AS DoanhSo
         FROM CHITIETDONHANG ct
         JOIN DONHANG dh ON ct.MaDH = dh.MaDH
         WHERE dh.TrangThaiDH != 'DaHuy' AND DATE(dh.NgayDat) BETWEEN ? AND ?
         GROUP BY ct.MaSP
         ORDER BY SoLuongBan DESC, DoanhSo DESC
         LIMIT 10`;
    const [topProducts] = await pool.query(topSql, isAll ? [] : [from, to]);

    // 5. Canh bao ton kho thap (<= 5) - tu dong nhan dien bang bien the
    let lowStock = [];
    try {
      const [varCols] = await pool.query(`
        SELECT TABLE_NAME, COLUMN_NAME
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND COLUMN_NAME IN ('TonKho', 'SoLuongTon', 'SoLuong')
          AND TABLE_NAME LIKE '%BIENTHE%'
        LIMIT 1
      `);
      if (varCols.length) {
        const tbl = varCols[0].TABLE_NAME;
        const stockCol = varCols[0].COLUMN_NAME;
        const [rows] = await pool.query(`
          SELECT bt.MaSP, sp.TenSP, bt.MauSac, bt.KichThuoc, bt.\`${stockCol}\` AS TonKho
          FROM \`${tbl}\` bt
          LEFT JOIN SANPHAM sp ON bt.MaSP = sp.MaSP
          WHERE bt.\`${stockCol}\` <= 5
          ORDER BY bt.\`${stockCol}\` ASC
          LIMIT 20
        `);
        lowStock = rows;
      }
    } catch {}

    res.json({
      range: { from, to, isAll },
      summary: {
        netRevenue,
        grossRevenue,
        completedOrderCount: completedOrders.length,
        processingOrderCount: processingOrders.length,
        cancelledOrderCount: cancelledOrders.length,
        invoiceCount: validInvoices.length,
        invoiceTotal,
        refundedCount: completedRefunds.length,
        refundedAmount,
        pendingRefundCount: approvedRefunds.length,
        pendingRefundAmount,
        exchangeCount: completedExchanges.length,
        exchangeValue
      },
      returnsAudit: returnsInPeriod,
      topProducts,
      lowStock
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;