const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

let pool = null;

function getDbConfig(includeDatabase = true) {
  const host = process.env.DB_HOST || process.env.MYSQLHOST || 'localhost';
  const port = Number(process.env.DB_PORT || process.env.MYSQLPORT) || 3306;
  const user = process.env.DB_USER || process.env.MYSQLUSER || 'root';
  const password =
    process.env.DB_PASSWORD !== undefined
      ? process.env.DB_PASSWORD
      : process.env.MYSQLPASSWORD !== undefined
      ? process.env.MYSQLPASSWORD
      : '';
  const database = process.env.DB_NAME || process.env.MYSQLDATABASE || 'drivemate_db';

  const cfg = {
    host,
    port,
    user,
    password,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    multipleStatements: false,
  };
  if (includeDatabase) {
    cfg.database = database;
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

async function ensureDriverDocumentBlobColumns(conn, dbName) {
  const [cols] = await conn.query(
    `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'drivers' AND COLUMN_NAME IN ('license_doc_data', 'identity_doc_data')`,
    [dbName]
  );
  const existing = new Set(cols.map((c) => c.COLUMN_NAME));
  if (!existing.has('license_doc_data')) {
    await conn.query('ALTER TABLE `drivers` ADD COLUMN `license_doc_data` LONGBLOB NULL AFTER `license_doc_mime`');
  }
  if (!existing.has('identity_doc_data')) {
    await conn.query('ALTER TABLE `drivers` ADD COLUMN `identity_doc_data` LONGBLOB NULL AFTER `identity_doc_mime`');
  }
}

async function initializeDatabaseSchema() {
  const dbName = process.env.DB_NAME || process.env.MYSQLDATABASE || 'drivemate_db';
  const sqlPath = path.join(__dirname, '..', 'database', 'drivemate_db.sql');
  const rawSql = fs.readFileSync(sqlPath, 'utf8');
  const fullSql = rawSql.replace(/`drivemate_db`/g, `\`${dbName}\``);

  const bootstrapConn = await mysql.createConnection({
    ...getDbConfig(false),
    multipleStatements: true,
  });

  try {
    await bootstrapConn.query(fullSql);
    await bootstrapConn.query(`USE \`${dbName}\``);
    await ensureDriverDocumentBlobColumns(bootstrapConn, dbName);
  } catch (err) {
    // Managed MySQL providers (e.g. Railway) pre-create the database and may restrict CREATE DATABASE
    if (err.code === 'ER_DBACCESS_DENIED_ERROR' || err.code === 'ER_ACCESS_DENIED_ERROR') {
      const tableOnlySql = rawSql
        .replace(/CREATE DATABASE IF NOT EXISTS[\s\S]*?;\s*/i, '')
        .replace(/USE\s+`?drivemate_db`?\s*;\s*/i, '');
      const directConn = await mysql.createConnection({
        ...getDbConfig(true),
        multipleStatements: true,
      });
      try {
        await directConn.query(tableOnlySql);
        await ensureDriverDocumentBlobColumns(directConn, dbName);
      } finally {
        await directConn.end();
      }
    } else {
      throw err;
    }
  } finally {
    await bootstrapConn.end();
  }
}

async function connectDB() {
  const dbName = process.env.DB_NAME || process.env.MYSQLDATABASE || 'drivemate_db';
  await initializeDatabaseSchema();

  const conn = await getPool().getConnection();
  try {
    await conn.ping();
    console.log(
      `MySQL Connected: ${process.env.DB_HOST || process.env.MYSQLHOST || 'localhost'}:${
        process.env.DB_PORT || process.env.MYSQLPORT || 3306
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
