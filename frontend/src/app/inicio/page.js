'use client';

import Branch from '@/componentes/Branch';
import styles from './journal.module.css';
import { durationLabel } from '@/lib/duration.mjs';
import { dailyCopy } from '@/lib/daily.mjs';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import AppShell from '@/componentes/AppShell';
import { useI18n } from '@/i18n';
import { Activity, Calendar, MessageCircle, ClipboardList, ChevronRight, Wind, Flame, Leaf, BookOpen, TrendingUp, Sparkles, PenLine, Moon, Check } from 'lucide-react';
import { api } from '@/lib/api';

export default function DashboardPage() {
    const [user, setUser] = useState(null);
    const [stats, setStats] = useState({ streak: '·', sessions: '·', tasks: '·' });
    const [latestLog, setLatestLog] = useState({ mood_score: null, sleep_hours: null });
    const [loading, setLoading] = useState(true);
    const [isMobile, setIsMobile] = useState(false);
    const [reflectionText, setReflectionText] = useState('');
    const [savingReflection, setSavingReflection] = useState(false);
    const [reflectionSaved, setReflectionSaved] = useState(false);
    const router = useRouter();
    const { t, locale } = useI18n();
    const copy = dailyCopy(locale);
    const [feedback, setFeedback] = useState('');
    const [savingMood, setSavingMood] = useState(false);
    const [offline, setOffline] = useState(false);
    async function saveMood(score) {
        if (savingMood || !user?.id) return;
        setSavingMood(true);
        setFeedback('');
        try {
            const result = await api.logMood(user.id, score);
            if (result.error) { setFeedback(copy.error); return; }
            setLatestLog(prev => ({ ...prev, mood_score:score }));
            setWeeklyMood(values => [...values.slice(0,6),score]);
            selectDay(6);
            setFeedback(copy.saved);
            const { data } = await api.getStats(user.id);
            setOffline(!data);
            if (data) {
                setStats({ streak:data.streak, sessions:data.sessions, tasks:data.tasks });
                if (data.weeklyMood?.length === 7) setWeeklyMood(data.weeklyMood);
                setLatestLog(data.latestLog);
            }
        } catch { setFeedback(copy.error); }
        finally { setSavingMood(false); }
    }

    // Weekly mood data (powered by live API)
    const [weeklyMood, setWeeklyMood] = useState(Array(7).fill(null));

    // Recent activity (powered by live API)
    const [recentActivities, setRecentActivities] = useState([]);

    const [day, selectDay] = useState(6);

    const formatRelativeTime = (isoString) => {
        if (!isoString) return 'Today';
        try {
            const date = new Date(isoString);
            const now = new Date();
            const diffMs = now - date;
            const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
            const diffDays = Math.floor(diffHours / 24);

            if (diffHours < 1) return t('dashboard.timeAgo1') || 'Just now';
            if (diffHours < 24) return `${diffHours}h ago`;
            if (diffDays === 1) return 'Yesterday';
            return `${diffDays}d ago`;
        } catch (e) {
            return 'Recent';
        }
    };

    useEffect(() => {
        const storedUser = (localStorage.getItem('aura_user') || sessionStorage.getItem('aura_user'));
        if (!storedUser) { router.push('/entrar'); return; }
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
        
        // Handle responsive check
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);

        // Fetch live stats from backend
        const fetchDashboardData = async () => {
            try {
                const { data } = await api.getStats(parsedUser.id);
                setOffline(!data);
                if (data) {
                    setStats({
                        streak: data.streak ?? 0,
                        sessions: data.sessions ?? 0,
                        tasks: data.tasks ?? '0/3',
                    });
                    if (data.latestLog) {
                        setLatestLog(data.latestLog);
                    }
                    if (Array.isArray(data.weeklyMood) && data.weeklyMood.length === 7) {
                        setWeeklyMood(data.weeklyMood);
                    }
                    if (data.latestReflection) {
                        setReflectionText(data.latestReflection);
                    }
                    if (data.recentActivities && data.recentActivities.length > 0) {
                        const mapped = data.recentActivities.map(a => {
                            let icon = <Sparkles size={16} />;
                            if (a.type === 'assessment') icon = <ClipboardList size={16} />;
                            else if (a.type === 'sleep') icon = <Moon size={16} />;
                            else if (a.type === 'chat') icon = <BookOpen size={16} />;
                            return {
                                type: a.type,
                                icon,
                                text: a.text,
                                time: formatRelativeTime(a.time),
                                color: a.color || '#10b981'
                            };
                        });
                        setRecentActivities(mapped);
                    } else {
                        setRecentActivities([]);
                    }
                }
            } catch (err) {
                setOffline(true);
                console.warn('Could not load dashboard stats:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
        window.addEventListener('aura:data', fetchDashboardData);

        return () => {
          window.removeEventListener('resize', checkMobile);
          window.removeEventListener('aura:data', fetchDashboardData);
        };
    }, [router]);

    const handleSaveReflection = async () => {
        if (!reflectionText.trim() || !user?.id) return;
        setSavingReflection(true);
        try {
            const result = await api.saveReflection(user.id, reflectionText);
            if (result.error) { setFeedback(copy.error); return; }
            setReflectionSaved(true);
            const { data } = await api.getStats(user.id);
            if (data) {
                setStats(prev => ({ ...prev, tasks: data.tasks, streak: data.streak }));
            }
        } catch (e) {
            console.warn('Failed to save reflection:', e);
        } finally {
            setSavingReflection(false);
        }
    };

    if (loading) {
        return (
            <div style={{ display: 'flex', height: '100vh', width: '100vw', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-background)' }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'linear-gradient(135deg, #10b981, #06b6d4)', margin: '0 auto 16px', animation: 'pulse 2s infinite' }} />
                    <p style={{ color: 'var(--fg-muted)', fontSize: '13px', letterSpacing: '0.02em' }}>
                        {t('dashboard.syncing')}
                    </p>
                </div>
            </div>
        );
    }

    const userName = user?.display_name || user?.name || user?.user_metadata?.name || t('dashboard.friend');
    const nameToShow = userName.split(' ')[0];
    const greeting = t('dashboard.greeting', { name: nameToShow });
    const today = new Date();
    const dates = weeklyMood.map((_, i) => {
        const date = new Date(today);
        date.setUTCDate(today.getUTCDate() + i - 6);
        return date;
    });
    const dateLabel = i => dates[i].toLocaleDateString(locale, { timeZone:'UTC', weekday:'short', day:'numeric', month:'short' });
    const valueLabel = i => weeklyMood[i] == null ? copy.empty : weeklyMood[i] + '/10';

    return (
        <AppShell title="">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>

                {/* Greeting Section */}
                <div style={{ padding: '0 0 8px 0' }}>
                    <h1 style={{
                        fontFamily: 'var(--font-fraunces), serif',
                        fontSize: isMobile ? '32px' : '40px',
                        fontWeight: 400,
                        color: 'var(--fg-foreground)',
                        margin: 0,
                        letterSpacing: '-0.02em',
                    }}>
                        {greeting}
                    </h1>
                    <p style={{
                      margin: '10px 0 0 0',
                      fontSize: '15px',
                      color: 'var(--fg-muted)',
                      letterSpacing: '0.01em',
                      opacity: 0.7
                    }}>
                      {t('app.daily_quote') || 'your sanctuary is ready.'}
                    </p>
                </div>

                <section className={styles.check}>
                    <header><h2>{copy.check}</h2><Branch size={72} /></header>
                    <div className={styles.scale}>
                        {Array.from({ length:10 }, (_,i) => i+1).map(n =>
                            <button key={n} aria-label={copy.mood + ' ' + n + '/10'}
                                aria-pressed={weeklyMood[6] === n} disabled={savingMood}
                                onClick={() => saveMood(n)}>{n}</button>)}
                    </div>
                    <div role="status">{feedback}</div>
                    {offline && <p role="alert">{copy.offline}</p>}
                    <footer>
                        <a href="/sono"><Moon size={16}/>{latestLog.sleep_hours == null ? copy.log : copy.sleep + ' · ' + durationLabel(latestLog.sleep_hours)}</a>
                        <a href={weeklyMood[6] != null && weeklyMood[6] <= 4 ? '/meditacoes' : '/progresso'}>
                            {weeklyMood[6] != null && weeklyMood[6] <= 4 ? copy.pause : copy.progress} <ChevronRight size={16}/>
                        </a>
                    </footer>
                </section>

                {/* Stats Row · scaled up */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: '16px' }}>
                    {[
                        { icon: <Calendar size={20} />, value: stats.streak, label: t('dashboard.streak') },
                        { icon: <MessageCircle size={20} />, value: stats.sessions, label: t('dashboard.sessions') },
                        { icon: <ClipboardList size={20} />, value: stats.tasks, label: t('dashboard.tasks') },
                    ].map((stat, i) => (
                        <div key={i} style={{
                            background: 'var(--bg-card)',
                            backdropFilter: 'blur(10px)',
                            border: '1px solid var(--border-primary)',
                            borderRadius: '20px',
                            padding: '18px 10px',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            textAlign: 'center',
                            transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                            cursor: 'default',
                            boxShadow: 'var(--shadow-sm)'
                        }}
                        onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-4px)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; e.currentTarget.style.borderColor = 'var(--brand-primary)'; }}
                        onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; e.currentTarget.style.borderColor = 'var(--border-primary)'; }}
                        >
                            <span style={{ color: 'var(--fg-muted)', marginBottom: '16px' }}>{stat.icon}</span>
                            <span style={{
                                fontFamily: 'var(--font-dm-sans), sans-serif',
                                fontSize: '24px',
                                fontWeight: 600,
                                color: 'var(--fg-foreground)',
                                marginBottom: '6px',
                            }}>{stat.value}</span>
                            <span style={{
                                fontSize: '11px',
                                fontWeight: 600,
                                textTransform: 'uppercase',
                                letterSpacing: '0.1em',
                                color: 'var(--fg-muted)',
                            }}>{stat.label}</span>
                        </div>
                    ))}
                </div>

                {/* Weekly Mood Sparkline + Recent Activity · two columns on desktop */}
                <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '16px' }}>

                    <section className={styles.week}>
                        <h2>{copy.mood} · {copy.week}</h2>
                        <div className={styles.days}>
                            {weeklyMood.map((v,i) =>
                                <button key={i} aria-label={dateLabel(i) + ' · ' + valueLabel(i)}
                                    aria-pressed={day === i} onClick={() => selectDay(i)}>
                                    <span>{v ?? '·'}</span>
                                    <span className={styles.track}><span style={{ height:(v ?? 0)*10 + '%' }}/></span>
                                    {dates[i].toLocaleDateString(locale,{ timeZone:'UTC', weekday:'short' }).replace('.','')}
                                </button>)}
                        </div>
                        <p role="status">{dateLabel(day)} · {valueLabel(day)}</p>
                    </section>

                    {/* Recent Activity Feed */}
                    <div style={{
                        background: 'var(--bg-card)',
                        backdropFilter: 'blur(10px)',
                        border: '1px solid var(--border-primary)',
                        borderRadius: '22px',
                        padding: '32px',
                        boxShadow: 'var(--shadow-sm)',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
                            <Sparkles size={16} style={{ color: 'var(--brand-secondary)' }} />
                            <span style={{
                                fontSize: '11px',
                                fontWeight: 600,
                                textTransform: 'uppercase',
                                letterSpacing: '0.12em',
                                color: 'var(--fg-muted)',
                            }}>
                                {t('dashboard.recentActivity')}
                            </span>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0' }}>
                            {recentActivities.map((activity, i) => (
                                <div key={i} style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '14px',
                                    padding: '14px 0',
                                    borderBottom: i < recentActivities.length - 1 ? '1px solid var(--border-primary)' : 'none',
                                }}>
                                    <div style={{
                                        width: '34px',
                                        height: '34px',
                                        borderRadius: '10px',
                                        background: `${activity.color}18`,
                                        border: `1px solid ${activity.color}25`,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: activity.color,
                                        flexShrink: 0,
                                    }}>
                                        {activity.icon}
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--fg-foreground)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            {activity.text}
                                        </div>
                                    </div>
                                    <span style={{ fontSize: '12px', color: 'var(--fg-muted)', opacity: 0.5, flexShrink: 0 }}>
                                        {activity.time}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Action Cards */}
                <div>
                    <h3 style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.12em',
                        color: 'var(--fg-muted)',
                        marginBottom: '16px',
                        marginLeft: '4px'
                    }}>
                        {t('dashboard.nextStep')}
                    </h3>
                    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '12px' }}>
                        {[
                            { icon: <ClipboardList size={20} />, title: t('dashboard.weeklyAssessment'), desc: t('dashboard.weeklyAssessmentDesc'), href: '/avaliacoes' },
                            { icon: <Wind size={20} />, title: t('dashboard.breathingPause'), desc: t('dashboard.breathingPauseDesc'), href: '/meditacoes' },
                        ].map((action, i) => (
                            <div key={i} onClick={() => router.push(action.href)} style={{
                                background: 'var(--bg-card)',
                                backdropFilter: 'blur(10px)',
                                border: '1px solid var(--border-primary)',
                                borderRadius: '18px',
                                padding: '28px 28px',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '20px',
                                cursor: 'pointer',
                                transition: 'all 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                                boxShadow: 'var(--shadow-sm)'
                            }}
                            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--brand-primary)'; e.currentTarget.style.transform = 'scale(1.01)'; e.currentTarget.style.boxShadow = 'var(--shadow-md)'; }}
                            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-primary)'; e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}
                            >
                                <div style={{
                                    width: '48px',
                                    height: '48px',
                                    borderRadius: '14px',
                                    background: 'var(--bg-pill)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: 'var(--brand-primary)',
                                    flexShrink: 0,
                                    border: '1px solid var(--border-pill)'
                                }}>
                                    {action.icon}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: '16px', fontWeight: 600, color: 'var(--fg-foreground)', marginBottom: '4px' }}>
                                        {action.title}
                                    </div>
                                    <div style={{ fontSize: '13px', color: 'var(--fg-muted)', lineHeight: 1.5 }}>
                                        {action.desc}
                                    </div>
                                </div>
                                <ChevronRight size={18} style={{ color: 'var(--fg-muted)', flexShrink: 0 }} />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Daily Reflection Prompt */}
                <div style={{
                    background: 'var(--bg-card)',
                    backdropFilter: 'blur(10px)',
                    border: '1px solid var(--border-primary)',
                    borderRadius: '22px',
                    padding: '36px',
                    boxShadow: 'var(--shadow-sm)',
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <PenLine size={16} style={{ color: 'var(--brand-primary)' }} />
                            <span style={{
                                fontSize: '11px',
                                fontWeight: 600,
                                textTransform: 'uppercase',
                                letterSpacing: '0.12em',
                                color: 'var(--fg-muted)',
                            }}>
                                {t('dashboard.dailyReflectionTitle')}
                            </span>
                        </div>
                        {reflectionSaved && (
                            <span style={{ fontSize: '12px', color: 'var(--brand-primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <Check size={14} /> Saved
                            </span>
                        )}
                    </div>
                    <p style={{
                        fontFamily: 'var(--font-fraunces), serif',
                        fontSize: '20px',
                        fontWeight: 400,
                        color: 'var(--fg-foreground)',
                        margin: '0 0 20px 0',
                        lineHeight: 1.5,
                        opacity: 0.85,
                    }}>
                        &quot;{t('dashboard.dailyReflectionPrompt')}&quot;
                    </p>
                    <textarea
                        value={reflectionText}
                        onChange={(e) => {
                            setReflectionText(e.target.value);
                            if (reflectionSaved) setReflectionSaved(false);
                        }}
                        placeholder={t('dashboard.reflectionPlaceholder')}
                        rows={3}
                        style={{
                            width: '100%',
                            background: 'var(--bg-pill)',
                            border: '1px solid var(--border-pill)',
                            borderRadius: '14px',
                            padding: '16px 20px',
                            fontSize: '14px',
                            fontFamily: 'var(--aura-font-sans)',
                            color: 'var(--fg-foreground)',
                            resize: 'none',
                            outline: 'none',
                            transition: 'border-color 0.3s ease, box-shadow 0.3s ease',
                            lineHeight: 1.6,
                        }}
                        onFocus={(e) => { e.target.style.borderColor = 'var(--brand-primary)'; e.target.style.boxShadow = '0 0 0 3px rgba(16,185,129,0.1)'; }}
                        onBlur={(e) => { e.target.style.borderColor = 'var(--border-pill)'; e.target.style.boxShadow = 'none'; }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '14px' }}>
                        <button
                            onClick={handleSaveReflection}
                            disabled={savingReflection || !reflectionText.trim()}
                            style={{
                                padding: '10px 22px',
                                background: 'var(--brand-primary)',
                                color: '#fff',
                                border: 'none',
                                borderRadius: '100px',
                                fontSize: '13px',
                                fontWeight: 600,
                                cursor: savingReflection || !reflectionText.trim() ? 'not-allowed' : 'pointer',
                                opacity: savingReflection || !reflectionText.trim() ? 0.6 : 1,
                                transition: 'all 0.2s ease',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px'
                            }}
                        >
                            {savingReflection ? 'Saving...' : 'Save Reflection'}
                        </button>
                    </div>
                </div>

            </div>
        </AppShell>
    );
}
