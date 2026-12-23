const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

let pool = null;

function getDbConfig(includeDatabase = true) {
  const cfg = {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    multipleStatements: false,
  };
  if (includeDatabase) {
    cfg.database = process.env.DB_NAME || 'drivemate_db';
  }
  return cfg;
}

function getPool() {
  if (!pool) {
    pool = mysql.createPool(getDbConfig(true));
  }
  return pool;
}

async function query(sql, params = []) {
  const [rows] = await getPool().execute(sql, params);
  return rows;
}

async function withTransaction(fn) {
  const connection = await getPool().getConnection();
  try {
    await connection.beginTransaction();
    const result = await fn(connection);
    await connection.commit();
    return result;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function initializeDatabaseSchema() {
  const dbName = process.env.DB_NAME || 'drivemate_db';
  const bootstrapConn = await mysql.createConnection({
    ...getDbConfig(false),
    multipleStatements: true,
  });

  try {
    const sqlPath = path.join(__dirname, '..', 'database', 'drivemate_db.sql');
    let schemaSql = fs.readFileSync(sqlPath, 'utf8');
    schemaSql = schemaSql
      .replace(/`drivemate_db`/g, `\`${dbName}\``);
    await bootstrapConn.query(schemaSql);
  } finally {
    await bootstrapConn.end();
  }
}

async function connectDB() {
  const dbName = process.env.DB_NAME || 'drivemate_db';
  await initializeDatabaseSchema();

  const conn = await getPool().getConnection();
  try {
    await conn.ping();
    console.log(
      `MySQL Connected (WampServer): ${process.env.DB_HOST || 'localhost'}:${
        process.env.DB_PORT || 3306
      }/${dbName}`
    );
  } finally {
    conn.release();
  }
  return getPool();
}

async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}

module.exports = {
  connectDB,
  getPool,
  query,
  withTransaction,
  initializeDatabaseSchema,
  closePool,
};
