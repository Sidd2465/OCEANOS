# OCEANOS

Autonomous Surface Vehicle – Water Quality Monitoring and Control Platform.

## Repository layout

- `frontend/` — React + TypeScript + Vite frontend foundation
- `backend/` — FastAPI backend with authentication and progressively developed platform APIs
- `docs/` — Project documentation

## Frontend

The frontend authentication experience is integrated with the FastAPI backend. Dashboard and
platform modules are not implemented yet.

### Run locally

```bash
cd frontend
npm install
npm run dev
```

### Checks

```bash
cd frontend
npm run lint
npm run build
```

See [`frontend/README.md`](frontend/README.md) for structure, authentication setup, and implementation details.

## Implementation status

- FastAPI provides authenticated telemetry ingestion/history, rule-based water-quality assessment,
  dashboard snapshots, missions and waypoints, GPS source tracking, simulated control commands,
  analytics, and database-generated PDF reports.
- USB CSV parsing accepts `CSV,sequence,temperature,pH,TDS,turbidity,roll,pitch,accelX,accelY,accelZ,pump,rssi,snr`.
- Simulation mode is separate from USB and backend telemetry.
- Physical propulsion, steering, motor, and vessel GPS states are not claimed unless hardware
  communication and confirmation exist.
- Browser geolocation is stored and labelled as laptop/browser location, never as boat GPS.
