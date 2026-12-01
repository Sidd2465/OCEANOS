import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { connectSerial, isWebSerialSupported, type SerialConnection } from '../services/serial-data';
import type {
  DataSourceMode,
  SensorReadings,
  TelemetrySnapshot,
  VesselStatus,
} from '../types/telemetry';
import { TelemetryContext, type UsbStatus } from './telemetry-context';
import { dashboardApi, telemetryApi, type DashboardSnapshot } from '../services/api';

const initialSensors: SensorReadings = { temperature: 25.6, ph: 7.48, tds: 682, turbidity: 3.21 };
const initialVessel: VesselStatus = {
  battery: 87,
  communication: 'online',
  gps: 'locked',
  autopilot: 'standby',
  speed: 1.2,
  heading: 87.4,
  latitude: null,
  longitude: null,
};

function vary(value: number, amount: number, decimals: number): number {
  return Number((value + (Math.random() - 0.5) * amount).toFixed(decimals));
}

export function TelemetryProvider({ children }: { children: ReactNode }) {
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>({
    sensors: initialSensors,
    vessel: initialVessel,
    history: Array.from({ length: 24 }, () => initialSensors),
    updatedAt: 0,
  });
  const [sourceMode, setSourceMode] = useState<DataSourceMode>('simulated');
  const [usbStatus, setUsbStatus] = useState<UsbStatus>('disconnected');
  const [receivedUsbData, setReceivedUsbData] = useState(false);
  const [baudRate, setBaudRate] = useState(115200);
  const [usbError, setUsbError] = useState('');
  const [serialConnection, setSerialConnection] = useState<SerialConnection | null>(null);
  const seenUsbPackets = useRef(new Set<number>());
  const [backendSnapshot, setBackendSnapshot] = useState<DashboardSnapshot | null>(null);
  const [backendLoading, setBackendLoading] = useState(true);
  const [backendError, setBackendError] = useState('');

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const snapshot = await dashboardApi.snapshot();
        if (active) {
          setBackendSnapshot(snapshot);
          setBackendError('');
        }
      } catch (error) {
        if (active) setBackendError(error instanceof Error ? error.message : 'Unable to load backend telemetry.');
      } finally {
        if (active) setBackendLoading(false);
      }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 5000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (usbStatus === 'connected') return;
      setTelemetry((current) => {
        const sensors: SensorReadings = {
          temperature: Math.max(0, vary(current.sensors.temperature, 0.24, 2)),
          ph: Math.min(14, Math.max(0, vary(current.sensors.ph, 0.08, 2))),
          tds: Math.max(0, Math.round(vary(current.sensors.tds, 12, 0))),
          turbidity: Math.max(0, vary(current.sensors.turbidity, 0.16, 2)),
        };
        const history = [...current.history.slice(-29), sensors];
        return { ...current, sensors, history, updatedAt: Date.now() };
      });
    }, 2500);
    return () => window.clearInterval(timer);
  }, [usbStatus]);

  const connectUsb = useCallback(async () => {
    setUsbError('');
    setReceivedUsbData(false);
    setSourceMode('usb');
    if (!isWebSerialSupported()) {
      setUsbStatus('unsupported');
      setUsbError('Web Serial is not supported in this browser. Simulated readings will continue.');
      return;
    }
    setUsbStatus('connecting');
    try {
      const connection = await connectSerial(baudRate, {
        onReading(reading) {
          setReceivedUsbData(true);
          setTelemetry((current) => ({
            ...current,
            sensors: reading,
            history: [...current.history.slice(-29), reading],
            updatedAt: Date.now(),
          }));
          setUsbError('');
          if (reading.packetSequence !== undefined) {
            if (seenUsbPackets.current.has(reading.packetSequence)) return;
            seenUsbPackets.current.add(reading.packetSequence);
            if (seenUsbPackets.current.size > 500) {
              const oldest = seenUsbPackets.current.values().next().value;
              if (oldest !== undefined) seenUsbPackets.current.delete(oldest);
            }
          }
          void telemetryApi.ingest({
            packet_sequence: reading.packetSequence,
            temperature_c: reading.temperature,
            ph: reading.ph,
            tds_ppm: reading.tds,
            turbidity_ntu: reading.turbidity,
            roll_deg: reading.roll,
            pitch_deg: reading.pitch,
            acceleration_x: reading.accelerationX,
            acceleration_y: reading.accelerationY,
            acceleration_z: reading.accelerationZ,
            pump_on: reading.pumpOn,
            rssi_dbm: reading.rssi,
            snr_db: reading.snr,
            source: 'usb',
            received_at: new Date(reading.receivedAt).toISOString(),
          }).catch((error: unknown) => {
            setUsbError(error instanceof Error ? `Telemetry storage failed: ${error.message}` : 'Telemetry storage failed.');
          });
        },
        onError(message) {
          setUsbError(message);
        },
        onDisconnect() {
          setSerialConnection(null);
          setUsbStatus('disconnected');
          setReceivedUsbData(false);
        },
      });
      setSerialConnection(connection);
      setUsbStatus('connected');
    } catch (error) {
      setUsbStatus('error');
      setReceivedUsbData(false);
      setUsbError(error instanceof Error ? error.message : 'Unable to connect to the selected serial port.');
    }
  }, [baudRate]);

  const disconnectUsb = useCallback(async () => {
    if (serialConnection) {
      try {
        await serialConnection.disconnect();
        setSerialConnection(null);
        setUsbStatus('disconnected');
        setUsbError('');
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unable to disconnect from the serial port.';
        setUsbError(message);
        setUsbStatus('error');
        throw error;
      }
    } else {
      setUsbStatus('disconnected');
      setUsbError('');
    }
  }, [serialConnection]);

  useEffect(() => () => {
    void serialConnection?.disconnect().catch((error: unknown) => {
      console.error('Unable to close the USB serial connection.', error);
    });
  }, [serialConnection]);

  const value = useMemo(
    () => ({
      telemetry,
      sourceMode,
      usbStatus,
      receivedUsbData,
      baudRate,
      usbError,
      setSourceMode,
      setBaudRate,
      connectUsb,
      disconnectUsb,
      backendSnapshot,
      backendLoading,
      backendError,
    }),
    [telemetry, sourceMode, usbStatus, receivedUsbData, baudRate, usbError, connectUsb, disconnectUsb, backendSnapshot, backendLoading, backendError],
  );

  return <TelemetryContext.Provider value={value}>{children}</TelemetryContext.Provider>;
}
