export interface Contact {
  id?: number;
  phoneNumber?: string;
  email?: string;
  linkedId?: number | null;
  linkPrecedence: 'primary' | 'secondary';
  createdAt?: Date | null;
  updatedAt?: Date | null;
  deletedAt?: Date | null;
}

export interface ContactCreateInput {
  phoneNumber?: string;
  email?: string;
  linkedId?: number;
  linkPrecedence: 'primary' | 'secondary';
}

export interface ContactUpdateInput {
  phoneNumber?: string;
  email?: string;
  linkedId?: number;
  linkPrecedence?: 'primary' | 'secondary';
} 