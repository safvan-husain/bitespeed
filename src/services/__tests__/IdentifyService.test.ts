import { IdentifyService } from '../IdentifyService';
import { ContactRepository } from '../../database/ContactRepository';
import { jest, describe, it, expect, beforeEach } from '@jest/globals';

jest.mock('../../database/ContactRepository');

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
  });

  it('should be defined', () => {
    expect(identifyService).toBeDefined();
  });

  // Test case 1: Create a new primary contact
  it('should create a new primary contact when no existing contact is found', async () => {
    const request = { email: 'new@example.com', phoneNumber: '123456' };

    // Mock repository methods to return no existing contacts
    mockContactRepository.findByEmail.mockResolvedValue([]);
    mockContactRepository.findByPhoneNumber.mockResolvedValue([]);

    // Mock the create method to return a new contact
    const newContact = {
      id: 1,
      email: 'new@example.com',
      phoneNumber: '123456',
      linkPrecedence: 'primary' as const,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
      linkedId: null,
    };
    mockContactRepository.create.mockResolvedValue(newContact);

    const result = await identifyService.identify(request);

    expect(result.contact.primaryContatctId).toBe(1);
    expect(result.contact.emails).toEqual(['new@example.com']);
    expect(result.contact.phoneNumbers).toEqual(['123456']);
    expect(result.contact.secondaryContactIds).toEqual([]);
    expect(mockContactRepository.create).toHaveBeenCalledWith({
      email: 'new@example.com',
      phoneNumber: '123456',
      linkPrecedence: 'primary',
    });
  });

  // Test case 2: Identify an existing contact by email
  it('should return existing contact when found by email', async () => {
    const request = { email: 'existing@example.com' };
    const existingContact = {
        id: 1,
        email: 'existing@example.com',
        phoneNumber: '111222',
        linkPrecedence: 'primary' as const,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
        linkedId: null,
    };

    mockContactRepository.findByEmail.mockResolvedValue([existingContact]);
    mockContactRepository.findByPhoneNumber.mockResolvedValue([]);
    mockContactRepository.findLinkedContacts.mockResolvedValue([existingContact]);

    const result = await identifyService.identify(request);

    expect(result.contact.primaryContatctId).toBe(1);
    expect(result.contact.emails).toEqual(['existing@example.com']);
    expect(result.contact.phoneNumbers).toEqual(['111222']);
    expect(result.contact.secondaryContactIds).toEqual([]);
    expect(mockContactRepository.create).not.toHaveBeenCalled();
    });

    // Test case 3: Assert original buggy behavior - should NOT create a secondary contact
    it('should not create a secondary contact for a new phone number due to original logic', async () => {
        const request = { email: 'primary@example.com', phoneNumber: '987654' };
        const primaryContact = {
            id: 1,
            email: 'primary@example.com',
            phoneNumber: '123456',
            linkPrecedence: 'primary' as const,
            createdAt: new Date(),
            updatedAt: new Date(),
            deletedAt: null,
            linkedId: null,
        };

        mockContactRepository.findByEmail.mockResolvedValue([primaryContact]);
        mockContactRepository.findByPhoneNumber.mockResolvedValue([]);
        mockContactRepository.findLinkedContacts.mockResolvedValue([primaryContact]);

        const result = await identifyService.identify(request);

        // Asserting the buggy behavior
        expect(mockContactRepository.create).not.toHaveBeenCalled();
        expect(result.contact.primaryContatctId).toBe(1);
        expect(result.contact.emails).toEqual(['primary@example.com']);
        expect(result.contact.phoneNumbers).toEqual(['123456']); // New phone number is NOT added
        expect(result.contact.secondaryContactIds).toEqual([]);
    });

    // Test case 4: Assert original buggy behavior - should NOT merge two primary contacts
    it('should not merge two primary contacts due to original logic', async () => {
        const request = { email: 'one@example.com', phoneNumber: '222' };
        const primary1 = {
            id: 1,
            email: 'one@example.com',
            phoneNumber: '111',
            linkPrecedence: 'primary' as const,
            createdAt: new Date(Date.now() - 1000), // Older
            updatedAt: new Date(),
            deletedAt: null,
            linkedId: null,
        };
        const primary2 = {
            id: 2,
            email: 'two@example.com',
            phoneNumber: '222',
            linkPrecedence: 'primary' as const,
            createdAt: new Date(), // Newer
            updatedAt: new Date(),
            deletedAt: null,
            linkedId: null,
        };

        mockContactRepository.findByEmail.mockResolvedValue([primary1]);
        mockContactRepository.findByPhoneNumber.mockResolvedValue([primary2]);
        mockContactRepository.findLinkedContacts.mockResolvedValue([primary1]); // Only returns linked contacts of the first one found

        const result = await identifyService.identify(request);

        // Asserting the buggy behavior
        expect(mockContactRepository.update).not.toHaveBeenCalled();
        expect(result.contact.primaryContatctId).toBe(1);
        expect(result.contact.emails).toEqual(['one@example.com']); // Does not include 'two@example.com'
        expect(result.contact.phoneNumbers).toEqual(['111']); // Does not include '222'
        expect(result.contact.secondaryContactIds).toEqual([]);
    });

    // Test case 5: The sequence from the prompt, asserting original buggy behavior
    describe('Request sequence with original buggy logic', () => {
        let contactsInDb: any[] = [];
        let nextId = 1;
        let mockDb: { [key: string]: any[] } = { contacts: [] };

        beforeEach(() => {
            mockDb.contacts = [];
            nextId = 1;

            // Mock the repository to simulate a real database with the original logic's limitations
            mockContactRepository.create.mockImplementation(async (contact) => {
                const newContact = {
                    id: nextId++,
                    ...contact,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                    deletedAt: null,
                };
                mockDb.contacts.push(newContact);
                return newContact;
            });

            mockContactRepository.findByEmail.mockImplementation(async (email) => {
                return mockDb.contacts.filter(c => c.email === email);
            });

            mockContactRepository.findByPhoneNumber.mockImplementation(async (phoneNumber) => {
                return mockDb.contacts.filter(c => c.phoneNumber === phoneNumber);
            });

            mockContactRepository.findLinkedContacts.mockImplementation(async (primaryId) => {
                return mockDb.contacts.filter(c => c.id === primaryId || c.linkedId === primaryId);
            });

            mockContactRepository.update.mockImplementation(async (id, updates) => {
                const contactIndex = mockDb.contacts.findIndex(c => c.id === id);
                if (contactIndex > -1) {
                    mockDb.contacts[contactIndex] = { ...mockDb.contacts[contactIndex], ...updates };
                    return mockDb.contacts[contactIndex];
                }
                return null;
            });
        });

        it('should handle the 5-request sequence according to the original logic', async () => {
            // Request 0: Create primary contact
            await identifyService.identify({ email: 'm.safvan@gmail.com', phoneNumber: '55555' });
            // Request 1: Find existing, no change
            await identifyService.identify({ email: 'm.safvan@gmail.com' });
            // Request 2: Create a new, separate primary contact
            await identifyService.identify({ phoneNumber: '9072817' });
            // Request 3: Find existing, but does not link due to buggy logic
            await identifyService.identify({ email: 'm.safvan@gmail.com', phoneNumber: '9072817' });
            // Request 4: Find existing, but does not link new number due to buggy logic
            const finalResult = await identifyService.identify({ email: 'm.safvan@gmail.com', phoneNumber: '123456' });

            // Asserting the final state based on the buggy logic
            expect(finalResult.contact.primaryContatctId).toBe(1);
            expect(finalResult.contact.emails).toEqual(['m.safvan@gmail.com']);
            // The buggy logic does link the second primary contact, but fails to add the new number '123456'
            expect(new Set(finalResult.contact.phoneNumbers)).toEqual(new Set(['55555', '9072817']));
            expect(new Set(finalResult.contact.secondaryContactIds)).toEqual(new Set([2]));
        });
    });
});
