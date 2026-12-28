export interface Medicine {
  id: number;
  name: string;
  generic_name: string;
  manufacturer?: string;
  category?: string;
  brief_use?: string | null;
  side_effects?: string | null;
  description?: string | null;
  lowest_price: number | null;
  highest_price?: number | null;
  available_pharmacies: number;
  total_pharmacies?: number;
  savings_percent?: number;
  matchStatus?: 'exact' | 'tentative' | 'incomplete';
  matchConfidence?: number;
  requiresConfirmation?: boolean;
}

export interface Pharmacy {
  id: number;
  name: string;
  address: string;
  lat: number;
  lng: number;
  phone?: string;
  type?: string;
  price?: number;
  medicine_id?: number;
  product_name?: string;
  unit_price?: number | null;
  package_unit?: string;
  in_stock?: number;
  distance: number;
  rating?: number;
  open_hours?: string;
  source_type?: 'demo' | 'verified' | 'unknown';
  verification_state?: 'verified' | 'simulated' | 'unknown';
  verified_at?: string | null;
  price_verified_at?: string | null;
  source_timestamp?: string | null;
}

export interface OnlinePlatformLink {
  name: string;
  url: string;
}

export interface PrescriptionAnalysis {
  extractedText: string;
  matchedMedicines: Medicine[];
  unmatchedEntries?: string[];
}

export interface ApiResults<T> {
  results?: T[];
  pagination?: {
    limit: number;
    offset: number;
    total: number;
  };
}

export interface MedicinePriceComparisonResponse {
  medicine: Medicine;
  localPrices: Pharmacy[];
  onlinePlatforms: OnlinePlatformLink[];
}
