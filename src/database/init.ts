import { pool } from '../config/db';
import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';

export async function initializeDatabase() {
  try {
    console.log('Initializing database...');
    
    // Create a connection without specifying database to create it if it doesn't exist
    const dbName = process.env.DB_NAME ?? 'bitespeed';
    const createDbPool = mysql.createPool({
      host: process.env.DB_HOST ?? 'localhost',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER ?? 'root',
      password: process.env.DB_PASS ?? '',
    });
    
    // Create database if it doesn't exist
    await createDbPool.execute(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
    console.log(`Database '${dbName}' created or already exists`);
    
    // Close the temporary pool
    await createDbPool.end();
    
    // Read the migration SQL file
    const migrationPath = path.join(__dirname, 'migrations', 'create_contacts_table.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
    
    // Execute the migration
    await pool.execute(migrationSQL);
    
    console.log('Database initialized successfully!');
  } catch (error) {
    console.error('Error initializing database:', error);
    throw error;
  }
}

export async function testConnection() {
  try {
    const [rows] = await pool.execute('SELECT 1 as test');
    console.log('Database connection successful!');
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    return false;
  }
} 