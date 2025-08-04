import { ContactRepository } from '../database/ContactRepository';
import { Contact } from '../models/Contact';
import { AppError } from '../validation/contacts.validation';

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
        const { email, phoneNumber } = request;

        // Validate that at least one identifier is provided
        if (!email && !phoneNumber) {
            throw new AppError('Either email or phoneNumber must be provided', 400);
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
            // No existing contacts found, create a new primary contact
            const createData: any = {
                linkPrecedence: 'primary'
            };

            if (email) {
                createData.email = email;
            }

            if (phoneNumber) {
                createData.phoneNumber = phoneNumber;
            }

            const newContact = await this.contactRepository.create(createData);

            return {
                contact: {
                    primaryContatctId: newContact.id!,
                    emails: email ? [email] : [],
                    phoneNumbers: phoneNumber ? [phoneNumber] : [],
                    secondaryContactIds: []
                }
            };
        }

        // Check if new data has both email and phone, unless both exists, we don't have any new information, so no need to save this.
        const hasBothEmailAndPhone = email && phoneNumber;

        if (hasBothEmailAndPhone) {
            // Check if existing contacts have only one matching identifier and are primary
            const primaryContactsWithSingleMatch = uniqueContacts.filter(contact => {
                if (contact.linkPrecedence !== 'primary') return false;

                // Check if this contact has only one of the identifiers (email or phone)
                const hasEmailOnlyExist = contact.email && contact.email === email && !contact.phoneNumber;
                const hasPhoneOnlyExist = contact.phoneNumber && contact.phoneNumber === phoneNumber && !contact.email;

                // Return true if contact has exactly one matching identifier
                return (hasEmailOnlyExist && !hasPhoneOnlyExist) || (hasPhoneOnlyExist && !hasEmailOnlyExist);
            });

            // Also get contacts who have either one match, but the other one could exist (not just only one identifier)
            const primaryContactsWithEitherMatch = uniqueContacts.filter(contact => {
                if (contact.linkPrecedence !== 'primary') return false;
                // Match if either email or phone matches, regardless of whether the other exists
                return (contact.email === email || contact.phoneNumber === phoneNumber);
            });


            // If we have primary contacts with single match, we need to merge them under a single primary
            if (primaryContactsWithSingleMatch.length > 0) {
                let primaryContact;

                if (primaryContactsWithEitherMatch.length > 0) {
                    primaryContact = primaryContactsWithEitherMatch[0];
                } else {
                    primaryContact = await this.contactRepository.create({
                    email,
                    phoneNumber,
                    linkPrecedence: 'primary'
                });
                }

                // Convert existing primary contacts to secondary and link them to the new primary
                for (const existingPrimary of primaryContactsWithSingleMatch) {
                    await this.contactRepository.update(existingPrimary.id!, {
                        linkPrecedence: 'secondary',
                        linkedId: primaryContact!.id!
                    });
                }

                // Get all linked contacts after the changes
                const allLinkedContacts = await this.contactRepository.findLinkedContacts(primaryContact!.id!);

        // Check if we need to create a new secondary contact
        let newSecondaryContact: Contact | null = null;
        const hasNewEmail = email && !allLinkedContacts.some(contact => contact.email === email);
        const hasNewPhone = phoneNumber && !allLinkedContacts.some(contact => contact.phoneNumber === phoneNumber);

        // Only create new secondary contact if there's new information
        if (hasNewEmail || hasNewPhone) {
            const createData: any = {
                linkPrecedence: 'secondary',
                        linkedId: primaryContact!.id
            };

            if (hasNewEmail) {
                createData.email = email;
            }

            if (hasNewPhone) {
                createData.phoneNumber = phoneNumber;
            }

            newSecondaryContact = await this.contactRepository.create(createData);
        }

        // Get updated list of linked contacts if we created a new one
        let finalLinkedContacts = allLinkedContacts;
        if (newSecondaryContact) {
                    finalLinkedContacts = await this.contactRepository.findLinkedContacts(primaryContact!.id!);
        }

        // Extract unique emails and phone numbers
        const emails = this.extractUniqueEmails(finalLinkedContacts);
        const phoneNumbers = this.extractUniquePhoneNumbers(finalLinkedContacts);
        const secondaryContactIds = finalLinkedContacts
            .filter(contact => contact.linkPrecedence === 'secondary')
            .map(contact => contact.id!)
            .filter(id => id !== undefined);


                return {
                    contact: {
                        primaryContatctId: primaryContact!.id!,
                        emails,
                        phoneNumbers,
                        secondaryContactIds
                    }
                };
            }
        }

        // If we reach here, we have existing contacts but no new information to add
        // Return the existing contact information
        const primaryContact = uniqueContacts.find(contact => contact.linkPrecedence === 'primary');
        if (!primaryContact) {
            throw new AppError('No primary contact found', 500);
        }

        const allLinkedContacts = await this.contactRepository.findLinkedContacts(primaryContact.id!);
        const emails = this.extractUniqueEmails(allLinkedContacts);
        const phoneNumbers = this.extractUniquePhoneNumbers(allLinkedContacts);
        const secondaryContactIds = allLinkedContacts
            .filter(contact => contact.linkPrecedence === 'secondary')
            .map(contact => contact.id!)
            .filter(id => id !== undefined);

        return {
            contact: {
                primaryContatctId: primaryContact.id!,
                emails,
                phoneNumbers,
                secondaryContactIds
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