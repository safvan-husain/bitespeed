import { Request, Response } from 'express';
import { IdentifyController } from '../IdentifyController';
import { jest, describe, it, expect, beforeEach, beforeAll, afterAll } from '@jest/globals';
import { DB } from '../../config/db';
import * as fs from 'fs';
import * as path from 'path';
import sqlite3 from 'sqlite3';

// Mock the validation function
jest.mock('../../validation/contacts.validation', () => ({
  validateCreateContactRequest: jest.fn(),
  onCatchError: jest.fn(),
}));

describe('IdentifyController', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockJson: jest.Mock;
  let mockStatus: jest.Mock;
  let db: sqlite3.Database;
  let identifyService: any;

  beforeAll((done) => {
    db = new sqlite3.Database(':memory:', (err) => {
      if (err) {
        return done(err);
      }
      DB.init({} as any);
      DB.pool = db as any;
      let migrationScript = fs.readFileSync(path.join(__dirname, '../../database/migrations/create_contacts_table.sql'), 'utf8');

      migrationScript = migrationScript.replace(/ON UPDATE CURRENT_TIMESTAMP/g, '');

      // Extract lines starting with "INDEX"
      const indexLines = migrationScript.match(/INDEX .*/g) || [];

      // Remove lines starting with "INDEX" from the migration script
      migrationScript = migrationScript.replace(/INDEX .*/g, '');

      // Remove the trailing comma from the last column definition
      migrationScript = migrationScript.replace(/,\s*\);/g, ');');

      db.exec(migrationScript, (err) => {
        if (err) {
          return done(err);
        }

        // Create indexes separately
        const createIndexStatements = indexLines.map(line => {
          const match = line.match(/INDEX\s+(\w+)\s+\((.*?)\)/);
          if (match) {
            const indexName = match[1];
            const columns = match[2];
            return `CREATE INDEX ${indexName} ON Contact (${columns});`;
          }
          return '';
        }).join(' ');

        db.exec(createIndexStatements, (err) => {
          if (err) {
            return done(err);
          }

          const contactRepository = new (require('../../database/ContactRepository').ContactRepository)(db);
          identifyService = new (require('../../services/IdentifyService').IdentifyService)(contactRepository);
          done();
        });
      });
    });
  }, 10000);

  afterAll((done) => {
    db.close(done);
  });


  beforeEach(() => {
    mockJson = jest.fn().mockReturnThis();
    mockStatus = jest.fn().mockReturnThis();
    
    mockRequest = {
      body: {},
    };
    
    mockResponse = {
      json: mockJson as any,
      status: mockStatus as any,
    };

    // Clear all mocks before each test
    jest.clearAllMocks();
  });

  describe('identify', () => {
    it('should return 200 with validated data when request body is valid', async () => {
      // Arrange
      const validData = { email: 'test@example.com' };
      const { validateCreateContactRequest } = require('../../validation/contacts.validation');
      (validateCreateContactRequest as jest.Mock).mockReturnValue(validData);
      
      mockRequest.body = validData;

      const response = await identifyService.identify(validData);

      // Act
      await IdentifyController.identify(mockRequest as Request, mockResponse as Response);

      // Assert
      expect(validateCreateContactRequest).toHaveBeenCalledWith(validData);
      expect(mockStatus).toHaveBeenCalledWith(200);
      expect(mockJson).toHaveBeenCalledWith(response);
    });

    it('should return 200 with validated data when request has phone number', async () => {
      // Arrange
      const validData = { phoneNumber: '+1234567890' };
      const { validateCreateContactRequest } = require('../../validation/contacts.validation');
      (validateCreateContactRequest as jest.Mock).mockReturnValue(validData);
      
      mockRequest.body = validData;

      const response = await identifyService.identify(validData);

      // Act
      await IdentifyController.identify(mockRequest as Request, mockResponse as Response);

      // Assert
      expect(validateCreateContactRequest).toHaveBeenCalledWith(validData);
      expect(mockStatus).toHaveBeenCalledWith(200);
      expect(mockJson).toHaveBeenCalledWith(response);
    });

    it('should return 200 with validated data when request has both email and phone number', async () => {
      // Arrange
      const validData = { 
        email: 'test@example.com',
        phoneNumber: '+1234567890'
      };
      const { validateCreateContactRequest } = require('../../validation/contacts.validation');
      (validateCreateContactRequest as jest.Mock).mockReturnValue(validData);
      
      mockRequest.body = validData;

      const response = await identifyService.identify(validData);

      // Act
      await IdentifyController.identify(mockRequest as Request, mockResponse as Response);

      // Assert
      expect(validateCreateContactRequest).toHaveBeenCalledWith(validData);
      expect(mockStatus).toHaveBeenCalledWith(200);
      expect(mockJson).toHaveBeenCalledWith(response);
    });

    it('should call onCatchError when validation fails with invalid email', async () => {
      // Arrange
      const invalidData = { email: 'invalid-email' };
      const validationError = new Error('Invalid email format');
      const { validateCreateContactRequest, onCatchError } = require('../../validation/contacts.validation');
      (validateCreateContactRequest as jest.Mock).mockImplementation(() => {
        throw validationError;
      });
      
      mockRequest.body = invalidData;

      // Act
      await IdentifyController.identify(mockRequest as Request, mockResponse as Response);

      // Assert
      expect(validateCreateContactRequest).toHaveBeenCalledWith(invalidData);
      expect(onCatchError).toHaveBeenCalledWith(validationError, mockResponse);
    });

    it('should call onCatchError when validation fails with missing email and phone number', async () => {
      // Arrange
      const invalidData = {};
      const validationError = new Error('Either phoneNumber or email is required');
      const { validateCreateContactRequest, onCatchError } = require('../../validation/contacts.validation');
      (validateCreateContactRequest as jest.Mock).mockImplementation(() => {
        throw validationError;
      });
      
      mockRequest.body = invalidData;

      // Act
      await IdentifyController.identify(mockRequest as Request, mockResponse as Response);

      // Assert
      expect(validateCreateContactRequest).toHaveBeenCalledWith(invalidData);
      expect(onCatchError).toHaveBeenCalledWith(validationError, mockResponse);
    });

    it('should call onCatchError when validation fails with empty email and phone number', async () => {
      // Arrange
      const invalidData = { email: '', phoneNumber: '' };
      const validationError = new Error('Either phoneNumber or email is required');
      const { validateCreateContactRequest, onCatchError } = require('../../validation/contacts.validation');
      (validateCreateContactRequest as jest.Mock).mockImplementation(() => {
        throw validationError;
      });
      
      mockRequest.body = invalidData;

      // Act
      await IdentifyController.identify(mockRequest as Request, mockResponse as Response);

      // Assert
      expect(validateCreateContactRequest).toHaveBeenCalledWith(invalidData);
      expect(onCatchError).toHaveBeenCalledWith(validationError, mockResponse);
    });

    it('should call onCatchError when validation throws any other error', async () => {
      // Arrange
      const invalidData = { email: 'test@example.com' };
      const unexpectedError = new Error('Unexpected error');
      const { validateCreateContactRequest, onCatchError } = require('../../validation/contacts.validation');
      (validateCreateContactRequest as jest.Mock).mockImplementation(() => {
        throw unexpectedError;
      });
      
      mockRequest.body = invalidData;

      // Act
      await IdentifyController.identify(mockRequest as Request, mockResponse as Response);

      // Assert
      expect(validateCreateContactRequest).toHaveBeenCalledWith(invalidData);
      expect(onCatchError).toHaveBeenCalledWith(unexpectedError, mockResponse);
    });
  });
}); 