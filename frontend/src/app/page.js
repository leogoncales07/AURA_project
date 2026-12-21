'use client';
import { ArrowRight, ClipboardCheck, Download, MessageCircleHeart, Wind } from 'lucide-react';

import Branch from '@/componentes/Branch';
import download from '@/lib/android-download.json';
import Link from "next/link";
import AuraLogo from "@/componentes/AuraLogo";
import styles from "./page.module.css";
import ThemeToggle from "@/componentes/ThemeToggle";
import LanguageSwitcher from "@/componentes/LanguageSwitcher";
import StoreLinks from "@/componentes/StoreLinks";
import { useI18n } from "@/i18n";

import { useEffect, useState } from "react";

export default function LandingPage() {
  const { t } = useI18n();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <main className={styles.main}>
      <header className={`${styles.topNav} ${scrolled ? styles.scrolled : ''}`}>
        <div className={styles.logoWrapper}>
          <AuraLogo size={40} />
          <span className={styles.logoText}>AURA</span>
        </div>
        <div className={styles.topNavActions}>
          <a
            href="#instalar-app"
            className={styles.downloadNavLink}
            aria-label={t('landing.downloadApp')}
            title={t('landing.downloadApp')}
          >
            <Download size={18} aria-hidden="true" />
            <span className={styles.downloadNavLabel}>{t('landing.downloadApp')}</span>
          </a>
          <LanguageSwitcher />
          <ThemeToggle />
          <Link href="/entrar" passHref className={styles.loginLink}>
            {t('landing.login')}
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={`${styles.heroContent} fade-up-stagger`}>
          <div className={styles.sprig}><Branch size={78} /></div>
          <h1 className={styles.title}>
            {t('landing.heroTitle')}
          </h1>
          <p className={styles.subtitle}>
            {t('landing.heroSubtitle')}
          </p>
          <div className={styles.ctaGroup}>
            <Link href="/entrar" className={styles.ctaButton}>
              {t('landing.cta')} <ArrowRight size={18} style={{ marginLeft: '12px' }} />
            </Link>
            <a className={styles.android} href="#instalar-app"><Download size={17} /> Android {download.version}</a>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className={styles.features} id="features">
        <div className={`${styles.featuresHeader} fade-up-stagger`}>
          <h2 className={styles.sectionTitle}>{t('landing.featuresTitle')}</h2>
          <p className={styles.sectionSubtitle}>{t('landing.featuresSubtitle')}</p>
        </div>

        <div className={styles.grid}>
          <div className={`${styles.featureItem} fade-up-stagger`} style={{ animationDelay: '100ms' }}>
            <div className={styles.iconCircle}>
              <ClipboardCheck size={24} />
            </div>
            <h3>{t('landing.feature1Title')}</h3>
            <p>{t('landing.feature1Desc')}</p>
          </div>

          <div className={`${styles.featureItem} fade-up-stagger`} style={{ animationDelay: '200ms' }}>
            <div className={styles.iconCircle}>
              <MessageCircleHeart size={24} />
            </div>
            <h3>{t('landing.feature2Title')}</h3>
            <p>{t('landing.feature2Desc')}</p>
          </div>

          <div className={`${styles.featureItem} fade-up-stagger`} style={{ animationDelay: '300ms' }}>
            <div className={styles.iconCircle}>
              <Wind size={24} />
            </div>
            <h3>{t('landing.feature3Title')}</h3>
            <p>{t('landing.feature3Desc')}</p>
          </div>
        </div>
      </section>

      <StoreLinks />

      <footer style={{ 
        padding: '80px 40px', 
        textAlign: 'center', 
        color: 'var(--aura-muted)', 
        fontSize: 'var(--text-xs)', 
        letterSpacing: '0.02em',
        borderTop: '1px solid var(--aura-border)',
        width: '100%',
        maxWidth: '1200px'
      }}>
        <div className="label-text" style={{ marginBottom: '16px' }}>{t('landing.footer')}</div>
        © {new Date().getFullYear()} AURA Wellness.
      </footer>
    </main>
  );
}
