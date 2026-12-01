import type {
  LoginRequest,
  RegisterRequest,
  User,
} from '../types/auth';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api')
  .replace(/\/+$/, '');

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

interface ApiErrorDetail {
  code?: string;
  message?: string;
  msg?: string;
}

interface ApiErrorBody {
  detail?: string | ApiErrorDetail | ApiErrorDetail[];
  message?: string;
}

function getErrorMessage(body: ApiErrorBody | undefined, fallback: string): string {
  const detail = body?.detail;
  if (typeof detail === 'string') return detail;
  if (detail && !Array.isArray(detail)) {
    return detail.message ?? detail.msg ?? body?.message ?? fallback;
  }
  if (Array.isArray(detail)) {
    return detail[0]?.msg ?? body?.message ?? fallback;
  }
  return body?.message ?? fallback;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new ApiError('Unable to connect to the OCEANOS authentication service.', 0);
  }

  if (!response.ok) {
    let body: ApiErrorBody | undefined;
    try {
      body = (await response.json()) as ApiErrorBody;
    } catch {
      body = undefined;
    }

    const detail = body?.detail;
    const code = detail && !Array.isArray(detail) && typeof detail !== 'string'
      ? detail.code
      : undefined;
    throw new ApiError(
      getErrorMessage(body, `The request failed (${response.status}).`),
      response.status,
      code,
    );
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const authApi = {
  register(payload: RegisterRequest): Promise<User> {
    return request<User>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: LoginRequest): Promise<User> {
    return request<User>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  currentUser(): Promise<User> {
    return request<User>('/auth/me');
  },

  logout(): Promise<void> {
    return request<void>('/auth/logout', { method: 'POST' });
  },
};

export interface TelemetryApiReading {
  id: string;
  packet_sequence: number | null;
  temperature_c: number | null;
  ph: number | null;
  tds_ppm: number | null;
  turbidity_ntu: number | null;
  roll_deg: number | null;
  pitch_deg: number | null;
  acceleration_x: number | null;
  acceleration_y: number | null;
  acceleration_z: number | null;
  pump_on: boolean | null;
  rssi_dbm: number | null;
  snr_db: number | null;
  source: 'usb' | 'simulation' | 'api';
  received_at: string;
}

export interface TelemetryApiPayload {
  packet_sequence?: number;
  temperature_c?: number;
  ph?: number;
  tds_ppm?: number;
  turbidity_ntu?: number;
  roll_deg?: number;
  pitch_deg?: number;
  acceleration_x?: number;
  acceleration_y?: number;
  acceleration_z?: number;
  pump_on?: boolean;
  rssi_dbm?: number;
  snr_db?: number;
  source: 'usb' | 'api';
  received_at: string;
}

export const telemetryApi = {
  ingest(payload: TelemetryApiPayload): Promise<TelemetryApiReading> {
    return request<TelemetryApiReading>('/telemetry/readings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  latest(): Promise<TelemetryApiReading | null> {
    return request<TelemetryApiReading | null>('/telemetry/readings/latest');
  },
  history(limit = 100): Promise<{ items: TelemetryApiReading[]; count: number }> {
    return request(`/telemetry/readings?limit=${limit}`);
  },
};

export interface DashboardSnapshot {
  telemetry: TelemetryApiReading | null;
  water_quality: {
    score: number | null;
    category: 'excellent' | 'good' | 'moderate' | 'poor' | 'unavailable';
    parameters: Record<string, {
      name: string;
      status: 'normal' | 'caution' | 'poor' | 'unavailable';
      value: number | null;
      threshold: string;
      explanation: string;
      score: number | null;
    }>;
    formula: string;
    disclaimer: string;
    assessed_at: string;
  } | null;
  history: TelemetryApiReading[];
  sensor_status: {
    connected: boolean;
    source: 'usb' | 'simulation' | 'api' | 'unavailable';
    latest_received_at: string | null;
  };
  vessel_status: {
    connected: boolean;
    hardware_confirmed: boolean;
    gps_source: string;
    gps: { latitude: number; longitude: number } | null;
    pump: boolean | null;
  };
  alerts: string[];
}

export const dashboardApi = {
  snapshot(): Promise<DashboardSnapshot> {
    return request<DashboardSnapshot>('/dashboard/snapshot');
  },
};

export interface MissionApiWaypoint {
  id: string;
  sequence: number;
  latitude: number;
  longitude: number;
  altitude_m: number | null;
  visited: boolean;
  created_at: string;
}

export interface MissionApiResponse {
  id: string;
  name: string;
  description: string | null;
  status: 'planned' | 'in_progress' | 'paused' | 'completed' | 'cancelled';
  software_status_note: string;
  vessel_id: string | null;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
  waypoints: MissionApiWaypoint[];
  waypoint_count: number;
}

export const missionApi = {
  list(status?: string): Promise<MissionApiResponse[]> {
    return request(status ? `/missions?status=${status}` : '/missions');
  },
  create(name: string): Promise<MissionApiResponse> {
    return request('/missions', { method: 'POST', body: JSON.stringify({ name }) });
  },
  updateStatus(id: string, status: 'planned' | 'in_progress' | 'paused' | 'completed' | 'cancelled'): Promise<MissionApiResponse> {
    return request(`/missions/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
  },
  addWaypoint(id: string, latitude: number, longitude: number): Promise<MissionApiResponse> {
    return request(`/missions/${id}/waypoints`, {
      method: 'POST',
      body: JSON.stringify({ latitude, longitude }),
    });
  },
  recordBrowserPosition(latitude: number, longitude: number, accuracy: number | null): Promise<unknown> {
    return request('/missions/positions', {
      method: 'POST',
      body: JSON.stringify({
        latitude,
        longitude,
        accuracy_m: accuracy,
        source: 'browser_geolocation',
      }),
    });
  },
};

export interface ControlCommandApi {
  id: string;
  vessel_id: string | null;
  command_type: 'pump' | 'propulsion' | 'steering' | 'emergency_stop' | 'mode';
  payload: Record<string, unknown>;
  mode: 'simulated';
  state: 'queued' | 'sent' | 'hardware_confirmed' | 'rejected' | 'cancelled';
  hardware_confirmed: boolean;
  created_at: string;
  sent_at: string | null;
  confirmed_at: string | null;
}

export interface ControlStateApi {
  emergency_stop: boolean;
  pump_on: boolean;
  propulsion_state: 'standby' | 'simulated_running' | 'emergency_stopped';
  hardware_confirmed: boolean;
}

export const controlApi = {
  state(): Promise<ControlStateApi> {
    return request('/control/state');
  },
  command(commandType: ControlCommandApi['command_type'], payload: Record<string, unknown>): Promise<ControlCommandApi> {
    return request('/control/commands', {
      method: 'POST',
      body: JSON.stringify({ command_type: commandType, payload, mode: 'simulated' }),
    });
  },
  emergencyStop(): Promise<ControlCommandApi> {
    return request('/control/emergency-stop', { method: 'POST' });
  },
  clearEmergencyStop(): Promise<ControlStateApi> {
    return request('/control/emergency-stop/clear', { method: 'POST' });
  },
  history(): Promise<ControlCommandApi[]> {
    return request('/control/commands');
  },
};

export interface AnalyticsApiResponse {
  start: string;
  end: string;
  readings: Array<{
    id: string;
    packet_sequence: number | null;
    temperature_c: number | null;
    ph: number | null;
    tds_ppm: number | null;
    turbidity_ntu: number | null;
    pump_on: boolean | null;
    rssi_dbm: number | null;
    snr_db: number | null;
    source: string;
    received_at: string;
  }>;
  assessments: Array<{
    id: string;
    score: number | null;
    category: string;
    formula: string;
    disclaimer: string;
    assessed_at: string;
  }>;
  mission_ids: string[];
  gps_positions: Array<{
    latitude: number;
    longitude: number;
    source: string;
    recorded_at: string;
  }>;
  summary: {
    reading_count: number;
    assessment_count: number;
    mission_count: number;
    gps_source: string;
    average_temperature_c: number | null;
    average_ph: number | null;
    average_tds_ppm: number | null;
    average_turbidity_ntu: number | null;
    average_assessment_score: number | null;
  };
}

export const analyticsApi = {
  query(start: string, end: string, missionId?: string): Promise<AnalyticsApiResponse> {
    const params = new URLSearchParams({ start: `${start}T00:00:00Z`, end: `${end}T23:59:59Z` });
    if (missionId) params.set('mission_id', missionId);
    return request(`/analytics?${params.toString()}`);
  },
  async downloadReport(start: string, end: string, missionId?: string): Promise<void> {
    const params = new URLSearchParams({ start: `${start}T00:00:00Z`, end: `${end}T23:59:59Z` });
    if (missionId) params.set('mission_id', missionId);
    const response = await fetch(`${API_BASE_URL}/analytics/report?${params.toString()}`, {
      credentials: 'include',
    });
    if (!response.ok) throw new ApiError(`Report generation failed (${response.status}).`, response.status);
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `oceanos-report-${start}-${end}.pdf`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
