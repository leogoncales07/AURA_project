'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import LanguageSwitcher from '@/componentes/LanguageSwitcher';
import { useI18n } from '@/i18n';
import { useTheme } from '@/contextos/ThemeContext';
import { useAuth } from '@/contextos/AuthContext';
import { Bell, Download, User, Sun, Moon } from 'lucide-react';
import styles from './Header.module.css';

export default function Header({ title, scrolled }) {
    const router = useRouter();
    const { t } = useI18n();
    const { theme, toggleTheme } = useTheme();
    const { user, initials } = useAuth();

    return (
        <header className={styles.header} style={{
            height: '64px',
            display: 'flex',
            alignItems: 'center',
            position: 'sticky',
            top: 0,
            zIndex: 40,
            background: scrolled ? 'var(--bg-scrolled)' : 'transparent',
            backdropFilter: scrolled ? 'blur(20px) saturate(180%)' : 'none',
            WebkitBackdropFilter: scrolled ? 'blur(20px) saturate(180%)' : 'none',
            borderBottom: scrolled ? '1px solid var(--border-primary)' : '1px solid transparent',
            transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
            maxWidth: '1240px',
            width: '100%',
            margin: '0 auto',
        }}>
            <div style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
            }}>
                <h1 style={{
                    fontFamily: 'var(--aura-font-serif)',
                    fontSize: '18px',
                    fontWeight: 500,
                    color: 'var(--fg-foreground)',
                    letterSpacing: '-0.01em',
                    lineHeight: 1,
                    margin: 0,
                }}>
                    {title}
                </h1>

                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                }}>
                    {/* Theme Toggle */}
                    <button
                        onClick={toggleTheme}
                        style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--fg-muted)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '8px',
                            borderRadius: '50%',
                            transition: 'all 0.2s var(--ease-out-expo)',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.color = 'var(--fg-foreground)'; e.currentTarget.style.background = 'var(--bg-pill)'; }}
                        onMouseLeave={e => { e.currentTarget.style.color = 'var(--fg-muted)'; e.currentTarget.style.background = 'transparent'; }}
                        aria-label="Toggle Theme"
                    >
                        {theme === 'dark' ? <Sun size={18} strokeWidth={1.5} /> : <Moon size={18} strokeWidth={1.5} />}
                    </button>

                    <button
                        style={{
                            background: 'transparent',
                            border: 'none',
                            color: 'var(--fg-muted)',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '8px',
                            borderRadius: '8px',
                            transition: 'all 0.2s ease',
                            position: 'relative',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.color = 'var(--fg-foreground)'; e.currentTarget.style.background = 'var(--bg-pill)'; }}
                        onMouseLeave={e => { e.currentTarget.style.color = 'var(--fg-muted)'; e.currentTarget.style.background = 'transparent'; }}
                        aria-label="Notifications"
                    >
                        <Bell size={18} strokeWidth={1.5} />
                        <div style={{
                            position: 'absolute',
                            top: '8px',
                            right: '8px',
                            width: '4px',
                            height: '4px',
                            background: 'var(--brand-primary)',
                            borderRadius: '50%',
                            boxShadow: '0 0 6px var(--brand-primary)',
                        }} />
                    </button>

                    <Link
                        href="/descarregar"
                        className={styles.download}
                        aria-label={t('landing.downloadApp')}
                        title={t('landing.downloadApp')}
                    >
                        <Download size={18} strokeWidth={1.5} aria-hidden="true" />
                        <span className={styles.downloadLabel}>{t('landing.downloadApp')}</span>
                    </Link>

                    <div style={{ margin: '0 4px' }}>
                        <LanguageSwitcher />
                    </div>

                    <button
                        onClick={() => router.push('/definicoes')}
                        style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            background: user ? 'var(--brand-gradient)' : 'var(--bg-pill)',
                            border: '1px solid var(--border-pill)',
                            color: user ? '#fff' : 'var(--fg-muted)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            cursor: 'pointer',
                            transition: 'all 0.2s ease',
                            marginLeft: '6px',
                            padding: 0,
                            fontSize: '11px',
                            fontWeight: 700,
                            boxShadow: user ? '0 2px 8px rgba(16, 185, 129, 0.2)' : 'none'
                        }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--brand-primary)'; e.currentTarget.style.transform = 'scale(1.05)'; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-pill)'; e.currentTarget.style.transform = 'scale(1)'; }}
                        aria-label="Profile"
                        title={user?.name || user?.email || 'Profile'}
                    >
                        {user ? initials : <User size={15} strokeWidth={2} />}
                    </button>
                </div>
            </div>
        </header>
    );
}
