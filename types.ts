
export interface User {
  id: string;
  email: string;
  name: string;
  age?: string;
  gender?: string;
  bloodGroup?: string;
  createdAt: string;
}

export interface PromoClick {
  promoId: string;
  userId: string;
  timestamp: string;
}

export interface AppMetrics {
  totalLogins: number;
  promoClicks: { [promoId: string]: number };
}

export interface Medicine {
  id: string;
  name: string;
  time: string; // HH:mm
  days: number;
  initialQuantity: number;
  currentQuantity: number;
  startDate: string; // ISO string
  dosagePerTime: number;
}

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
}

export interface Article {
  title: string;
  category: 'Yoga' | 'Exercise' | 'Nutrition' | 'Wellness';
  content: string;
  imageUrl: string;
}

export interface Provider {
  name: string;
  type: 'Clinic' | 'Pharmacy' | 'Ambulance' | 'Diagnostic Center';
  address: string;
  phone: string;
  timings?: string;
  doctorDetails?: string;
  locationLink?: string;
}

export interface Promotion {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  targetUrl?: string; // Link to redirect users
}

export interface MedicalDocument {
  id: string;
  name: string;
  type: 'Prescription' | 'Report' | 'Diagnostic' | 'Other';
  date: string;
  fileData?: string; // Base64 encoded file data for local storage simulation
  fileName?: string;
}

export interface HealthRecord {
  id: string;
  timestamp: string;
  type: 'Blood Pressure' | 'Oxygen Level' | 'Heart Rate' | 'Blood Sugar' | 'Temperature' | 'Weight';
  value: string;
  unit: string;
  note?: string;
}

export interface Appointment {
  id: string;
  title: string;
  doctorName?: string;
  dateTime: string; // ISO string
  location: string;
  notes?: string;
}
