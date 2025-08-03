export interface Contact {
  id?: number;
  phoneNumber?: string;
  email?: string;
  linkedId?: number;
  linkPrecedence: 'primary' | 'secondary';
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date;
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