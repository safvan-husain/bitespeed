import { pool } from '../config/db';
import fs from 'fs';
import path from 'path';

export async function initializeDatabase() {
  try {
    console.log('Initializing database...');
    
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