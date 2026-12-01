import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/useAuth';
import { useTelemetry } from '../../contexts/useTelemetry';
import type { Mission } from '../../types/telemetry';
import { initialMissions } from '../../services/mock-data';
import { AnalyticsReports, BoatControl, CommandDashboard, DigitalTwin, LiveMonitoring, NavigationMissions, type DashboardPageId } from './DashboardViews';
import { Icon, type IconName } from './Icons';
import './DashboardApp.css';

const pages: { id: DashboardPageId; title: string; subtitle: string; path: string; icon: IconName }[] = [
  { id: 'dashboard', title: 'Command Dashboard', subtitle: 'Real-time operations and system overview', path: '/dashboard', icon: 'dashboard' },
  { id: 'monitoring', title: 'Live Monitoring', subtitle: 'Real-time sensor data, OWQI and ML-based water quality analysis', path: '/monitoring', icon: 'monitor' },
  { id: 'missions', title: 'Navigation & Missions', subtitle: 'GPS tracking, route planning and mission management', path: '/missions', icon: 'missions' },
  { id: 'control', title: 'Boat Control', subtitle: 'Remote operation, propulsion and autonomy control', path: '/control', icon: 'control' },
  { id: 'twin', title: 'Digital Twin', subtitle: 'Real-time virtual model with live telemetry', path: '/digital-twin', icon: 'twin' },
  { id: 'analytics', title: 'Analytics & Reports', subtitle: 'Sensor analysis, mission summary and report generation', path: '/analytics', icon: 'analytics' },
];

function pageForPath(path: string): DashboardPageId {
  return pages.find((page) => page.path === path)?.id ?? 'dashboard';
}

function BrandMark() {
  return <span className="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="M3 19c5-5 9-5 14 0s9 5 14 0M3 12c5-5 9-5 14 0s9 5 14 0" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" /></svg></span>;
}

function Sidebar({ activePage, navigate, profileName, onProfile }: {
  activePage: DashboardPageId;
  navigate: (path: string) => void;
  profileName: string;
  onProfile: () => void;
}) {
  return (
    <aside className="sidebar">
      <a className="sidebar-brand" href="/dashboard" aria-label="OCEANOS dashboard" onClick={(event) => { event.preventDefault(); navigate('/dashboard'); }}>
        <BrandMark /><span>OCEANOS</span>
      </a>
      <nav className="side-nav" aria-label="Main navigation">
        {pages.map((page) => (
          <a
            href={page.path}
            className={`nav-link ${page.id === activePage ? 'active' : ''}`}
            aria-label={page.title}
            aria-current={page.id === activePage ? 'page' : undefined}
            key={page.id}
            onClick={(event) => { event.preventDefault(); navigate(page.path); }}
          >
            <Icon name={page.icon} size={17} /><span>{page.title}</span>
          </a>
        ))}
      </nav>
      <button className="profile-button" aria-label={`Account: ${profileName}`} onClick={onProfile}>
        <span className="avatar"><Icon name="user" size={16} /></span>
        <span className="profile-copy">{profileName}<small>Operations · Admin</small></span>
        <Icon name="chevron" size={14} />
      </button>
    </aside>
  );
}

function Header({ page, onToast }: { page: typeof pages[number]; onToast: (message: string) => void }) {
  const { telemetry, sourceMode, usbStatus, receivedUsbData, usbError, baudRate, setSourceMode, setBaudRate, connectUsb, disconnectUsb } = useTelemetry();
  const activeSource = usbStatus === 'connected'
    ? receivedUsbData ? 'USB Serial' : 'USB · Waiting for data'
    : 'Simulated Data';
  const handleSourceChange = async (value: string) => {
    if (value === 'simulated') {
      setSourceMode('simulated');
      try {
        await disconnectUsb();
      } catch {
        onToast('USB disconnect failed. Check the connection status and try again.');
      }
      return;
    }
    setSourceMode('usb');
    onToast('USB Serial selected. Connect a sensor to use live readings.');
  };
  return (
    <header className="topbar">
      <div className="mobile-brand"><BrandMark /><span>OCEANOS</span></div>
      <div className="topbar-title"><h1>{page.title}</h1><p>{page.subtitle}</p></div>
      <div className="topbar-actions">
        <label className="select-shell vessel-select"><span className="status-dot good" /><select aria-label="Select vessel" onChange={(event) => onToast(`Vessel ${event.target.value} selected.`)}><option>OCEANOS-01</option><option>OCEANOS-02</option><option>OCEANOS-03</option></select><Icon name="chevron" size={13} /></label>
        <span className="connection-pill"><Icon name="signal" size={14} />Connected</span>
        <span className="battery-pill"><Icon name="battery" size={14} />{sourceMode === 'usb' ? 'Battery unavailable' : `${telemetry.vessel.battery}% simulated`}</span>
        <button className="icon-button notification-button" aria-label="Notifications" onClick={() => onToast('You’re all caught up. No new alerts.')}><Icon name="bell" size={17} /><i /></button>
      </div>
      <div className="source-toolbar">
        <span className={`source-indicator ${usbStatus === 'connected' && receivedUsbData ? 'usb' : ''}`}><i className={`status-dot ${usbStatus === 'connected' && receivedUsbData ? 'good' : 'warn'}`} />{activeSource}</span>
        <label className="source-select"><span>Data Source</span><select value={sourceMode} onChange={(event) => void handleSourceChange(event.target.value)}><option value="simulated">Simulated Data</option><option value="usb">USB Serial</option></select></label>
        {sourceMode === 'usb' && (
          <>
            <label className="baud-select"><span>Baud</span><select value={baudRate} onChange={(event) => setBaudRate(Number(event.target.value))} disabled={usbStatus === 'connected'}><option value={9600}>9600</option><option value={57600}>57600</option><option value={115200}>115200</option><option value={230400}>230400</option></select></label>
            {usbStatus === 'connected'
              ? <button className="usb-button disconnect" onClick={() => void disconnectUsb().then(() => onToast('USB sensor disconnected.')).catch(() => onToast('Could not disconnect the USB sensor.'))}>Disconnect</button>
              : <button className="usb-button" disabled={usbStatus === 'connecting'} onClick={() => void connectUsb()}>{usbStatus === 'connecting' ? 'Connecting…' : 'USB Connect'}</button>}
          </>
        )}
      </div>
      {usbError && <div className="usb-message" role="status">{usbError}</div>}
    </header>
  );
}

function PageContent({ activePage, missions, setMissions }: {
  activePage: DashboardPageId;
  missions: Mission[];
  setMissions: (missions: Mission[]) => void;
}) {
  switch (activePage) {
    case 'dashboard': return <CommandDashboard />;
    case 'monitoring': return <LiveMonitoring />;
    case 'missions': return <NavigationMissions missions={missions} setMissions={setMissions} />;
    case 'control': return <BoatControl />;
    case 'twin': return <DigitalTwin />;
    case 'analytics': return <AnalyticsReports missions={missions} />;
  }
}

export default function DashboardApp({ path, navigate }: { path: string; navigate: (path: string) => void }) {
  const { user, signOut } = useAuth();
  const [missions, setMissions] = useState(initialMissions);
  const [toast, setToast] = useState('');
  const activePage = pageForPath(path);
  const page = pages.find((item) => item.id === activePage) ?? pages[0];
  const profileName = user?.full_name ?? 'Siddharth Singhal';

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleProfile = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Sign-out request failed; local dashboard access has been cleared.', error);
    } finally {
      navigate('/login');
    }
  };

  return (
    <div className="dashboard-shell">
      <Sidebar activePage={activePage} navigate={navigate} profileName={profileName} onProfile={() => void handleProfile()} />
      <main className="dashboard-main">
        <Header page={page} onToast={setToast} />
        <section className="page-content" key={activePage}>
          <PageContent activePage={activePage} missions={missions} setMissions={setMissions} />
        </section>
      </main>
      {toast && <div className="toast" role="status"><span className="toast-check"><Icon name="check" size={15} /></span>{toast}<button aria-label="Dismiss notification" onClick={() => setToast('')}><Icon name="close" size={14} /></button></div>}
    </div>
  );
}
