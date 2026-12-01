import type { Mission } from '../types/telemetry';

export const initialMissions: Mission[] = [
  { id: 'M03', name: 'Lake Scan — M03', date: '2026-10-28', status: 'In Progress', distanceKm: 2.84, duration: '00:42:16', waypoints: 5, totalWaypoints: 8 },
  { id: 'M02', name: 'North Shore Survey', date: '2026-10-12', status: 'Completed', distanceKm: 4.12, duration: '01:18:42', waypoints: 10, totalWaypoints: 10 },
  { id: 'M04', name: 'Harbor Water Scan', date: '2026-10-31', status: 'Planned', distanceKm: 0, duration: '—', waypoints: 0, totalWaypoints: 6 },
];

export const dailySensorHistory = Array.from({ length: 31 }, (_, index) => {
  const day = index + 1;
  const wave = Math.sin(index * 0.83);
  return {
    date: `2026-10-${String(day).padStart(2, '0')}`,
    ph: Number((7.42 + wave * 0.28).toFixed(2)),
    tds: Math.round(674 + wave * 48),
    turbidity: Number((3.1 + Math.cos(index * 0.61) * 0.8).toFixed(2)),
    temperature: Number((24.8 + Math.sin(index * 0.38) * 1.6).toFixed(1)),
  };
});
