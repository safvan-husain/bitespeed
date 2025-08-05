import mysql from 'mysql2/promise';

let pool: mysql.Pool | any;

export const DB = {
  init: (config?: mysql.PoolOptions) => {
    if (config) {
      pool = mysql.createPool(config);
    } else {
      pool = mysql.createPool({
        host:     process.env.DB_HOST ?? 'localhost',
        port:     Number(process.env.DB_PORT) || 3306,
        user:     process.env.DB_USER ?? 'root',
        password: process.env.DB_PASS ?? '',
        database: process.env.DB_NAME ?? 'bitespeed',
      });
    }
  },
  get pool() {
    if (!pool) {
      throw new Error('DB not initialized');
    }
    return pool;
  },
  set pool(newPool: any) {
    pool = newPool;
  },
  query: (sql: string, params?: any[]) => pool.query(sql, params),
};
