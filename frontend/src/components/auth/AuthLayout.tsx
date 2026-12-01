import type { ReactNode } from 'react';
import styles from './AuthLayout.module.css';

interface AuthLayoutProps {
  hero: ReactNode;
  panel: ReactNode;
}

function AuthLayout({ hero, panel }: AuthLayoutProps) {
  return (
    <main className={styles.layout}>
      <section className={styles.heroPane} aria-label="OCEANOS overview">
        {hero}
      </section>
      <section className={styles.formPane} aria-label="Authentication">
        {panel}
      </section>
    </main>
  );
}

export default AuthLayout;
