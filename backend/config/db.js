
const mysql = require('mysql2/promise');

const dbConfig = {
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 3306,
  user:     process.env.DB_USER     || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME     || 'services_admin',
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0,
  acquireTimeout:     60000,
  timeout:            60000,
  charset:            'utf8mb4'
};
const pool = mysql.createPool(dbConfig);
(async () => {
  try {
    const conn = await pool.getConnection();
    console.log('✅ MySQL Connected:', dbConfig.host, '| DB:', dbConfig.database);
    conn.release();
  } catch (err) {
    console.error('❌ MySQL Connection Failed:', err.message);
    console.error('   Check your .env file and make sure MySQL is running.');
    process.exit(1);
  }
})();

module.exports = pool;