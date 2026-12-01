export type UserRole = 'owner' | 'client';

export interface User {
  id: number;
  email: string;
  full_name: string;
  phone: string;
  role: UserRole;
  date_joined: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  vehicle_count?: number;
}

export interface BookedDateRange {
  id: number;
  start_date: string; // YYYY-MM-DD
  end_date: string;   // YYYY-MM-DD
  status: BookingStatus;
}

export type TransmissionType = 'Automatic' | 'Manual';
export type FuelType = 'Electric' | 'Hybrid' | 'Petrol' | 'Diesel';

export interface Vehicle {
  id: number;
  owner: number;
  owner_name: string;
  category: number;
  category_name: string;
  category_slug: string;
  title: string;
  make: string;
  model_name: string;
  year: number;
  daily_rate: number;
  location: string;
  seats: number;
  transmission: TransmissionType;
  fuel_type: FuelType;
  description: string;
  image_url: string;
  is_available: boolean;
  booked_dates: BookedDateRange[];
  created_at: string;
}

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled';

export interface Booking {
  id: number;
  vehicle: number;
  vehicle_title: string;
  vehicle_category: string;
  vehicle_image: string;
  client: number;
  client_name: string;
  client_email: string;
  owner_name: string;
  start_date: string;
  end_date: string;
  total_price: number;
  status: BookingStatus;
  notes: string;
  created_at: string;
}

export interface AuthResponse {
  user: User;
  access: string;
}
