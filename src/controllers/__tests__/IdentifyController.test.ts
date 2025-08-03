import { Request, Response } from 'express';
import { IdentifyController } from '../IdentifyController';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';

// Mock the validation function
jest.mock('../../validation/contacts.validation', () => ({
    validateCreateContactRequest: jest.fn(),
    onCatchError: jest.fn(),
}));

// Mock the IdentifyService
const mockIdentify = jest.fn() as jest.MockedFunction<any>;
jest.mock('../../services/IdentifyService', () => ({
    IdentifyService: jest.fn().mockImplementation(() => ({
        identify: mockIdentify,
    })),
}));

describe('IdentifyController', () => {
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;
    let mockJson: jest.Mock;
    let mockStatus: jest.Mock;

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
        it('should return 200 with service result when request body is valid', async () => {
            // Arrange
            const validData = { email: 'test@example.com' };
            const serviceResult = {
                contact: {
                    primaryContatctId: 1,
                    emails: ['test@example.com'],
                    phoneNumbers: [],
                    secondaryContactIds: []
                }
            };
            
            const { validateCreateContactRequest } = require('../../validation/contacts.validation');
            (validateCreateContactRequest as jest.Mock).mockReturnValue(validData);
            mockIdentify.mockResolvedValue(serviceResult);

            mockRequest.body = validData;

            // Act
            await IdentifyController.identify(mockRequest as Request, mockResponse as Response);

            // Assert
            expect(validateCreateContactRequest).toHaveBeenCalledWith(validData);
            expect(mockIdentify).toHaveBeenCalledWith(validData);
            expect(mockStatus).toHaveBeenCalledWith(200);
            expect(mockJson).toHaveBeenCalledWith(serviceResult);
        });

        it('should return 200 with service result when request has phone number', async () => {
            // Arrange
            const validData = { phoneNumber: '+1234567890' };
            const serviceResult = {
                contact: {
                    primaryContatctId: 1,
                    emails: [],
                    phoneNumbers: ['+1234567890'],
                    secondaryContactIds: []
                }
            };
            
            const { validateCreateContactRequest } = require('../../validation/contacts.validation');
            (validateCreateContactRequest as jest.Mock).mockReturnValue(validData);
            mockIdentify.mockResolvedValue(serviceResult);

            mockRequest.body = validData;

            // Act
            await IdentifyController.identify(mockRequest as Request, mockResponse as Response);

            // Assert
            expect(validateCreateContactRequest).toHaveBeenCalledWith(validData);
            expect(mockIdentify).toHaveBeenCalledWith(validData);
            expect(mockStatus).toHaveBeenCalledWith(200);
            expect(mockJson).toHaveBeenCalledWith(serviceResult);
        });

        it('should return 200 with service result when request has both email and phone number', async () => {
            // Arrange
            const validData = {
                email: 'test@example.com',
                phoneNumber: '+1234567890'
            };
            const serviceResult = {
                contact: {
                    primaryContatctId: 1,
                    emails: ['test@example.com'],
                    phoneNumbers: ['+1234567890'],
                    secondaryContactIds: []
                }
            };
            
            const { validateCreateContactRequest } = require('../../validation/contacts.validation');
            (validateCreateContactRequest as jest.Mock).mockReturnValue(validData);
            mockIdentify.mockResolvedValue(serviceResult);

            mockRequest.body = validData;

            // Act
            await IdentifyController.identify(mockRequest as Request, mockResponse as Response);

            // Assert
            expect(validateCreateContactRequest).toHaveBeenCalledWith(validData);
            expect(mockIdentify).toHaveBeenCalledWith(validData);
            expect(mockStatus).toHaveBeenCalledWith(200);
            expect(mockJson).toHaveBeenCalledWith(serviceResult);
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

        it('should call onCatchError when service throws an error', async () => {
            // Arrange
            const validData = { email: 'test@example.com' };
            const serviceError = new Error('Service error');
            const { validateCreateContactRequest, onCatchError } = require('../../validation/contacts.validation');
            (validateCreateContactRequest as jest.Mock).mockReturnValue(validData);
            mockIdentify.mockRejectedValue(serviceError);

            mockRequest.body = validData;

            // Act
            await IdentifyController.identify(mockRequest as Request, mockResponse as Response);

            // Assert
            expect(validateCreateContactRequest).toHaveBeenCalledWith(validData);
            expect(mockIdentify).toHaveBeenCalledWith(validData);
            expect(onCatchError).toHaveBeenCalledWith(serviceError, mockResponse);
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