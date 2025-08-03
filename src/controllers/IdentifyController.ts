import { Request, Response } from 'express';
import { validateCreateContactRequest, onCatchError } from '../validation/contacts.validation';

export class IdentifyController {
  static async identify(req: Request, res: Response): Promise<void> {
    try {
      // Validate the request body
      const validatedData = validateCreateContactRequest(req.body);
      
      // TODO: Add service call here later
      // For now, just return the validated data
      res.status(200).json({
        message: 'Request validated successfully',
        data: validatedData
      });
    } catch (error) {
      onCatchError(error as Error, res);
    }
  }
} 