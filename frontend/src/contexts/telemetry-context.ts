import { createContext } from 'react';
import type { DataSourceMode, TelemetrySnapshot } from '../types/telemetry';
import type { DashboardSnapshot } from '../services/api';

export type UsbStatus = 'disconnected' | 'connecting' | 'connected' | 'unsupported' | 'error';

export interface TelemetryContextValue {
  telemetry: TelemetrySnapshot;
  sourceMode: DataSourceMode;
  usbStatus: UsbStatus;
  receivedUsbData: boolean;
  baudRate: number;
  usbError: string;
  setSourceMode: (mode: DataSourceMode) => void;
  setBaudRate: (baudRate: number) => void;
  connectUsb: () => Promise<void>;
  disconnectUsb: () => Promise<void>;
  backendSnapshot: DashboardSnapshot | null;
  backendLoading: boolean;
  backendError: string;
}

export const TelemetryContext = createContext<TelemetryContextValue | null>(null);
