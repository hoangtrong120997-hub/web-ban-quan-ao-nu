const jwt = require('jsonwebtoken');

function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Vui lòng đăng nhập quản trị' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'jm_fashion_secret_2026');
    if (decoded.vaiTro !== 'admin') {
      return res.status(403).json({ message: 'Không có quyền quản trị' });
    }
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ message: 'Phiên đăng nhập đã hết hạn' });
  }
}

module.exports = { requireAdmin };