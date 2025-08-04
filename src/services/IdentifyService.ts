import {ContactRepository} from '../database/ContactRepository';
import {Contact, ContactCreateInput, ContactUpdateInput} from '../models/Contact';

export interface IdentifyRequest {
    email?: string | undefined;
    phoneNumber?: string | undefined;
}

export interface IdentifyResponse {
    contact: {
        primaryContatctId: number;
        emails: string[];
        phoneNumbers: string[];
        secondaryContactIds: number[];
    };
}

export class IdentifyService {
    private contactRepository: ContactRepository;

    constructor() {
        this.contactRepository = new ContactRepository();
    }

    async identify(request: IdentifyRequest): Promise<IdentifyResponse> {
        const {email, phoneNumber} = request;

        // Validate that at least one identifier is provided
        if (!email && !phoneNumber) {
            throw new Error('Either email or phoneNumber must be provided');
        }

        // Find existing contacts by email and/or phone number
        const existingContacts: Contact[] = [];

        if (email) {
            const emailContacts = await this.contactRepository.findByEmail(email);
            existingContacts.push(...emailContacts);
        }

        if (phoneNumber) {
            const phoneContacts = await this.contactRepository.findByPhoneNumber(phoneNumber);
            existingContacts.push(...phoneContacts);
        }

        // Remove duplicates based on contact ID
        const uniqueContacts = this.removeDuplicateContacts(existingContacts);

        if (uniqueContacts.length === 0) {
            let input: any = {
                linkPrecedence: 'primary',
            };
            if(email) {
                input.email =  email;
            }
            if(phoneNumber) {
                input.phoneNumber = phoneNumber
            }
            let result = await this.contactRepository.create(input as ContactCreateInput);
            // No existing contacts found
            return {
                contact: {
                    primaryContatctId: result.id!,
                    emails: email ? [email] : [],
                    phoneNumbers: phoneNumber ? [phoneNumber] : [],
                    secondaryContactIds: []
                }
            };
        }

    return {
      contact: {
        primaryContatctId: 0,
        emails: [],
        phoneNumbers: [],
        secondaryContactIds: []
      }
    };
  }

    private removeDuplicateContacts(contacts: Contact[]): Contact[] {
        const seen = new Set<number>();
        return contacts.filter(contact => {
            if (contact.id && seen.has(contact.id)) {
                return false;
            }
            if (contact.id) {
                seen.add(contact.id);
            }
            return true;
        });
    }

    private async getAllRelatedContacts(contacts: Contact[]): Promise<Contact[]> {
        let allContacts = [...contacts];
        let processedIds = new Set<number>();

        for (const contact of contacts) {
            if (contact.id && !processedIds.has(contact.id)) {
                const linkedId = contact.linkPrecedence === 'primary' ? contact.id : contact.linkedId;
                if (linkedId) {
                    const related = await this.contactRepository.findLinkedContacts(linkedId);
                    related.forEach(c => {
                        if (c.id && !processedIds.has(c.id)) {
                            allContacts.push(c);
                            processedIds.add(c.id);
                        }
                    });
                }
            }
        }
        // Remove duplicates
        return this.removeDuplicateContacts(allContacts);
    }

    private extractUniqueEmails(contacts: Contact[]): string[] {
        const emails = contacts
            .map(contact => contact.email)
            .filter(email => email !== undefined && email !== null && email !== '') as string[];

        return [...new Set(emails)];
    }

    private extractUniquePhoneNumbers(contacts: Contact[]): string[] {
        const phoneNumbers = contacts
            .map(contact => contact.phoneNumber)
            .filter(phone => phone !== undefined && phone !== null && phone !== '') as string[];

        return [...new Set(phoneNumbers)];
    }
} 