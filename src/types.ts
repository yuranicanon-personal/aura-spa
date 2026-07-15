export interface Spa {
  id: string;
  name: string;
  ownerEmail: string;
  logoUrl?: string;
  plan: 'free' | 'pro' | 'premium';
  createdAt: string;
}

export interface Client {
  id: string;
  spaId: string;
  fullName: string;
  documentId: string;
  phone: string;
  email: string;
  birthDate: string;
  skinType: 'seca' | 'grasa' | 'mixta' | 'sensible';
  skinProblems: string[];
  bloodType?: string;
  allergies?: string;
  medicalHistory?: string;
  observations?: string;
  createdAt: string;
}

export interface BodyMeasurement {
  id: string;
  clientId: string;
  spaId: string;
  date: string;
  weight: number;
  height?: number;
  waist: number;
  hip: number;
  abdomen: number;
  thigh: number;
  arm: number;
  notes?: string;
}

export interface Treatment {
  id: string;
  spaId: string;
  name: string;
  type: 'facial' | 'body';
  description: string;
  duration: number;
  price: number;
  recommendedSessions?: number;
  expectedResults?: string;
  contraindications?: string;
  isActive: boolean;
}

export interface Appointment {
  id: string;
  spaId: string;
  clientId: string;
  treatmentId: string;
  date: string;
  time: string;
  duration: number;
  professional: string;
  status: 'pendiente' | 'confirmada' | 'cancelada';
  createdAt: string;
}

export interface Campaign {
  id: string;
  spaId: string;
  name: string;
  description: string;
  treatmentIds: string[];
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export type View = 'dashboard' | 'facial' | 'body' | 'clients' | 'treatments' | 'agenda' | 'campaigns';
