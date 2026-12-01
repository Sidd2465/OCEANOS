import styles from './HeroPanel.module.css';

function HeroPanel() {
  return (
    <div className={styles.hero}>
      <div className={styles.background} aria-hidden="true" />
      <svg
        className={styles.scene}
        viewBox="0 0 1200 900"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="skyGlow" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffd18a" stopOpacity="0.55" />
            <stop offset="45%" stopColor="#ff9a5c" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#ff8a5b" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="oceanDeep" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1a6c84" stopOpacity="0.55" />
            <stop offset="55%" stopColor="#0b3f56" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#041723" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="wake" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#dffcff" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#dffcff" stopOpacity="0" />
          </linearGradient>
        </defs>

        <ellipse cx="760" cy="360" rx="420" ry="180" fill="url(#skyGlow)" />
        <rect x="0" y="430" width="1200" height="470" fill="url(#oceanDeep)" />

        <path
          d="M0 470 C 120 450, 220 500, 360 480 C 520 455, 640 505, 800 485 C 940 468, 1080 500, 1200 482 L 1200 520 C 1060 540, 940 515, 800 530 C 640 548, 520 520, 360 538 C 220 555, 120 525, 0 545 Z"
          fill="#2b879f"
          opacity="0.22"
        />
        <path
          d="M0 560 C 160 540, 280 585, 430 565 C 600 540, 740 595, 900 575 C 1040 558, 1120 585, 1200 572 L 1200 900 L 0 900 Z"
          fill="#083449"
          opacity="0.75"
        />

        <g transform="translate(430 360)">
          <path d="M40 210 L320 210 L360 170 L120 150 Z" fill="#102733" opacity="0.95" />
          <path d="M120 150 L360 170 L330 132 L150 120 Z" fill="#1a3a49" />
          <path d="M150 120 L330 132 L305 110 L175 102 Z" fill="#eaf6fb" opacity="0.92" />
          <rect x="210" y="58" width="16" height="52" rx="3" fill="#213f4e" />
          <rect x="205" y="40" width="26" height="20" rx="4" fill="#dff4fb" />
          <rect x="236" y="52" width="22" height="10" rx="2" fill="#dff4fb" opacity="0.9" />
          <path d="M182 102 L182 82 L198 82 L198 102 Z" fill="#dff4fb" opacity="0.9" />
          <path d="M260 110 L260 92 L290 92 L290 110 Z" fill="#dff4fb" opacity="0.85" />
          <rect x="232" y="150" width="58" height="10" rx="5" fill="#5ad9bf" opacity="0.9" />
          <text x="246" y="158" fontSize="7" fill="#06232d" fontWeight="700" letterSpacing="1.5">
            OCEANOS
          </text>
        </g>

        <g opacity="0.55">
          <path d="M120 640 C 240 620, 360 660, 480 640" stroke="url(#wake)" strokeWidth="4" fill="none" />
          <path d="M170 690 C 300 670, 430 710, 560 690" stroke="url(#wake)" strokeWidth="3" fill="none" />
          <path d="M80 735 C 230 715, 360 755, 520 735" stroke="url(#wake)" strokeWidth="3" fill="none" />
          <path d="M520 675 C 620 665, 690 685, 760 680" stroke="#e9fbff" strokeWidth="2.5" fill="none" opacity="0.35" />
        </g>
      </svg>
      <div className={styles.overlay} aria-hidden="true" />

      <header className={styles.topBar}>
        <div className={styles.brand}>
          <span className={styles.brandMark} aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path
                d="M4 20.5C8.5 17 12.5 17 16 20.5C19.5 24 23.5 24 28 20.5"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <path
                d="M4 13.5C8.5 10 12.5 10 16 13.5C19.5 17 23.5 17 28 13.5"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                opacity="0.75"
              />
            </svg>
          </span>
          <span>OCEANOS</span>
        </div>
        <div className={styles.status}>
          <span className={styles.statusDot} aria-hidden="true" />
          <span>ASV Platform</span>
          <span className={styles.divider} aria-hidden="true">
            |
          </span>
          <span className={styles.statusText}>Real-time Monitoring</span>
        </div>
      </header>

      <div className={styles.content}>
        <p className={styles.kicker}>Autonomous marine intelligence</p>
        <h1 className={styles.headline}>
          Intelligent Water.
          <br />
          <span className={styles.headlineAccent}>Smarter Oceans</span>
        </h1>
        <p className={styles.copy}>
          Autonomous water-quality monitoring and intelligent marine insights.
        </p>

        <div className={styles.features} aria-label="Platform capabilities">
          <div className={styles.feature}>
            <span className={styles.featureIcon} aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M12 3C12 3 6 10 6 14.5a6 6 0 0012 0C18 10 12 3 12 3z" />
              </svg>
            </span>
            <span>Water Quality Monitoring</span>
          </div>
          <div className={styles.feature}>
            <span className={styles.featureIcon} aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M4 14l8-10 1.5 6.5L20 10l-8 10-1.5-6.5L4 14z" />
              </svg>
            </span>
            <span>Autonomous Navigation</span>
          </div>
          <div className={styles.feature}>
            <span className={styles.featureIcon} aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M5 19V9" />
                <path d="M12 19V5" />
                <path d="M19 19v-7" />
              </svg>
            </span>
            <span>Real-time Analytics</span>
          </div>
        </div>

        <div className={styles.dots} aria-hidden="true">
          <span className={`${styles.dot} ${styles.dotActive}`} />
          <span className={styles.dot} />
          <span className={styles.dot} />
        </div>
      </div>
    </div>
  );
}

export default HeroPanel;
