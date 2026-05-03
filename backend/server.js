
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const uploadDir = path.join(__dirname, process.env.UPLOAD_DIR || 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });
app.use(cors({
  origin: [
    'http://localhost:5500',
    'http://127.0.0.1:5500',
    'http://localhost:3000',
    'null' 
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(morgan('dev'));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/admin', express.static(path.join(__dirname, '../frontend')));
const authRoutes    = require('./routes/auth.routes');
const serviceRoutes = require('./routes/service.routes');
const uploadRoutes  = require('./routes/upload.routes');

app.use('/api/auth',     authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/upload',   uploadRoutes);
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Services Admin API is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.path} not found`
  });
});
app.use((err, req, res, next) => {
  console.error('Global Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});
app.listen(PORT, () => {
  console.log('');
  console.log('╔════════════════════════════════════════╗');
  console.log('║   Services Admin Panel - API Server    ║');
  console.log('╠════════════════════════════════════════╣');
  console.log(`║  🚀 Server: http://localhost:${PORT}       ║`);
  console.log(`║  📊 Health: http://localhost:${PORT}/api/health ║`);
  console.log('╚════════════════════════════════════════╝');
  console.log('');
});

module.exports = app;