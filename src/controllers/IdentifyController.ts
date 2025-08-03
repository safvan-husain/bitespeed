import { Request, Response } from 'express';
import { validateCreateContactRequest, onCatchError } from '../validation/contacts.validation';
import { IdentifyService } from '../services/IdentifyService';

export class IdentifyController {
  static async identify(req: Request, res: Response): Promise<void> {
    try {
      // Validate the request body
      const validatedData = validateCreateContactRequest(req.body);
      
      // Use the IdentifyService to process the request
      const identifyService = new IdentifyService();
      const result = await identifyService.identify(validatedData);
      
      res.status(200).json(result);
    } catch (error) {
      onCatchError(error as Error, res);
    }
  }
} 