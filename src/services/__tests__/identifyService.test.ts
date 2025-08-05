import {IdentifyRequest, IdentifyResponse, IdentifyService} from '../IdentifyService';
import {ContactRepository} from '../../database/ContactRepository';
import {jest, describe, it, expect, beforeEach} from '@jest/globals';

jest.mock('../../database/ContactRepository');

const requests: IdentifyRequest[] = [
    { email: "m.safvan@gmail.com", phoneNumber: "55555" },
    { email: "m.safvan@gmail.com" },
    { phoneNumber: "9072817" },
    { email: "m.safvan@gmail.com", phoneNumber: "9072817" },
    { email: "m.safvan@gmail.com", phoneNumber: "123456" }
];

const responses: IdentifyResponse[] = [
    {
        contact: {
            primaryContatctId: 1,
            emails: ["m.safvan@gmail.com"],
            phoneNumbers: ["55555"],
            secondaryContactIds: []
        }
    },
    {
        contact: {
            primaryContatctId: 1,
            emails: ["m.safvan@gmail.com"],
            phoneNumbers: ["55555"],
            secondaryContactIds: []
        }
    },
    {
        contact: {
            primaryContatctId: 2,
            emails: [],
            phoneNumbers: ["9072817"],
            secondaryContactIds: []
        }
    },
    {
        contact: {
            primaryContatctId: 1,
            emails: ["m.safvan@gmail.com"],
            phoneNumbers: ["55555", "9072817"],
            secondaryContactIds: [2]
        }
    },
    {
        contact: {
            primaryContatctId: 1,
            emails: ["m.safvan@gmail.com"],
            phoneNumbers: ["55555", "9072817", "123456"],
            secondaryContactIds: [2]
        }
    }
];

describe('IdentifyService', () => {
    let identifyService: IdentifyService;
    let mockContactRepository: jest.Mocked<ContactRepository>;

    beforeEach(() => {
        // Reset mocks before each test
        jest.clearAllMocks();

        // Re-instantiate the service before each test
        identifyService = new IdentifyService();

        // Get a reference to the mocked repository instance
        mockContactRepository = (ContactRepository as jest.Mock).mock.instances[0] as jest.Mocked<ContactRepository>;

        let idCounter = 1;
        // Mock the create method to return a contact with an ID
        mockContactRepository.create.mockImplementation(async (contact) => ({
            id: idCounter++,
            ...contact,
            createdAt: new Date(),
            updatedAt: new Date(),
            deletedAt: null,
        }));
    });

    it('should create a new primary contact when no existing contact is found', async () => {
        const request = requests[0];
        const response = responses[0];
        const result = await identifyService.identify(request!);
        expect(result).toEqual(response)
    });
});