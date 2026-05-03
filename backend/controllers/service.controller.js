
const pool = require('../config/db');
const getAllServices = async (req, res) => {
  try {
    const {
      page     = 1,
      limit    = 10,
      search   = '',
      category = '',
      status   = '',
      sort     = 'created_at',
      order    = 'DESC'
    } = req.query;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const allowedSort = ['id', 'title', 'category', 'status', 'created_at'];
    const sortCol  = allowedSort.includes(sort) ? sort : 'created_at';
    const sortDir  = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
    const conditions = [];
    const params     = [];

    if (search) {
      conditions.push('(title LIKE ? OR description LIKE ?)');
      params.push(`%${search}%`, `%${search}%`);
    }
    if (category) {
      conditions.push('category = ?');
      params.push(category);
    }
    if (status) {
      conditions.push('status = ?');
      params.push(status);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const [countRows] = await pool.query(
      `SELECT COUNT(*) as total FROM services ${where}`,
      params
    );
    const total = countRows[0].total;
    const [services] = await pool.query(
      `SELECT * FROM services ${where} ORDER BY ${sortCol} ${sortDir} LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );
    const [categories] = await pool.query(
      'SELECT DISTINCT category FROM services ORDER BY category'
    );

    res.json({
      success: true,
      data: services,
      pagination: {
        total,
        page:        parseInt(page),
        limit:       parseInt(limit),
        totalPages:  Math.ceil(total / parseInt(limit)),
        hasNext:     offset + services.length < total,
        hasPrev:     parseInt(page) > 1
      },
      categories: categories.map(c => c.category)
    });
  } catch (error) {
    console.error('getAllServices error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch services.' });
  }
};
const getServiceById = async (req, res) => {
  try {
    const { id } = req.params;
    const [rows] = await pool.query('SELECT * FROM services WHERE id = ?', [id]);

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Service not found.' });
    }

    res.json({ success: true, data: rows[0] });
  } catch (error) {
    console.error('getServiceById error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch service.' });
  }
};
const createService = async (req, res) => {
  try {
    const { title, description, image_url, category, status = 'active' } = req.body;

    const [result] = await pool.query(
      'INSERT INTO services (title, description, image_url, category, status) VALUES (?, ?, ?, ?, ?)',
      [title.trim(), description.trim(), image_url || null, category.trim(), status]
    );

    const [newService] = await pool.query('SELECT * FROM services WHERE id = ?', [result.insertId]);

    res.status(201).json({
      success: true,
      message: 'Service created successfully.',
      data: newService[0]
    });
  } catch (error) {
    console.error('createService error:', error);
    res.status(500).json({ success: false, message: 'Failed to create service.' });
  }
};
const updateService = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, image_url, category, status } = req.body;
    const [existing] = await pool.query('SELECT id FROM services WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Service not found.' });
    }

    await pool.query(
      'UPDATE services SET title = ?, description = ?, image_url = ?, category = ?, status = ? WHERE id = ?',
      [title.trim(), description.trim(), image_url || null, category.trim(), status, id]
    );

    const [updated] = await pool.query('SELECT * FROM services WHERE id = ?', [id]);

    res.json({
      success: true,
      message: 'Service updated successfully.',
      data: updated[0]
    });
  } catch (error) {
    console.error('updateService error:', error);
    res.status(500).json({ success: false, message: 'Failed to update service.' });
  }
};
const deleteService = async (req, res) => {
  try {
    const { id } = req.params;

    const [existing] = await pool.query('SELECT id, title FROM services WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: 'Service not found.' });
    }

    await pool.query('DELETE FROM services WHERE id = ?', [id]);

    res.json({
      success: true,
      message: `Service "${existing[0].title}" deleted successfully.`,
      deletedId: parseInt(id)
    });
  } catch (error) {
    console.error('deleteService error:', error);
    res.status(500).json({ success: false, message: 'Failed to delete service.' });
  }
};
const getStats = async (req, res) => {
  try {
    const [[{ total }]]    = await pool.query('SELECT COUNT(*) as total FROM services');
    const [[{ active }]]   = await pool.query("SELECT COUNT(*) as active FROM services WHERE status='active'");
    const [[{ inactive }]] = await pool.query("SELECT COUNT(*) as inactive FROM services WHERE status='inactive'");
    const [byCategory]     = await pool.query('SELECT category, COUNT(*) as count FROM services GROUP BY category');

    res.json({
      success: true,
      data: { total, active, inactive, byCategory }
    });
  } catch (error) {
    console.error('getStats error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch stats.' });
  }
};

module.exports = { getAllServices, getServiceById, createService, updateService, deleteService, getStats };