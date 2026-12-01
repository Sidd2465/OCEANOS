# OCEANOS Frontend

Production-oriented React + TypeScript frontend foundation for the OCEANOS autonomous surface vehicle water-quality monitoring platform.

## Current scope

The frontend includes the existing authentication experience and a multi-page ocean-operations prototype:

- Split-screen login/signup interface with a cinematic ocean/ASV hero panel
- Frosted-glass authentication panel with premium marine styling
- Login form with email, password, show/hide password, remember me, and forgot-password flow
- Signup form with full name, email, password, and confirm password
- Frontend validation for required fields, email format, password length, and password confirmation
- Clear admin-approval messaging for new account requests
- Responsive layout for desktop and mobile
- Command Dashboard, Live Monitoring, Navigation & Missions, Boat Control, Digital Twin, and Analytics & Reports views
- Shared simulated sensor telemetry with live sensor cards, water-quality gauges, history charts, mission management, and vessel status
- Browser Web Serial sensor input with selectable baud rate (default 115200), serial parsing, connection/error feedback, and simulated-data fallback
- Simulation-only vessel controls; propulsion and steering inputs are never sent to hardware
- In-browser demo PDF generation and mock mission/date filters

## Authentication integration

Login and signup use the FastAPI authentication API. Copy `.env.example` to `.env` and set
`VITE_API_BASE_URL` to the backend API root (for example, `http://localhost:8000/api`).
The browser sends the session cookie with API requests; the cookie is HttpOnly and is not
stored in JavaScript-accessible storage.

- New accounts are created with the `user` role and `pending` status.
- Only approved accounts can sign in; pending and rejected accounts receive distinct messages.
- The backend exposes `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, and
  `POST /auth/logout` below the configured API root.
- Password reset remains unavailable because the backend does not provide a reset endpoint.

## Dashboard prototype

The dashboard opens at `/dashboard`. Its six pages are available at `/dashboard`, `/monitoring`,
`/missions`, `/control`, `/digital-twin`, and `/analytics`. Login and signup remain available at
`/login` and `/signup`.

All vessel and mission information is frontend mock data. Sensor readings update periodically in
Simulated Data mode. Choose USB Serial in the dashboard header and use USB Connect to request a
browser serial port; the incoming format is `TEMP:25.56 | PH:7.48 | TDS:682 | TURB:3.21`.
Web Serial requires a supported browser and secure context (localhost is treated as secure);
when unavailable, simulated readings continue and an explanatory message is shown. Switching
back to Simulated Data disconnects an active serial stream.

The backend requires `DATABASE_URL` and a randomly generated `JWT_SECRET_KEY` of at least
32 characters. See `../backend/.env.example` for the settings; do not use an empty or committed
secret. Generate a key with `python -c "import secrets; print(secrets.token_urlsafe(32))"`
and set it in `backend/.env`. For local HTTP development, set `COOKIE_SECURE=false`; keep
it enabled over HTTPS.
For a frontend and API on different sites, configure `COOKIE_SAMESITE=none` and keep
`COOKIE_SECURE=true`.

The backend has no administrator approval-management endpoint or admin UI yet, so approving
or rejecting accounts must be handled through the existing trusted administrative process.

## Tech stack

- React 19
- TypeScript
- Vite
- ESLint
- CSS Modules for authentication and responsive dashboard styles

No unnecessary dependencies were added for this feature.

## Project structure

```text
frontend/
├── public/
├── src/
│   ├── components/
│   │   ├── auth/
│   │   ├── dashboard/
│   │   └── ui/
│   ├── pages/
│   │   └── AuthPage.tsx
│   ├── contexts/
│   │   ├── AuthContext.tsx
│   │   ├── TelemetryContext.tsx
│   │   └── useTelemetry.ts
│   ├── services/
│   │   ├── api.ts
│   │   ├── mock-data.ts
│   │   └── serial-data.ts
│   ├── types/
│   │   ├── auth.ts
│   │   └── telemetry.ts
│   ├── utils/
│   │   └── validation.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── eslint.config.js
├── index.html
├── package.json
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
└── vite.config.ts
```

## Run the frontend

From the repository root:

```bash
cd frontend
npm install
npm run dev
```

Then open the local URL printed by Vite (typically `http://localhost:5173`).

## Available scripts

Run these from the `frontend/` directory:

```bash
npm run dev      # Start the Vite development server
npm run lint     # Run ESLint checks
npm run build    # Run TypeScript build checks and create a production build
npm run preview  # Preview the production build locally
```

## Notes

- The existing Vite project configuration was preserved.
- Template assets that are no longer referenced by the authentication UI were left in place to avoid unrelated file deletions.
- Dashboard data and control behavior are local-only prototypes; no telemetry or vessel-control backend endpoints are called.
