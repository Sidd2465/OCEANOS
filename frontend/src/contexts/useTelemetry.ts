import { useContext } from 'react';
import { TelemetryContext, type TelemetryContextValue } from './telemetry-context';

export function useTelemetry(): TelemetryContextValue {
  const context = useContext(TelemetryContext);
  if (!context) throw new Error('useTelemetry must be used within a TelemetryProvider.');
  return context;
}
