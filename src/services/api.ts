import type {
  AuthResponse,
  Booking,
  BookingStatus,
  Category,
  FuelType,
  TransmissionType,
  User,
  UserRole,
  Vehicle,
} from './types';

const rawApiBase = (import.meta.env.VITE_API_BASE_URL || '/api')
  .trim()
  .replace(/\/+$/, '');
const API_BASE = rawApiBase.endsWith('/api') ? rawApiBase : `${rawApiBase}/api`;

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

function extractErrorMessage(data: unknown, status: number): string {
  if (typeof data === 'string' && data.trim()) {
    return data.trim();
  }
  if (Array.isArray(data)) {
    const first = data.find((item) => typeof item === 'string' && item.trim());
    if (typeof first === 'string') return first;
  }
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>;
    if (typeof record.detail === 'string' && record.detail.trim()) {
      return record.detail;
    }
    if (typeof record.error === 'string' && record.error.trim()) {
      return record.error;
    }
    if (Array.isArray(record.non_field_errors) && typeof record.non_field_errors[0] === 'string') {
      return record.non_field_errors[0];
    }
    for (const value of Object.values(record)) {
      if (typeof value === 'string' && value.trim()) {
        return value;
      }
      if (Array.isArray(value) && typeof value[0] === 'string' && value[0].trim()) {
        return value[0];
      }
    }
  }
  return `Request failed (${status})`;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new ApiError(extractErrorMessage(data, res.status), res.status, data);
  }

  return data as T;
}

export const api = {
  register(payload: {
    email: string;
    full_name: string;
    phone: string;
    role: UserRole;
    password: string;
  }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/register/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login/', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getCurrentUser(token: string): Promise<User> {
    return request<User>('/auth/me/', { method: 'GET' }, token);
  },

  getCategories(): Promise<Category[]> {
    return request<Category[]>('/categories/', { method: 'GET' });
  },

  getVehicles(params?: {
    category?: string;
    search?: string;
    sort?: string;
    owner?: number;
  }): Promise<Vehicle[]> {
    const query = new URLSearchParams();
    if (params?.category && params.category !== 'all') {
      query.set('category', params.category);
    }
    if (params?.search) {
      query.set('search', params.search);
    }
    if (params?.sort) {
      query.set('sort', params.sort);
    }
    if (params?.owner) {
      query.set('owner', String(params.owner));
    }
    const qs = query.toString();
    return request<Vehicle[]>(`/vehicles/${qs ? `?${qs}` : ''}`, { method: 'GET' });
  },

  getVehicle(id: number): Promise<Vehicle> {
    return request<Vehicle>(`/vehicles/${id}/`, { method: 'GET' });
  },

  createVehicle(
    token: string,
    payload: {
      title: string;
      make: string;
      model_name: string;
      year: number;
      category: number;
      daily_rate: number;
      location: string;
      seats: number;
      transmission: TransmissionType;
      fuel_type: FuelType;
      description: string;
      image_url: string;
    }
  ): Promise<Vehicle> {
    return request<Vehicle>(
      '/vehicles/',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  updateVehicle(
    token: string,
    id: number,
    payload: Partial<{
      is_available: boolean;
      daily_rate: number;
      location: string;
      title: string;
    }>
  ): Promise<Vehicle> {
    return request<Vehicle>(
      `/vehicles/${id}/`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  deleteVehicle(token: string, id: number): Promise<void> {
    return request<void>(`/vehicles/${id}/`, { method: 'DELETE' }, token);
  },

  getBookings(token: string): Promise<Booking[]> {
    return request<Booking[]>('/bookings/', { method: 'GET' }, token);
  },

  createBooking(
    token: string,
    payload: {
      vehicle: number;
      start_date: string;
      end_date: string;
      notes?: string;
    }
  ): Promise<Booking> {
    return request<Booking>(
      '/bookings/',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token
    );
  },

  updateBookingStatus(
    token: string,
    id: number,
    status: BookingStatus
  ): Promise<Booking> {
    return request<Booking>(
      `/bookings/${id}/status/`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      token
    );
  },
};
