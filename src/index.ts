import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
dotenv.config();

import { initializeDatabase, testConnection } from './database/init';
import { ContactRepository } from './database/ContactRepository';
import { IdentifyController } from './controllers/IdentifyController';



const app = express();
const PORT = process.env.PORT ?? 3000;

app.use(express.json());

// Initialize database on startup
async function startServer() {
    try {
       

        // Initialize database tables
        await initializeDatabase();

 // Test database connection
        const isConnected = await testConnection();
        if (!isConnected) {
            console.error('Failed to connect to database. Please check your configuration.');
            process.exit(1);
        }

        // Start the server
        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error('Failed to start server:', error);
        process.exit(1);
    }
}

app.get('/', (req: Request, res: Response) => {
    res.send('Hello from TypeScript backend!');
});

app.post('/identify', IdentifyController.identify);

// Basic contact endpoints for testing
const contactRepo = new ContactRepository();


startServer();
