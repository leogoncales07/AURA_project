'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import AuraLogo from '@/componentes/AuraLogo';
import styles from './page.module.css';
import Button from '@/componentes/Button';
import { api } from '@/lib/api';
import { useI18n } from '@/i18n';
import LanguageSwitcher from '@/componentes/LanguageSwitcher';
import ThemeToggle from '@/componentes/ThemeToggle';
import { useAuth } from '@/contextos/AuthContext';

export default function SignUpPage() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const { t } = useI18n();
    const { signup } = useAuth();

    const handleSignUp = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await signup(name, email, password);

            if (res.confirmationRequired) { setMessage('Confirme o seu e-mail antes de iniciar sessão. / Confirm your email before signing in.'); setLoading(false); }
            if (res.error) {
                setError(res.error);
                setLoading(false);
                return;
            }
        } catch (err) {
            console.error("[Signup] Exception:", err);
            setError(`Connection error: ${err.message}. Check if backend is running.`);
            setLoading(false);
        }
    };

    return (
        <div className={styles.container}>
            <div className={`${styles.loginWrapper} fade-up-stagger`}>
                <div style={{ position: 'fixed', top: '32px', right: '40px', display: 'flex', gap: '20px', zIndex: 100 }}>
                    <LanguageSwitcher />
                    <ThemeToggle />
                </div>

                <div className={styles.logoArea}>
                    <AuraLogo size={64} style={{ marginBottom: '24px' }} />
                    <h2 className={styles.logoTitle}>{t('signup.title') || 'Create Account'}</h2>
                    <p>{t('signup.subtitle') || 'Begin your wellness journey.'}</p>
                </div>

                <div className={styles.loginForm}>
                    <p role="status">{message}</p>
                    <form className={styles.form} onSubmit={handleSignUp}>
                        <div className={styles.inputGroup}>
                            <input
                                type="text"
                                id="name"
                                placeholder={t('signup.namePlaceholder') || 'Full Name'}
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className={styles.inputField}
                                required
                            />
                        </div>
                        <div className={styles.inputGroup}>
                            <input
                                type="email"
                                id="email"
                                placeholder={t('signup.emailPlaceholder') || 'Email'}
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className={styles.inputField}
                                required
                            />
                        </div>
                        <div className={styles.inputGroup}>
                            <input
                                type="password"
                                id="password"
                                placeholder={t('signup.passwordPlaceholder') || 'Password (min 6 characters)'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className={styles.inputField}
                                required
                                minLength={6}
                            />
                        </div>

                        {error && <div className={styles.errorMsg}>{error}</div>}

                        <Button
                            variant="primary"
                            className={styles.submitBtn}
                            type="submit"
                            disabled={loading}
                        >
                            {loading ? (t('signup.loading') || 'Creating...') : (t('signup.submit') || 'Create Account')}
                        </Button>
                    </form>
                </div>

                <p className={styles.signupText}>
                    {(t('signup.hasAccount') || 'Already have an account?')} <Link href="/entrar" className={styles.signupLink}>{(t('signup.signIn') || 'Sign In')}</Link>
                </p>
            </div>
        </div>
    );
}
