import AuthLayout from '../components/auth/AuthLayout';
import AuthPanel from '../components/auth/AuthPanel';
import HeroPanel from '../components/auth/HeroPanel';
import type { AuthView } from '../types/auth';

function AuthPage({ initialView = 'login', navigate, onLoginSuccess }: {
  initialView?: AuthView;
  navigate: (nextPath: string, replace?: boolean) => void;
  onLoginSuccess: () => void;
}) {
  return <AuthLayout hero={<HeroPanel />} panel={<AuthPanel initialView={initialView} navigate={navigate} onLoginSuccess={onLoginSuccess} />} />;
}

export default AuthPage;
