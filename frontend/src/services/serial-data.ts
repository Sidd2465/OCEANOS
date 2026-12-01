import type { TelemetryPacket } from '../types/telemetry';

interface SerialPortLike {
  readable: ReadableStream<Uint8Array> | null;
  open(options: { baudRate: number }): Promise<void>;
  close(): Promise<void>;
}

interface SerialApi {
  requestPort(): Promise<SerialPortLike>;
}

interface NavigatorWithSerial extends Navigator {
  serial?: SerialApi;
}

export interface SerialConnection {
  disconnect(): Promise<void>;
}

export interface SerialCallbacks {
  onReading: (reading: TelemetryPacket) => void;
  onError: (message: string) => void;
  onDisconnect: () => void;
}

export function isWebSerialSupported(): boolean {
  return typeof navigator !== 'undefined' && Boolean((navigator as NavigatorWithSerial).serial);
}

function parseOptionalNumber(value: string): number | undefined {
  const normalized = value.trim();
  if (!normalized || normalized.toUpperCase() === 'N/A') return undefined;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseCsvReading(line: string): TelemetryPacket | null {
  const parts = line.trim().split(',').map((part) => part.trim());
  if (parts[0]?.toUpperCase() !== 'CSV' || parts.length < 14) return null;

  const packetSequence = parseOptionalNumber(parts[1]);
  const temperature = parseOptionalNumber(parts[2]);
  const ph = parseOptionalNumber(parts[3]);
  const tds = parseOptionalNumber(parts[4]);
  const turbidity = parseOptionalNumber(parts[5]);
  if (
    temperature === undefined ||
    ph === undefined ||
    tds === undefined ||
    turbidity === undefined ||
    ph < 0 || ph > 14 ||
    tds < 0 ||
    turbidity < 0
  ) return null;

  const pumpValue = parseOptionalNumber(parts[11]);
  if (pumpValue !== undefined && pumpValue !== 0 && pumpValue !== 1) return null;

  return {
    packetSequence,
    temperature,
    ph,
    tds,
    turbidity,
    roll: parseOptionalNumber(parts[6]),
    pitch: parseOptionalNumber(parts[7]),
    accelerationX: parseOptionalNumber(parts[8]),
    accelerationY: parseOptionalNumber(parts[9]),
    accelerationZ: parseOptionalNumber(parts[10]),
    pumpOn: pumpValue === undefined ? undefined : pumpValue === 1,
    rssi: parseOptionalNumber(parts[12]),
    snr: parseOptionalNumber(parts[13]),
    receivedAt: Date.now(),
  };
}

export function parseSerialReading(line: string): TelemetryPacket | null {
  const csv = parseCsvReading(line);
  if (csv) return csv;

  const trimmed = line.trim();
  if (trimmed.toUpperCase().startsWith('CSV')) return null;

  const values = new Map<string, number>();
  const parts = trimmed.split('|');
  if (parts.length !== 4) return null;
  for (const part of parts) {
    const match = part.trim().match(/^(TEMP|PH|TDS|TURB)\s*:\s*(-?\d+(?:\.\d+)?)$/i);
    if (!match) return null;
    const key = match[1].toUpperCase();
    if (values.has(key)) return null;
    values.set(key, Number(match[2]));
  }

  const temperature = values.get('TEMP');
  const ph = values.get('PH');
  const tds = values.get('TDS');
  const turbidity = values.get('TURB');
  if (
    temperature === undefined ||
    ph === undefined ||
    tds === undefined ||
    turbidity === undefined ||
    ![temperature, ph, tds, turbidity].every(Number.isFinite)
  ) {
    return null;
  }
  if (ph < 0 || ph > 14 || tds < 0 || turbidity < 0) return null;

  return { temperature, ph, tds, turbidity, receivedAt: Date.now() };
}

export async function connectSerial(
  baudRate: number,
  callbacks: SerialCallbacks,
): Promise<SerialConnection> {
  const serial = (navigator as NavigatorWithSerial).serial;
  if (!serial) throw new Error('Web Serial is not supported in this browser. Use Simulated Data instead.');

  const port = await serial.requestPort();
  await port.open({ baudRate });
  if (!port.readable) {
    await port.close();
    throw new Error('The selected serial port is not readable.');
  }

  const reader = port.readable.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let disconnectRequested = false;
  let readerReleased = false;
  let disconnectTask: Promise<void> | undefined;
  let disconnectNotified = false;

  const notifyDisconnect = () => {
    if (disconnectNotified) return;
    disconnectNotified = true;
    callbacks.onDisconnect();
  };

  const consume = async () => {
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.trim()) continue;
          const reading = parseSerialReading(line);
          if (reading) callbacks.onReading(reading);
          else if (line.trim().startsWith('CSV') || line.includes('|')) {
            callbacks.onError(`Malformed sensor data received: ${line.slice(0, 100)}`);
          }
        }

        const frameStart = buffer.lastIndexOf('TEMP:');
        const csvStart = buffer.lastIndexOf('CSV');
        const candidateStart = [frameStart, csvStart].filter((index) => index >= 0).sort((a, b) => b - a)[0];
        if (candidateStart !== undefined && candidateStart > 0) buffer = buffer.slice(candidateStart);
        const reading = parseSerialReading(buffer);
        if (reading) {
          callbacks.onReading(reading);
          buffer = '';
        } else if (buffer.length > 512) {
          callbacks.onError('Serial data frame exceeded the expected size and was discarded.');
          buffer = '';
        }
      }
    } catch (error) {
      if (!disconnectRequested) {
        callbacks.onError(error instanceof Error ? error.message : 'Serial connection was interrupted.');
      }
    } finally {
      reader.releaseLock();
      readerReleased = true;
      if (!disconnectRequested) notifyDisconnect();
    }
  };

  const readerTask = consume();
  return {
    disconnect() {
      if (disconnectTask) return disconnectTask;
      disconnectRequested = true;
      disconnectTask = (async () => {
        if (!readerReleased) await reader.cancel();
        await readerTask;
        await port.close();
        notifyDisconnect();
      })();
      return disconnectTask;
    },
  };
}
