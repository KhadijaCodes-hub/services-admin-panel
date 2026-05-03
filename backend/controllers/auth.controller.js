
const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const pool   = require('../config/db');

const JWT_SECRET  = process.env.JWT_SECRET  || 'fallback_secret_key_change_me';
const JWT_EXPIRES = process.env.JWT_EXPIRES_IN || '24h';
const login = async (req, res) => {
  try {
    const { username, password } = req.body;
    const [users] = await pool.query(
      'SELECT * FROM admin_users WHERE username = ?', [username.trim()]
    );

    if (users.length === 0) {
      return res.status(401).json({ success: false, message: 'Invalid username or password.' });
    }

    const user = users[0];
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid username or password.' });
    }
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES }
    );
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); 
    await pool.query(
      'INSERT INTO admin_sessions (user_id, token, expires_at) VALUES (?, ?, ?)',
      [user.id, token, expiresAt]
    );

    res.json({
      success: true,
      message: `Welcome back, ${user.username}!`,
      token,
      user: { id: user.id, username: user.username, role: user.role }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Login failed. Please try again.' });
  }
};
const logout = async (req, res) => {
  try {
    await pool.query('DELETE FROM admin_sessions WHERE token = ?', [req.token]);
    res.json({ success: true, message: 'Logged out successfully.' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ success: false, message: 'Logout failed.' });
  }
};
const getMe = async (req, res) => {
  res.json({
    success: true,
    user: req.user
  });
};
const register = async (req, res) => {
  try {
    const { username, password, role = 'admin' } = req.body;
    const [existing] = await pool.query('SELECT id FROM admin_users WHERE username = ?', [username]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: 'Username already exists.' });
    }
    const hashed = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      'INSERT INTO admin_users (username, password, role) VALUES (?, ?, ?)',
      [username.trim(), hashed, role]
    );

    res.status(201).json({
      success: true,
      message: 'Admin user created successfully.',
      data: { id: result.insertId, username, role }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: 'Registration failed.' });
  }
};

module.exports = { login, logout, getMe, register };