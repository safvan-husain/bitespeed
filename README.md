# Contact Management System

This project implements a Contact table with the following schema:

```sql
CREATE TABLE Contact (
  id INT PRIMARY KEY AUTO_INCREMENT,
  phoneNumber VARCHAR(20),
  email VARCHAR(255),
  linkedId INT,
  linkPrecedence ENUM('primary', 'secondary') NOT NULL,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deletedAt DATETIME NULL
);
```

## Setup

1. **Environment Variables**: Create a `.env` file in the root directory:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASS=your_password
DB_NAME=bitespeed
PORT=3000
```

2. **Install Dependencies**:
```bash
npm install
```

3. **Start the Server**:
```bash
npm start
```

The server will automatically:
- Test the database connection
- Create the Contact table if it doesn't exist
- Start the Express server

## API Endpoints

### Create Contact
```bash
POST /contacts
Content-Type: application/json

{
  "phoneNumber": "+1234567890",
  "email": "john@example.com",
  "linkPrecedence": "primary"
}
```

### Get All Contacts
```bash
GET /contacts
```

### Get Contact by ID
```bash
GET /contacts/:id
```

## Database Features

- **Auto-incrementing ID**: Primary key that automatically increments
- **Soft Delete**: Records are marked as deleted with `deletedAt` timestamp instead of being physically removed
- **Timestamps**: Automatic `createdAt` and `updatedAt` timestamps
- **Indexing**: Optimized indexes on frequently queried fields
- **Link Precedence**: Supports primary and secondary contact linking

## TypeScript Types

The project includes comprehensive TypeScript interfaces:

- `Contact`: Main contact interface
- `ContactCreateInput`: For creating new contacts
- `ContactUpdateInput`: For updating existing contacts

## Repository Pattern

The `ContactRepository` class provides methods for:
- Creating contacts
- Finding contacts by various criteria
- Updating contacts
- Soft deleting contacts
- Finding linked contacts

## File Structure

```
src/
├── config/
│   └── db.ts              # Database configuration
├── database/
│   ├── ContactRepository.ts    # Contact data access layer
│   ├── init.ts                 # Database initialization
│   └── migrations/
│       └── create_contacts_table.sql  # SQL migration
├── models/
│   └── Contact.ts          # TypeScript interfaces
└── index.ts               # Main application file
``` 