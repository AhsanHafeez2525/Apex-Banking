export interface FaqCategory {
  id: string;
  name: string;
  iconKey: string;
  position: number;
}

export interface FaqItem {
  id: string;
  categoryId: string;
  question: string;
  answerMd: string;
  locale: string;
  status: string;
  position: number;
}

export interface ComplaintCategory {
  id: string;
  name: string;
  slaBusinessDays: number;
  active: boolean;
}

export interface ComplaintEvent {
  id: string;
  complaintId: string;
  type: string;
  actorType: 'customer' | 'staff' | 'system';
  body?: string;
  at: string;
}

export interface Complaint {
  id: string;
  ticketNo: string;
  customerId: string;
  categoryId: string;
  categoryName: string;
  subject: string;
  description: string;
  transactionId?: string;
  status: 'submitted' | 'in_progress' | 'awaiting_customer' | 'resolved' | 'reopened' | 'closed';
  slaDueAt: string;
  resolvedAt?: string;
  events: ComplaintEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface Branch {
  id: string;
  type: 'branch' | 'atm';
  name: string;
  address: string;
  city: string;
  location: { lat: number; lng: number };
  openingHours: string;
  is24x7: boolean;
  services: string[];
  status: string;
  distanceKm?: string;
}
