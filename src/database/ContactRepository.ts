import { Contact, ContactCreateInput, ContactUpdateInput } from '../models/Contact';
import { Database } from 'sqlite3';
import { DB } from '../config/db';
import { Pool } from 'mysql2/promise';

export class ContactRepository {
    private db: Database | Pool;

    constructor(db?: Database) {
        if (db) {
            this.db = db;
        } else {
            this.db = DB.pool;
        }
    }

    private isSqlite(db: Database | Pool): db is Database {
        return (db as any).run !== undefined;
    }
    async create(contact: ContactCreateInput): Promise<Contact> {
        if (this.isSqlite(this.db)) {
            const result = await new Promise<any>((resolve, reject) => {
                this.db.run(
                    'INSERT INTO Contact (phoneNumber, email, linkedId, linkPrecedence) VALUES (?, ?, ?, ?)',
                    [contact.phoneNumber ?? null, contact.email ?? null, contact.linkedId ?? null, contact.linkPrecedence ?? null],
                    function (err) {
                        if (err) {
                            reject(err);
                        } else {
                            resolve(this);
                        }
                    }
                );
            });

            return {
                id: result.lastID,
                ...contact,
                createdAt: new Date(),
                updatedAt: new Date(),
                deletedAt: null,
            };
        } else {
            const [result] = await (this.db as Pool).execute(
                'INSERT INTO Contact (phoneNumber, email, linkedId, linkPrecedence) VALUES (?, ?, ?, ?)',
                [contact.phoneNumber ?? null, contact.email ?? null, contact.linkedId ?? null, contact.linkPrecedence ?? null]
            );

            const insertResult = result as any;
            return {
                id: insertResult.insertId,
                ...contact,
                createdAt: new Date(),
                updatedAt: new Date(),
                deletedAt: null,
            };
        }
    }

    async findById(id: number): Promise<Contact | null> {
        if (this.isSqlite(this.db)) {
            return new Promise((resolve, reject) => {
                this.db.get(
                    'SELECT * FROM Contact WHERE id = ? AND deletedAt IS NULL',
                    [id],
                    (err, row) => {
                        if (err) {
                            reject(err);
                        } else {
                            resolve(row as Contact);
                        }
                    }
                );
            });
        } else {
            const [rows] = await (this.db as Pool).execute(
                'SELECT * FROM Contact WHERE id = ? AND deletedAt IS NULL',
                [id]
            );

            const contacts = rows as Contact[];
            return contacts.length > 0 ? contacts[0] as Contact : null;
        }
    }

    async findByEmail(email: string): Promise<Contact[]> {
        if (this.isSqlite(this.db)) {
            return new Promise((resolve, reject) => {
                this.db.all(
                    'SELECT * FROM Contact WHERE email = ? AND deletedAt IS NULL ORDER BY createdAt ASC',
                    [email],
                    (err, rows) => {
                        if (err) {
                            reject(err);
                        } else {
                            resolve(rows as Contact[]);
                        }
                    }
                );
            });
        } else {
            const [rows] = await (this.db as Pool).execute(
                'SELECT * FROM Contact WHERE email = ? AND deletedAt IS NULL ORDER BY createdAt ASC',
                [email]
            );

            return (rows ?? []) as Contact[];
        }
    }

    async findByPhoneNumber(phoneNumber: string): Promise<Contact[]> {
        if (this.isSqlite(this.db)) {
            return new Promise((resolve, reject) => {
                this.db.all(
                    'SELECT * FROM Contact WHERE phoneNumber = ? AND deletedAt IS NULL ORDER BY createdAt ASC',
                    [phoneNumber],
                    (err, rows) => {
                        if (err) {
                            reject(err);
                        } else {
                            resolve(rows as Contact[]);
                        }
                    }
                );
            });
        } else {
            const [rows] = await (this.db as Pool).execute(
                'SELECT * FROM Contact WHERE phoneNumber = ? AND deletedAt IS NULL ORDER BY createdAt ASC',
                [phoneNumber]
            );

            return (rows ?? []) as Contact[];
        }
    }

    async findByLinkedId(linkedId: number): Promise<Contact[]> {
        if (this.isSqlite(this.db)) {
            return new Promise((resolve, reject) => {
                this.db.all(
                    'SELECT * FROM Contact WHERE linkedId = ? AND deletedAt IS NULL ORDER BY createdAt ASC',
                    [linkedId],
                    (err, rows) => {
                        if (err) {
                            reject(err);
                        } else {
                            resolve(rows as Contact[]);
                        }
                    }
                );
            });
        } else {
            const [rows] = await (this.db as Pool).execute(
                'SELECT * FROM Contact WHERE linkedId = ? AND deletedAt IS NULL ORDER BY createdAt ASC',
                [linkedId]
            );

            return (rows as []) as Contact[];
        }
    }

    async findPrimaryContacts(): Promise<Contact[]> {
        if (this.isSqlite(this.db)) {
            return new Promise((resolve, reject) => {
                this.db.all(
                    'SELECT * FROM Contact WHERE linkPrecedence = "primary" AND deletedAt IS NULL ORDER BY createdAt ASC',
                    (err, rows) => {
                        if (err) {
                            reject(err);
                        } else {
                            resolve(rows as Contact[]);
                        }
                    }
                );
            });
        } else {
            const [rows] = await (this.db as Pool).execute(
                'SELECT * FROM Contact WHERE linkPrecedence = "primary" AND deletedAt IS NULL ORDER BY createdAt ASC'
            );

            return (rows ?? []) as Contact[];
        }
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

        if (this.isSqlite(this.db)) {
            await new Promise<void>((resolve, reject) => {
                this.db.run(
                    `UPDATE Contact
                     SET ${updateFields.join(', ')}
                     WHERE id = ?
                       AND deletedAt IS NULL`,
                    values,
                    (err) => {
                        if (err) {
                            reject(err);
                        } else {
                            resolve();
                        }
                    }
                );
            });
        } else {
            await (this.db as Pool).execute(
                `UPDATE Contact
                 SET ${updateFields.join(', ')}
                 WHERE id = ?
                   AND deletedAt IS NULL`,
                values
            );
        }

        return this.findById(id);
    }

    async softDelete(id: number): Promise<boolean> {
        if (this.isSqlite(this.db)) {
            const result = await new Promise<any>((resolve, reject) => {
                this.db.run(
                    'UPDATE Contact SET deletedAt = CURRENT_TIMESTAMP WHERE id = ? AND deletedAt IS NULL',
                    [id],
                    function (err) {
                        if (err) {
                            reject(err);
                        } else {
                            resolve(this);
                        }
                    }
                );
            });

            return result.changes > 0;
        } else {
            const [result] = await (this.db as Pool).execute(
                'UPDATE Contact SET deletedAt = CURRENT_TIMESTAMP WHERE id = ? AND deletedAt IS NULL',
                [id]
            );

            const updateResult = result as any;
            return updateResult.affectedRows > 0;
        }
    }

    async findAll(): Promise<Contact[]> {
        if (this.isSqlite(this.db)) {
            return new Promise((resolve, reject) => {
                this.db.all(
                    'SELECT * FROM Contact WHERE deletedAt IS NULL ORDER BY createdAt ASC',
                    (err, rows) => {
                        if (err) {
                            reject(err);
                        } else {
                            resolve(rows as Contact[]);
                        }
                    }
                );
            });
        } else {
            const [rows] = await (this.db as Pool).execute(
                'SELECT * FROM Contact WHERE deletedAt IS NULL ORDER BY createdAt ASC'
            );

            return (rows ?? []) as Contact[];
        }
    }

    async findLinkedContacts(primaryId: number): Promise<Contact[]> {
        if (this.isSqlite(this.db)) {
            return new Promise((resolve, reject) => {
                this.db.all(
                    `SELECT *
                     FROM Contact
                     WHERE (id = ? OR linkedId = ?)
                       AND deletedAt IS NULL
                     ORDER BY linkPrecedence ASC, createdAt ASC`,
                    [primaryId, primaryId],
                    (err, rows) => {
                        if (err) {
                            reject(err);
                        } else {
                            resolve(rows as Contact[]);
                        }
                    }
                );
            });
        } else {
            const [rows] = await (this.db as Pool).execute(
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
} 