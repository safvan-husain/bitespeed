import {pool} from '../config/db';
import {Contact, ContactCreateInput, ContactUpdateInput} from '../models/Contact';

export class ContactRepository {
    async create(contact: ContactCreateInput): Promise<Contact> {
        const [result] = await pool.execute(
            'INSERT INTO Contact (phoneNumber, email, linkedId, linkPrecedence) VALUES (?, ?, ?, ?)',
            [contact.phoneNumber ?? null, contact.email ?? null, contact.linkedId ?? null, contact.linkPrecedence ?? null]
        );

        const insertResult = result as any;
        return this.findById(insertResult.insertId) as Promise<Contact>;
    }

    async findById(id: number): Promise<Contact | null> {
        const [rows] = await pool.execute(
            'SELECT * FROM Contact WHERE id = ? AND deletedAt IS NULL',
            [id]
        );

        const contacts = rows as Contact[];
        return contacts.length > 0 ? contacts[0] as Contact : null;
    }

    async findByEmail(email: string): Promise<Contact[]> {
        const [rows] = await pool.execute(
            'SELECT * FROM Contact WHERE email = ? AND deletedAt IS NULL ORDER BY createdAt ASC',
            [email]
        );

        return (rows ?? []) as Contact[];
    }

    async findByPhoneNumber(phoneNumber: string): Promise<Contact[]> {
        const [rows] = await pool.execute(
            'SELECT * FROM Contact WHERE phoneNumber = ? AND deletedAt IS NULL ORDER BY createdAt ASC',
            [phoneNumber]
        );

        return (rows ?? []) as Contact[];
    }

    async findByLinkedId(linkedId: number): Promise<Contact[]> {
        const [rows] = await pool.execute(
            'SELECT * FROM Contact WHERE linkedId = ? AND deletedAt IS NULL ORDER BY createdAt ASC',
            [linkedId]
        );

        return (rows as []) as Contact[];
    }

    async findPrimaryContacts(): Promise<Contact[]> {
        const [rows] = await pool.execute(
            'SELECT * FROM Contact WHERE linkPrecedence = "primary" AND deletedAt IS NULL ORDER BY createdAt ASC'
        );

        return (rows ?? []) as Contact[];
    }

    async update(id: number, contact: ContactUpdateInput): Promise<Contact | null> {
        const updateFields: string[] = [];
        const values: any[] = [];

        if (contact.phoneNumber !== undefined) {
            updateFields.push('phoneNumber = ?');
            values.push(contact.phoneNumber);
        }
        if (contact.email !== undefined) {
            updateFields.push('email = ?');
            values.push(contact.email);
        }
        if (contact.linkedId !== undefined) {
            updateFields.push('linkedId = ?');
            values.push(contact.linkedId);
        }
        if (contact.linkPrecedence !== undefined) {
            updateFields.push('linkPrecedence = ?');
            values.push(contact.linkPrecedence);
        }

        if (updateFields.length === 0) {
            return this.findById(id);
        }

        values.push(id);

        await pool.execute(
            `UPDATE Contact
             SET ${updateFields.join(', ')}
             WHERE id = ?
               AND deletedAt IS NULL`,
            values
        );

        return this.findById(id);
    }

    async softDelete(id: number): Promise<boolean> {
        const [result] = await pool.execute(
            'UPDATE Contact SET deletedAt = CURRENT_TIMESTAMP WHERE id = ? AND deletedAt IS NULL',
            [id]
        );

        const updateResult = result as any;
        return updateResult.affectedRows > 0;
    }

    async findAll(): Promise<Contact[]> {
        const [rows] = await pool.execute(
            'SELECT * FROM Contact WHERE deletedAt IS NULL ORDER BY createdAt ASC'
        );

        return (rows ?? []) as Contact[];
    }

    async findLinkedContacts(primaryId: number): Promise<Contact[]> {
        const [rows] = await pool.execute(
            `SELECT *
             FROM Contact
             WHERE (id = ? OR linkedId = ?)
               AND deletedAt IS NULL
             ORDER BY linkPrecedence ASC, createdAt ASC`,
            [primaryId, primaryId]
        );

        return (rows ?? []) as Contact[];
    }
} 