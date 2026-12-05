const compression = require('compression');
const path = require('path');
const express = require('express');
const cors = require('cors');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const engagementRoutes = require('./src/routes/engagement');
const extendedRoutes = require('./src/routes/extended');
const apiRoutes = require('./src/routes/api');

const app = express();
app.use(compression({ level: 6, threshold: 1024 }));
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ ok: true, brand: 'GIANG’S CLOSET', time: new Date().toISOString() });
});

app.use('/api', engagementRoutes);
app.use('/api', extendedRoutes);
app.use('/api', apiRoutes);

app.use(express.static(path.join(__dirname, '../frontend')));
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

app.use((err, req, res, next) => {
  console.error('API Error:', err.message);
  res.status(500).json({ message: err.message || 'Lỗi máy chủ' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Server GIANG’S CLOSET dang chay tai http://localhost:${PORT}`);
});