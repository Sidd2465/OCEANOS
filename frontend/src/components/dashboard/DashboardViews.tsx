import { useEffect, useState } from 'react';
import { useTelemetry } from '../../contexts/useTelemetry';
import type { Mission, SensorReadings } from '../../types/telemetry';
import { Icon } from './Icons';
import { analyticsApi, controlApi, missionApi, type AnalyticsApiResponse } from '../../services/api';

export type DashboardPageId = 'dashboard' | 'monitoring' | 'missions' | 'control' | 'twin' | 'analytics';

const format = (value: number, digits = 1) => value.toFixed(digits);
function QualityGauge({ score, category = 'unavailable' }: { score: number | null; category?: string }) {
  const circumference = 2 * Math.PI * 35;
  const gaugeScore = score ?? 0;
  const label = category === 'unavailable' ? 'Unavailable' : category.charAt(0).toUpperCase() + category.slice(1);
  return (
    <div className="quality-gauge" aria-label={`Water quality index ${score ?? 'unavailable'}, ${label}`}>
      <svg viewBox="0 0 88 88" aria-hidden="true">
        <circle cx="44" cy="44" r="35" className="gauge-track" />
        <circle
          cx="44"
          cy="44"
          r="35"
          className="gauge-value"
          strokeDasharray={`${(gaugeScore / 100) * circumference} ${circumference}`}
        />
      </svg>
      <div className="gauge-copy"><strong>{score ?? '—'}</strong><span>{label}</span></div>
    </div>
  );
}

function SensorCard({ name, value, unit, icon, tone }: {
  name: string;
  value: string;
  unit?: string;
  icon: 'water' | 'temperature' | 'sensor';
  tone?: string;
}) {
  return (
    <article className="sensor-card">
      <span className={`sensor-icon ${tone ?? ''}`}><Icon name={icon} size={19} /></span>
      <div className="sensor-details">
        <span className="sensor-label">{name}</span>
        <strong>{value}<small>{unit}</small></strong>
      </div>
      <span className="sensor-condition">{name === 'pH' ? 'Normal' : name === 'TDS' ? 'Good' : 'Normal'}</span>
    </article>
  );
}

function SensorCards() {
  const { telemetry, sourceMode, backendSnapshot } = useTelemetry();
  const backend = sourceMode === 'usb' ? backendSnapshot?.telemetry : null;
  const sensors = backend ? {
    temperature: backend.temperature_c ?? 0,
    ph: backend.ph ?? 0,
    tds: backend.tds_ppm ?? 0,
    turbidity: backend.turbidity_ntu ?? 0,
  } : telemetry.sensors;
  return (
    <div className="sensor-grid">
      <SensorCard name="pH" value={backend?.ph == null && sourceMode === 'usb' ? 'Unavailable' : format(sensors.ph, 2)} icon="water" tone="blue" />
      <SensorCard name="TDS" value={backend?.tds_ppm == null && sourceMode === 'usb' ? 'Unavailable' : String(Math.round(sensors.tds))} unit={backend?.tds_ppm == null && sourceMode === 'usb' ? '' : ' ppm'} icon="sensor" />
      <SensorCard name="Turbidity" value={backend?.turbidity_ntu == null && sourceMode === 'usb' ? 'Unavailable' : format(sensors.turbidity, 2)} unit={backend?.turbidity_ntu == null && sourceMode === 'usb' ? '' : ' NTU'} icon="sensor" tone="purple" />
      <SensorCard name="Temperature" value={backend?.temperature_c == null && sourceMode === 'usb' ? 'Unavailable' : format(sensors.temperature, 1)} unit={backend?.temperature_c == null && sourceMode === 'usb' ? '' : ' °C'} icon="temperature" tone="blue" />
    </div>
  );
}

function TrendChart({ height = 150, metric = 'pH', readings, daily = false }: {
  height?: number;
  metric?: string;
  readings?: SensorReadings[];
  daily?: boolean;
}) {
  const { telemetry } = useTelemetry();
  const history = readings ?? telemetry.history;
  const getValue = (reading: SensorReadings) => {
    if (metric === 'TDS') return reading.tds;
    if (metric === 'Turbidity') return reading.turbidity;
    if (metric === 'Temperature') return reading.temperature;
    if (metric === 'OWQI') return reading.ph;
    return reading.ph;
  };
  const data = history.length ? history.map(getValue) : [0, 0];
  const min = Math.min(...data) - 0.5;
  const max = Math.max(...data) + 0.5;
  const points = data.map((value, index) => {
    const x = 8 + (index / Math.max(data.length - 1, 1)) * 284;
    const y = 110 - ((value - min) / (max - min || 1)) * 86;
    return `${x},${y}`;
  }).join(' ');
  const last = points.split(' ').at(-1)?.split(',') ?? ['292', '60'];
  return (
    <svg className="trend-chart" viewBox="0 0 300 128" preserveAspectRatio="none" style={{ height }} role="img" aria-label={`${metric} trend chart`}>
      {[24, 52, 80, 108].map((y) => <line key={y} x1="7" y1={y} x2="294" y2={y} className="chart-grid" />)}
      <polyline points={points} className="chart-line" />
      <circle cx={last[0]} cy={last[1]} r="3" className="chart-end" />
      <text x="8" y="124" className="chart-axis">{daily ? 'Start' : '14:00'}</text>
      <text x="145" y="124" className="chart-axis">{daily ? 'Mid-range' : '14:15'}</text>
      <text x="270" y="124" className="chart-axis">{daily ? 'End' : '14:30'}</text>
    </svg>
  );
}

function StatusItem({ icon, label, value, good = true }: { icon: 'battery' | 'signal' | 'gps' | 'autopilot' | 'control'; label: string; value: string; good?: boolean }) {
  return (
    <div className="status-item">
      <Icon name={icon} size={15} />
      <span>{label}</span>
      <strong className={good ? 'text-good' : 'text-warn'}><i className={`status-dot ${good ? 'good' : 'warn'}`} />{value}</strong>
    </div>
  );
}

function VesselScene() {
  return (
    <div className="vessel-scene">
      <div className="scene-sun" />
      <div className="scene-water" />
      <div className="scene-caption"><span className="live-dot" /> OCEANOS-01 <small>Autonomous Surface Vehicle</small></div>
      <svg className="vessel-illustration" viewBox="0 0 600 220" role="img" aria-label="Illustration of the OCEANOS autonomous research vessel">
        <path d="M85 145 505 143 457 190 185 198 116 180Z" fill="#061c29" stroke="#1b8c91" strokeWidth="3" />
        <path d="m124 140 332 2-34 34-254 4-34-15Z" fill="#e1f4f3" />
        <path d="m167 127 229 1 31 14-304-1Z" fill="#183c48" />
        <path d="m204 117 153 1 31 10-221-1Z" fill="#d8eded" />
        <path d="M276 115V48h8v67M259 70h43v5h-43M265 51h31v13h-31Z" fill="#142f3e" stroke="#74ddd0" strokeWidth="2" />
        <path d="m284 50 21-16M285 60l26-8M278 81h-35" stroke="#9ceee3" strokeWidth="2" />
        <circle cx="284" cy="46" r="4" fill="#53e0ce" />
        <path d="m143 163 296 1" stroke="#42dbcc" strokeWidth="4" />
        <path d="m100 201 95 8m30-8 134 8m30-8 111 5" stroke="#c1ffff" strokeOpacity=".35" strokeWidth="3" />
        <text x="279" y="158" fill="#07303b" fontSize="12" fontWeight="700" letterSpacing="3">OCEANOS</text>
      </svg>
      <span className="scene-camera"><Icon name="monitor" size={14} /> Live Camera</span>
    </div>
  );
}

export function CommandDashboard() {
  const { telemetry, sourceMode, backendSnapshot, backendLoading, backendError } = useTelemetry();
  const assessment = sourceMode === 'usb' ? backendSnapshot?.water_quality : null;
  const score = sourceMode === 'usb' ? assessment?.score ?? null : null;
  const category = sourceMode === 'usb' ? assessment?.category ?? 'unavailable' : 'unavailable';
  const sensorConnected = sourceMode === 'usb'
    ? backendSnapshot?.sensor_status.connected ?? false
    : false;
  return (
    <div className="view-grid command-grid">
      <section className="panel vessel-panel"><VesselScene /></section>
      <section className="panel quality-panel">
        <div className="panel-heading"><h2>Water Quality Index</h2><span className="info-mark">i</span></div>
        <QualityGauge score={score} category={sourceMode === 'usb' ? category : 'unavailable'} />
        {sourceMode !== 'usb' && <div className="safety-message"><div><strong>Simulated Data</strong><p>Live backend assessment unavailable while simulation mode is selected.</p></div></div>}
        {sourceMode === 'usb' && backendLoading && <div className="safety-message"><div><strong>Loading backend data…</strong></div></div>}
        {sourceMode === 'usb' && backendError && <div className="safety-message"><div><strong>Backend unavailable</strong><p>{backendError}</p></div></div>}
        <div className="quality-legend"><span>Excellent <small>(90–100)</small></span><span>Good <small>(70–89)</small></span><span>Moderate <small>(50–69)</small></span><span>Poor <small>(25–49)</small></span></div>
        <svg className="quality-spark" viewBox="0 0 210 35" aria-hidden="true"><path d="M0 24c20-18 25 13 44 0s21-12 39-2 25 8 44-5 22 7 39 1 20-10 44-4" /></svg>
      </section>
      <section className="sensor-span"><SensorCards /></section>
      <section className="panel system-panel">
        <div className="panel-heading"><h2>System Status</h2></div>
        <StatusItem icon="battery" label="Battery" value={sourceMode === 'usb' ? 'Unavailable' : `${telemetry.vessel.battery}% simulated`} good={sourceMode !== 'usb'} />
        <StatusItem icon="signal" label="Sensor connection" value={sensorConnected ? 'Online' : 'Offline'} good={sensorConnected} />
        <StatusItem icon="gps" label="GPS" value={backendSnapshot?.vessel_status.gps_source === 'boat_gps' ? 'Boat GPS' : 'Unavailable'} good={backendSnapshot?.vessel_status.gps_source === 'boat_gps'} />
        <StatusItem icon="autopilot" label="Autopilot" value="Standby" good={false} />
      </section>
    </div>
  );
}

export function LiveMonitoring() {
  const { sourceMode, backendSnapshot, backendLoading, backendError } = useTelemetry();
  const assessment = sourceMode === 'usb' ? backendSnapshot?.water_quality : null;
  const score = sourceMode === 'usb' ? assessment?.score ?? null : null;
  const category = sourceMode === 'usb' ? assessment?.category ?? 'unavailable' : 'unavailable';
  return (
    <div className="view-grid monitoring-grid">
      <section className="sensor-span"><SensorCards /></section>
      <section className="panel monitoring-quality">
        <div className="panel-heading"><h2>OWQI (Overall Water Quality Index)</h2></div>
        <QualityGauge score={score} category={category} />
        {sourceMode === 'usb' && assessment
          ? <div className="safety-message"><span className="safety-icon"><Icon name="check" size={19} /></span><div><strong>Water Quality: {category}</strong><p>{assessment.disclaimer}</p></div></div>
          : <div className="safety-message"><span className="safety-icon"><Icon name="check" size={19} /></span><div><strong>{sourceMode === 'usb' ? 'Assessment unavailable' : 'Simulated Data'}</strong><p>{sourceMode === 'usb' ? (backendLoading ? 'Loading live assessment…' : backendError || 'Waiting for telemetry.') : 'Backend assessment is not applied to simulation mode.'}</p></div></div>}
      </section>
      <section className="panel prediction-panel">
        <div className="panel-heading"><h2>Rule-Based Assessment</h2></div>
        <div className="prediction"><span className="shield-check"><Icon name="autopilot" size={25} /></span><strong>{category}</strong></div>
        <div className="confidence">{sourceMode === 'usb' ? 'No ML safety claim' : 'Simulation mode'}</div>
        <div className="prediction-watermark">≋</div>
      </section>
      <section className="panel chart-panel monitoring-chart">
        <div className="panel-heading"><h2><Icon name="analytics" size={15} /> Sensor Trends (Last 30 Minutes)</h2><div className="chart-legend"><span><i className="legend-dot cyan" />pH</span><span><i className="legend-dot green" />TDS</span><span><i className="legend-dot yellow" />Turbidity</span><span><i className="legend-dot orange" />Temperature</span></div></div>
        <TrendChart height={174} />
      </section>
    </div>
  );
}

export function NavigationMissions({ missions, setMissions }: { missions: Mission[]; setMissions: (missions: Mission[]) => void }) {
  const [notice, setNotice] = useState('');
  const [gpsNotice, setGpsNotice] = useState(navigator.geolocation
    ? 'Laptop/browser GPS permission not yet granted'
    : 'Laptop/browser geolocation is unsupported');
  const [browserCoordinates, setBrowserCoordinates] = useState<{ latitude: number; longitude: number } | null>(null);
  const [mapZoom, setMapZoom] = useState(1);
  const [selectedMissionId, setSelectedMissionId] = useState('M03');
  const activeMission = missions.find((mission) => mission.id === selectedMissionId)
    ?? missions.find((mission) => mission.status === 'In Progress' || mission.status === 'Paused')
    ?? missions.find((mission) => mission.status === 'Planned')
    ?? missions[0];
  useEffect(() => {
    let active = true;
    void missionApi.list().then((items) => {
      if (!active) return;
      const mapped: Mission[] = items.map((item) => ({
        id: item.id,
        name: item.name,
        date: item.created_at.slice(0, 10),
        status: item.status === 'in_progress'
          ? 'In Progress'
          : item.status === 'paused'
            ? 'Paused'
            : item.status === 'completed'
              ? 'Completed'
              : 'Planned',
        distanceKm: 0,
        duration: '—',
        waypoints: item.waypoints.filter((waypoint) => waypoint.visited).length,
        totalWaypoints: item.waypoint_count,
      }));
      if (mapped.length) setMissions(mapped);
    }).catch((error: unknown) => {
      if (active) setNotice(error instanceof Error ? error.message : 'Unable to load missions.');
    });

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const latitude = position.coords.latitude;
          const longitude = position.coords.longitude;
          setBrowserCoordinates({ latitude, longitude });
          setGpsNotice(`Laptop/browser location: ${latitude.toFixed(5)}, ${longitude.toFixed(5)} — not boat GPS`);
          void missionApi.recordBrowserPosition(latitude, longitude, position.coords.accuracy).catch(() => undefined);
        },
        () => setGpsNotice('Laptop/browser location unavailable'),
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 30000 },
      );
    }
    return () => { active = false; };
  }, [setMissions]);
  const updateMission = (status: Mission['status']) => {
    if (!activeMission) return;
    const backendStatus = status === 'In Progress'
      ? 'in_progress'
      : status === 'Paused'
        ? 'paused'
        : 'completed';
    void missionApi.updateStatus(activeMission.id, backendStatus).then(() => {
      setMissions(missions.map((mission) => mission.id === activeMission.id ? { ...mission, status } : mission));
      setNotice(`${activeMission.name} software status changed to ${status}. No physical vessel action occurred.`);
    }).catch((error: unknown) => setNotice(error instanceof Error ? error.message : 'Unable to update mission status.'));
  };
  const addWaypoint = () => {
    if (!activeMission) return;
    if (!browserCoordinates) {
      setNotice('Browser location is unavailable. A waypoint cannot be added until location permission is granted.');
      return;
    }
    void missionApi.addWaypoint(activeMission.id, browserCoordinates.latitude, browserCoordinates.longitude).then((item) => {
      setMissions(missions.map((mission) => mission.id === activeMission.id
        ? { ...mission, totalWaypoints: item.waypoint_count }
        : mission));
      setNotice('Waypoint added to the digital mission. Coordinates use a required future map input.');
    }).catch((error: unknown) => setNotice(error instanceof Error ? error.message : 'Unable to add waypoint.'));
  };
  const createMission = () => {
    const number = missions.length + 1;
    void missionApi.create(`Water Survey — M${String(number).padStart(2, '0')}`).then((item) => {
      const mission: Mission = {
        id: item.id,
        name: item.name,
        date: item.created_at.slice(0, 10),
        status: 'Planned',
        distanceKm: 0,
        duration: '—',
        waypoints: 0,
        totalWaypoints: 0,
      };
      setMissions([mission, ...missions]);
      setSelectedMissionId(mission.id);
      setNotice(`${mission.name} created as a digital mission. No vessel action occurred.`);
    }).catch((error: unknown) => setNotice(error instanceof Error ? error.message : 'Unable to create mission.'));
  };
  return (
    <div className="view-grid mission-grid">
      <section className="panel map-panel">
        <div className="map-overlay"><span className="live-pill"><i className="status-dot good" /> Live Tracking</span></div>
        <svg className="map-art" viewBox="0 0 720 380" preserveAspectRatio="xMidYMid slice" style={{ transform: `scale(${mapZoom})` }} role="img" aria-label="Map showing vessel route and mission waypoints">
          <defs><pattern id="map-grid" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="#4ba4a0" strokeOpacity=".13" strokeWidth="1" /></pattern></defs>
          <rect width="720" height="380" fill="#073444" />
          <path d="M0 0h210l14 53-32 19 29 44-36 37 26 44-34 37 27 48-38 34 15 64H0z" fill="#315a4c" stroke="#74aa87" strokeOpacity=".5" strokeWidth="3" />
          <path d="M50 0q25 40 14 72t38 53q-20 36-7 70t38 53q-18 38 7 70t-2 62M125 0q18 48-5 82t12 72q17 30-2 69t17 58q17 38-1 99M8 117q68-6 152 22M4 251q74-31 171-9" fill="none" stroke="#99bd8d" strokeOpacity=".5" strokeWidth="3" />
          <rect width="720" height="380" fill="url(#map-grid)" />
          <path d="M232 286 259 224 307 196 326 130 391 105 424 156 484 171 519 231 602 258 664 313" fill="none" stroke="#26e1d4" strokeWidth="4" strokeDasharray="1 0" />
          {[ [232,286], [307,196], [391,105], [484,171], [602,258], [664,313] ].map(([x,y], i) => <g key={i}><circle cx={x} cy={y} r={i === 2 ? 10 : 6} fill="#d9ffff" stroke="#28e7df" strokeWidth="3" /><circle cx={x} cy={y} r="15" fill="none" stroke="#36eee2" strokeOpacity=".35" /></g>)}
          <circle cx="424" cy="156" r="23" fill="#03c9c1" fillOpacity=".24" stroke="#35f0dc" strokeWidth="2" /><text x="424" y="162" textAnchor="middle" fill="#cafff9" fontSize="18">▲</text>
        </svg>
        <div className="map-zoom"><button aria-label="Zoom in" onClick={() => setMapZoom((zoom) => Math.min(1.6, zoom + 0.15))}>+</button><button aria-label="Zoom out" onClick={() => setMapZoom((zoom) => Math.max(1, zoom - 0.15))}>−</button></div>
        <div className="map-coordinates">{gpsNotice}</div>
      </section>
      <section className="panel mission-summary">
        {activeMission ? <>
          <div className="panel-heading"><h2><Icon name="calendar" size={16} /> Mission: <select className="mission-picker" aria-label="Select mission" value={activeMission.id} onChange={(event) => setSelectedMissionId(event.target.value)}>{missions.map((mission) => <option key={mission.id} value={mission.id}>{mission.name}</option>)}</select></h2><span className={`mission-state ${activeMission.status === 'In Progress' ? 'active' : ''}`}>{activeMission.status}</span></div>
          <div className="mission-stats"><span><Icon name="missions" />Status<strong>{activeMission.status}</strong></span><span><Icon name="speed" />Distance Covered<strong>{format(activeMission.distanceKm, 2)} km</strong></span><span><Icon name="clock" />Elapsed Time<strong>{activeMission.duration}</strong></span><span><Icon name="pin" />Waypoints<strong>{activeMission.waypoints} / {activeMission.totalWaypoints}</strong></span></div>
          <div className="progress-track"><span style={{ width: `${Math.min(100, (activeMission.waypoints / activeMission.totalWaypoints) * 100)}%` }} /></div>
          <div className="mission-progress-caption">{Math.round((activeMission.waypoints / activeMission.totalWaypoints) * 100)}% complete</div>
          <div className="mission-actions">
            {activeMission.status === 'Planned' || activeMission.status === 'Paused'
              ? <button className="button button-primary" onClick={() => updateMission('In Progress')}><Icon name="play" /> {activeMission.status === 'Paused' ? 'Resume Mission' : 'Start Mission'}</button>
              : <button className="button" disabled={activeMission.status === 'Completed'} onClick={() => updateMission('Paused')}><Icon name="pause" /> Pause Mission</button>}
            <button className="button button-danger" disabled={activeMission.status === 'Completed'} onClick={() => updateMission('Completed')}><Icon name="stop" /> End Mission</button>
          </div>
        </> : <div className="empty-state"><Icon name="missions" size={26} /><h3>No missions yet</h3><p>Create a mission to start vessel tracking.</p></div>}
      </section>
      <section className="panel waypoint-panel">
        <div className="panel-heading"><h2><Icon name="pin" size={16} /> Waypoints <small>({activeMission?.totalWaypoints ?? 0})</small></h2><div className="waypoint-actions"><button className="button button-small" onClick={createMission}><Icon name="plus" /> New Mission</button><button className="button button-primary button-small" onClick={addWaypoint} disabled={!activeMission || activeMission.status === 'Completed'}><Icon name="plus" /> Add Waypoint</button></div></div>
        <div className="waypoint-list">{Array.from({ length: activeMission?.totalWaypoints ?? 0 }, (_, index) => <span className={`waypoint ${index < (activeMission?.waypoints ?? 0) ? 'visited' : ''}`} key={index}>W{index + 1}<Icon name={index < (activeMission?.waypoints ?? 0) ? 'check' : 'pin'} size={12} /></span>)}</div>
      </section>
      {notice && <div className="inline-notice" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss"><Icon name="close" size={14} /></button></div>}
    </div>
  );
}

export function BoatControl() {
  const [mode, setMode] = useState<'Manual Control' | 'Autonomous' | 'Waypoint Mode'>('Manual Control');
  const [speed, setSpeed] = useState(40);
  const [steering, setSteering] = useState(0);
  const [motorsOn, setMotorsOn] = useState(false);
  const [emergency, setEmergency] = useState(false);
  const [notice, setNotice] = useState('All controls are simulation only.');
  const sendSimulationCommand = (commandType: 'pump' | 'propulsion' | 'steering' | 'mode', payload: Record<string, unknown>, successMessage: string) => {
    void controlApi.command(commandType, payload).then((command) => {
      setNotice(`${successMessage} State: ${command.state}; hardware_confirmed: ${command.hardware_confirmed}.`);
    }).catch((error: unknown) => setNotice(error instanceof Error ? error.message : 'Unable to queue simulated control command.'));
  };
  const moveDirection = (direction: string) => {
    if (!motorsOn) {
      setNotice('Start motors in simulation before sending a direction input.');
      return;
    }
    sendSimulationCommand('steering', { direction, simulated: true }, `Simulated direction input: ${direction}.`);
  };
  return (
    <div className="view-grid control-grid">
      <section className="panel controller-panel">
        <div className="mode-tabs">{(['Manual Control', 'Autonomous', 'Waypoint Mode'] as const).map((item) => <button className={mode === item ? 'selected' : ''} key={item} onClick={() => { setMode(item); setNotice(`Simulation mode changed to ${item}.`); }}>{item}</button>)}</div>
        <div className="control-console">
          <div className="direction-pad">
            <button className="direction up" aria-label="Simulate forward" onClick={() => moveDirection('forward')}>↑</button>
            <button className="direction left" aria-label="Simulate left" onClick={() => moveDirection('left')}>‹</button>
            <span className="direction-center"><Icon name="compass" size={27} /></span>
            <button className="direction right" aria-label="Simulate right" onClick={() => moveDirection('right')}>›</button>
            <button className="direction down" aria-label="Simulate reverse" onClick={() => moveDirection('reverse')}>↓</button>
          </div>
          <div className="range-controls">
            <label>Speed <strong>{speed}<small>%</small></strong><input type="range" min="0" max="100" value={speed} onChange={(event) => setSpeed(Number(event.target.value))} /></label>
            <label>Steering <strong>{steering}<small>°</small></strong><input type="range" min="-45" max="45" value={steering} onChange={(event) => setSteering(Number(event.target.value))} /></label>
          </div>
        </div>
        <div className="motor-actions">
          <button className="button button-primary" disabled={motorsOn} onClick={() => { setMotorsOn(true); setEmergency(false); sendSimulationCommand('propulsion', { running: true, simulated: true }, 'Motors started in simulation mode only'); }}><Icon name="play" /> Start Motors</button>
          <button className="button button-stop" disabled={!motorsOn} onClick={() => { setMotorsOn(false); sendSimulationCommand('propulsion', { running: false, simulated: true }, 'Motors stopped in simulation'); }}><Icon name="stop" /> Stop Motors</button>
          <button className="button button-danger" onClick={() => { setMotorsOn(false); setSpeed(0); setEmergency(true); void controlApi.emergencyStop().then((command) => setNotice(`Emergency stop simulated. State: ${command.state}; hardware_confirmed: ${command.hardware_confirmed}.`)).catch((error: unknown) => setNotice(error instanceof Error ? error.message : 'Unable to queue emergency stop.')); }}><Icon name="alert" /> Emergency Stop</button>
        </div>
        <p className="simulation-notice" role="status">{notice}</p>
      </section>
      <section className="panel camera-panel">
        <div className="panel-heading"><h2><Icon name="monitor" size={16} /> FPV Live Feed</h2><span className="live-label">● LIVE</span></div>
        <div className="camera-view"><div className="camera-horizon" /><div className="camera-boat"><Icon name="ship" size={62} /></div><div className="camera-overlay">SIMULATED FEED · OCEANOS-01</div></div>
      </section>
      <section className="panel control-status">
        <div className="panel-heading"><h2>Control Status</h2></div>
        <StatusItem icon="signal" label="Data System" value="Online" />
        <StatusItem icon="control" label="Steering Servo" value="Online" />
        <StatusItem icon="autopilot" label="Mode" value={mode === 'Manual Control' ? 'Manual' : mode === 'Autonomous' ? 'Autonomous' : 'Waypoint'} />
        <StatusItem icon="signal" label="Link (PC/LoRa)" value="Connected" />
        <div className="motor-status"><span className={`status-dot ${motorsOn ? 'good' : 'warn'}`} /> Propulsion {motorsOn ? 'Running (simulated)' : emergency ? 'Emergency stopped' : 'Standby'}</div>
      </section>
    </div>
  );
}

export function DigitalTwin() {
  const { telemetry, sourceMode, backendSnapshot, backendLoading, backendError } = useTelemetry();
  const [tab, setTab] = useState<'3D View' | 'Components' | 'Sensors' | 'Systems'>('3D View');
  const usbTelemetry = sourceMode === 'usb' ? backendSnapshot?.telemetry : null;
  const gps = sourceMode === 'usb' ? backendSnapshot?.vessel_status.gps : null;
  const gpsSource = sourceMode === 'usb' ? backendSnapshot?.vessel_status.gps_source : 'simulation';
  const sensorConnected = sourceMode === 'usb'
    ? backendSnapshot?.sensor_status.connected ?? false
    : false;
  const unavailable = 'Unavailable';
  const formatNullable = (value: number | null | undefined, digits = 1, suffix = '') =>
    value == null ? unavailable : `${value.toFixed(digits)}${suffix}`;
  return (
    <div className="view-grid twin-grid">
      <section className="panel twin-canvas">
        <div className="twin-tabs">{(['3D View', 'Components', 'Sensors', 'Systems'] as const).map((item) => <button className={tab === item ? 'selected' : ''} key={item} onClick={() => setTab(item)}>{item}</button>)}</div>
        {tab === '3D View'
          ? <div className="twin-vessel-wrap"><div className="twin-grid-floor" /><svg className="twin-vessel" viewBox="0 0 600 250" role="img" aria-label="OCEANOS digital twin vessel model"><path d="m62 154 472-1-45 54-317 9-78-24z" fill="#081e2b" stroke="#19c9c4" strokeWidth="3" /><path d="m109 150 377 1-41 38-290 5-43-22z" fill="#e2f6f5" /><path d="m165 136 276 2 45 13-377-1z" fill="#16424b" /><path d="M291 134V58h10v76m-35-54h78v6h-78m13-28h49v20h-49" fill="#122d3a" stroke="#4ddbd3" strokeWidth="2" /><path d="m240 188 209 1m-282 23 84 7m112-8 124 5" stroke="#24eee0" strokeOpacity=".72" strokeWidth="3" /><text x="260" y="174" fill="#083543" fontWeight="700" fontSize="14" letterSpacing="3">OCEANOS</text></svg><span className="twin-label">{sourceMode === 'usb' ? 'BACKEND TELEMETRY DIGITAL TWIN' : 'SIMULATION DIGITAL TWIN'}</span></div>
          : <div className="twin-detail-list">{(tab === 'Components'
              ? ['Hull assembly', 'GNSS antenna', 'Sensor payload', 'Propulsion system']
              : tab === 'Sensors'
                ? ['pH probe', 'TDS sensor', 'Turbidity sensor', 'Temperature probe']
                : ['Communication link', 'Battery system', 'Autopilot', 'Navigation controller']
            ).map((item, index) => <div key={item}>
              <span className="component-glyph"><Icon name={tab === 'Sensors' ? 'sensor' : 'twin'} /></span>
              <span>{item}<small>{tab === 'Sensors'
                ? `${['pH', 'TDS', 'Turbidity', 'Temperature'][index]} · ${sourceMode === 'usb' ? (sensorConnected ? 'Backend connected' : 'Backend offline') : 'Simulation'}`
                : sourceMode === 'usb' ? 'No hardware confirmation' : 'Simulation mode'}</small></span>
              <strong className={sensorConnected || sourceMode === 'simulated' ? 'text-good' : 'text-warn'}><i className={`status-dot ${sensorConnected || sourceMode === 'simulated' ? 'good' : 'warn'}`} />{tab === 'Systems' && index >= 1 ? 'Unavailable' : sourceMode === 'usb' ? (sensorConnected ? 'Online' : 'Offline') : 'Simulated'}</strong>
            </div>)}</div>}
      </section>
      <section className="panel telemetry-panel">
        <div className="panel-heading"><h2>Live Telemetry</h2></div>
        {sourceMode === 'usb'
          ? <div className="twin-telemetry">
              <span><Icon name="temperature" />Temperature<strong>{formatNullable(usbTelemetry?.temperature_c, 1, ' °C')}</strong></span>
              <span><Icon name="water" />pH<strong>{formatNullable(usbTelemetry?.ph, 2)}</strong></span>
              <span><Icon name="sensor" />TDS<strong>{formatNullable(usbTelemetry?.tds_ppm, 0, ' ppm')}</strong></span>
              <span><Icon name="sensor" />Turbidity<strong>{formatNullable(usbTelemetry?.turbidity_ntu, 2, ' NTU')}</strong></span>
              <span><Icon name="compass" />Roll / Pitch<strong>{usbTelemetry?.roll_deg == null && usbTelemetry?.pitch_deg == null ? unavailable : `${formatNullable(usbTelemetry?.roll_deg, 1, '°')} / ${formatNullable(usbTelemetry?.pitch_deg, 1, '°')}`}</strong></span>
              <span><Icon name="gps" />GPS<strong>{gps ? `${gps.latitude.toFixed(5)}, ${gps.longitude.toFixed(5)} (${gpsSource})` : unavailable}</strong></span>
              <span><Icon name="control" />Pump<strong>{usbTelemetry?.pump_on == null ? unavailable : usbTelemetry.pump_on ? 'ON' : 'OFF'}</strong></span>
              <span><Icon name="signal" />RSSI / SNR<strong>{usbTelemetry?.rssi_dbm == null && usbTelemetry?.snr_db == null ? unavailable : `${formatNullable(usbTelemetry?.rssi_dbm, 0, ' dBm')} / ${formatNullable(usbTelemetry?.snr_db, 1, ' dB')}`}</strong></span>
            </div>
          : <div className="twin-telemetry">
              <span><Icon name="sensor" />Data Mode<strong>Simulated — not vessel telemetry</strong></span>
              <span><Icon name="temperature" />Temperature<strong>{format(telemetry.sensors.temperature, 1)} °C (simulated)</strong></span>
              <span><Icon name="water" />pH<strong>{format(telemetry.sensors.ph, 2)} (simulated)</strong></span>
              <span><Icon name="gps" />GPS<strong>Not used as boat GPS</strong></span>
              <span><Icon name="control" />Pump<strong>Unavailable</strong></span>
              <span><Icon name="compass" />Orientation<strong>Unavailable</strong></span>
            </div>}
        {backendLoading && sourceMode === 'usb' && <p className="simulation-notice">Loading backend telemetry…</p>}
        {backendError && sourceMode === 'usb' && <p className="simulation-notice">{backendError}</p>}
      </section>
      <section className="twin-status-grid">{[
        ['Sensors', sourceMode === 'usb' ? (sensorConnected ? 'Online' : 'Offline') : 'Simulated', 'sensor'],
        ['Communication', sourceMode === 'usb' ? (usbTelemetry?.rssi_dbm == null ? 'Unavailable' : 'Online') : 'Simulated', 'signal'],
        ['Power System', 'Unavailable', 'battery'],
        ['Propulsion', 'Not hardware-confirmed', 'speed'],
        ['Autopilot', 'Not hardware-confirmed', 'autopilot'],
      ].map(([label, status, icon]) => <div className="panel twin-status-card" key={label}><Icon name={icon as 'sensor'} size={22} /><span>{label}<strong><i className="status-dot good" />{status}</strong></span></div>)}</section>
    </div>
  );
}

export function AnalyticsReports({ missions }: { missions: Mission[] }) {
  const [metric, setMetric] = useState('pH');
  const [missionFilter, setMissionFilter] = useState('All Missions');
  const [startDate, setStartDate] = useState('2026-11-01');
  const [endDate, setEndDate] = useState('2026-12-01');
  const [notice, setNotice] = useState('');
  const [analytics, setAnalytics] = useState<AnalyticsApiResponse | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState('');
  useEffect(() => {
    let active = true;
    const selectedMission = missionFilter === 'All Missions'
      ? undefined
      : missions.find((mission) => mission.name === missionFilter)?.id;
    void analyticsApi.query(startDate, endDate, selectedMission).then((result) => {
      if (active) setAnalytics(result);
    }).catch((error: unknown) => {
      if (active) setAnalyticsError(error instanceof Error ? error.message : 'Unable to load analytics.');
    }).finally(() => {
      if (active) setAnalyticsLoading(false);
    });
    return () => { active = false; };
  }, [startDate, endDate, missionFilter, missions]);
  const filteredReadings: SensorReadings[] = analytics?.readings
    .filter((reading) => reading.temperature_c != null && reading.ph != null && reading.tds_ppm != null && reading.turbidity_ntu != null)
    .map((reading) => ({
      temperature: reading.temperature_c as number,
      ph: reading.ph as number,
      tds: reading.tds_ppm as number,
      turbidity: reading.turbidity_ntu as number,
    })) ?? [];
  const dateFilteredMissions = missions.filter((mission) => mission.date >= startDate && mission.date <= endDate);
  const selectedMissions = missionFilter === 'All Missions'
    ? dateFilteredMissions
    : dateFilteredMissions.filter((mission) => mission.name === missionFilter);
  const generateReport = () => {
    const selectedMission = missionFilter === 'All Missions'
      ? undefined
      : missions.find((mission) => mission.name === missionFilter)?.id;
    void analyticsApi.downloadReport(startDate, endDate, selectedMission)
      .then(() => setNotice('Backend database PDF report downloaded.'))
      .catch((error: unknown) => setNotice(error instanceof Error ? error.message : 'Unable to generate PDF report.'));
  };
  const axisDates = startDate && endDate
    ? [0, 0.25, 0.5, 0.75, 1].map((fraction) => {
      const start = new Date(`${startDate}T00:00:00`);
      const end = new Date(`${endDate}T00:00:00`);
      const date = new Date(start.getTime() + (end.getTime() - start.getTime()) * fraction);
      return date.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
    })
    : [];
  return (
    <div className="analytics-layout">
      <div className="analytics-toolbar panel">
        <label><span>Date Range</span><div className="date-range"><input type="date" value={startDate} max={endDate} onChange={(event) => { setStartDate(event.target.value); setMissionFilter('All Missions'); }} aria-label="Start date" /><span>—</span><input type="date" value={endDate} min={startDate} onChange={(event) => { setEndDate(event.target.value); setMissionFilter('All Missions'); }} aria-label="End date" /><Icon name="calendar" size={16} /></div></label>
        <label><span>Mission</span><select value={missionFilter} onChange={(event) => setMissionFilter(event.target.value)}><option>All Missions</option>{dateFilteredMissions.map((mission) => <option key={mission.id}>{mission.name}</option>)}</select></label>
        <button className="button button-primary report-button" onClick={generateReport}><Icon name="download" /> Generate PDF Report</button>
      </div>
      <div className="analytics-main">
        <section className="panel analytics-chart">
          <div className="panel-heading"><h2>Water Quality Trends</h2><span className="chart-period">{startDate} – {endDate}</span></div>
          <div className="metric-tabs">{['pH', 'TDS', 'Turbidity', 'Temperature', 'OWQI'].map((item) => <button key={item} className={metric === item ? 'selected' : ''} onClick={() => setMetric(item)}>{item}</button>)}</div>
          {analyticsLoading
            ? <div className="empty-state"><Icon name="analytics" size={24} /><h3>Loading database analytics…</h3></div>
            : analyticsError
              ? <div className="empty-state"><Icon name="analytics" size={24} /><h3>Analytics unavailable</h3><p>{analyticsError}</p></div>
            : filteredReadings.length
            ? <TrendChart height={230} metric={metric} readings={filteredReadings} daily />
            : <div className="empty-state"><Icon name="analytics" size={24} /><h3>No telemetry data in this range</h3><p>Choose a different date range or mission.</p></div>}
          <div className="month-axis">{axisDates.length ? axisDates.map((date, index) => <span key={`${date}-${index}`}>{date}</span>) : <span>Choose a date range</span>}</div>
        </section>
        <aside className="analytics-aside">
          <section className="panel summary-panel"><div className="panel-heading"><h2>Database Summary</h2></div><div className="summary-stats"><span><Icon name="missions" />Telemetry Readings<strong>{analytics?.summary.reading_count ?? 0}</strong></span><span><Icon name="speed" />Missions<strong>{analytics?.summary.mission_count ?? selectedMissions.length}</strong></span><span><Icon name="water" />Avg. OWQI<strong>{analytics?.summary.average_assessment_score ?? 'Unavailable'}</strong></span><span><Icon name="gps" />GPS Source<strong>{analytics?.summary.gps_source ?? 'unavailable'}</strong></span></div></section>
          <section className="panel reports-panel"><div className="panel-heading"><h2>Reports</h2></div>{selectedMissions.length ? selectedMissions.slice(0, 3).map((mission) => <div className="report-row" key={mission.id}><span className="report-file"><Icon name="download" size={15} /></span><span>{mission.name}<small>{mission.status} · Water quality</small></span><button aria-label={`Download ${mission.name} report`} onClick={generateReport}><Icon name="download" size={16} /></button></div>) : <div className="empty-state compact">No missions match this filter.</div>}</section>
        </aside>
      </div>
      {notice && <div className="inline-notice" role="status">{notice}<button onClick={() => setNotice('')} aria-label="Dismiss"><Icon name="close" size={14} /></button></div>}
    </div>
  );
}
