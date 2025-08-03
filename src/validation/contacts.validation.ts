import { z } from 'zod';
import { Response } from 'express';

// Schema for creating a contact - requires either phoneNumber or email
export const createContactRequestSchema = z.object({
    phoneNumber: z.string().optional(),
    email: z.string().email().optional(),
}).refine(
    (data) => data.phoneNumber || data.email,
    {
        message: "Either phoneNumber or email is required",
        path: ["phoneNumber", "email"], // This will show the error on both fields
    }
);

// Schema for validating the identify response structure
export const identifyResponseSchema = z.object({
    contact: z.object({
        primaryContatctId: z.number(),
        emails: z.array(z.string()),
        phoneNumbers: z.array(z.string()),
        secondaryContactIds: z.array(z.number())
    })
});

// Type inference for TypeScript
export type CreateContactRequest = z.infer<typeof createContactRequestSchema>;
export type IdentifyResponse = z.infer<typeof identifyResponseSchema>;

// Validation functions
export const validateCreateContactRequest = (data: unknown) => {
    return createContactRequestSchema.parse(data);
};

export const validateIdentifyResponse = (data: unknown) => {
    return identifyResponseSchema.parse(data);
};

export class AppError extends Error {
    constructor(message: string, public statusCode: number) {
        super(message);
        this.statusCode = statusCode;
    }
}

export const onCatchError = (err: Error, res: Response) => {
    if (err instanceof AppError) {
        res.status(err.statusCode).json({ message: err.message });
    } else {
        res.status(500).json({ message: 'Internal server error' });
    }
}

