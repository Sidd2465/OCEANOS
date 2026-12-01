export interface SensorReadings {
  temperature: number;
  ph: number;
  tds: number;
  turbidity: number;
}

export interface TelemetryPacket extends SensorReadings {
  packetSequence?: number;
  roll?: number;
  pitch?: number;
  accelerationX?: number;
  accelerationY?: number;
  accelerationZ?: number;
  pumpOn?: boolean;
  rssi?: number;
  snr?: number;
  receivedAt: number;
}

export interface VesselStatus {
  battery: number;
  communication: 'online' | 'offline';
  gps: 'locked' | 'searching';
  autopilot: 'active' | 'standby';
  speed: number;
  heading: number;
  latitude: number | null;
  longitude: number | null;
}

export interface TelemetrySnapshot {
  sensors: SensorReadings;
  vessel: VesselStatus;
  history: SensorReadings[];
  updatedAt: number;
}

export interface Mission {
  id: string;
  name: string;
  date: string;
  status: 'In Progress' | 'Paused' | 'Completed' | 'Planned';
  distanceKm: number;
  duration: string;
  waypoints: number;
  totalWaypoints: number;
}

export type DataSourceMode = 'simulated' | 'usb';
