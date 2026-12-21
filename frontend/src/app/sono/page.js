'use client';
import { durationLabel } from '@/lib/duration.mjs';
import { Wind } from 'lucide-react';
import { dailyCopy } from '@/lib/daily.mjs';

import React, { useState, useEffect } from 'react';
import AppShell from '@/componentes/AppShell';
import styles from './page.module.css';
import { api } from '@/lib/api';
import { useAuth } from '@/contextos/AuthContext';
import { useI18n } from '@/i18n';
import { calculateSleepHours, sleepSummary } from '@/lib/wellness-metrics.mjs';

export default function SleepPage() {
  const { user } = useAuth();
  const { locale } = useI18n();
  const copy = dailyCopy(locale);
  const [quality, setQuality] = useState('');
  const [selected, setSelected] = useState(null);
  const [sleepLogs, setSleepLogs] = useState([]);
  const [timeframe, setTimeframe] = useState('Day');
  const [referenceDate, setReferenceDate] = useState(null);

  useEffect(() => {
    // Server and first client render share an empty chart. Local dates are only
    // calculated after mounting, when the browser's time zone is available.
    setReferenceDate(new Date());
  }, []);

  const [logModalVisible, setLogModalVisible] = useState(false);
  const [bedTimeInput, setBedTimeInput] = useState('23:30');
  const [wakeTimeInput, setWakeTimeInput] = useState('07:00');

  // Dynamic weekly chart data
  const [sleepError, setSleepError] = useState('');
  const [savingLog, setSavingLog] = useState(false);
  useEffect(() => {
    let active = true;
    setSleepLogs([]); setSleepError('');
    if (!user?.id) return;
    api.getSleepLogs(user.id, 365).then(result => {
      if (!active) return;
      if (result.error) setSleepError(result.error);
      else setSleepLogs(result.data.logs.map(row => ({ ...row, hours:Number(row.hours), quality:row.quality == null ? null : Number(row.quality) })));
    });
    return () => { active = false; };
  }, [user?.id]);

  const handleSaveLog = async () => {
    if (!user?.id || savingLog) return;
    const hours = calculateSleepHours(bedTimeInput, wakeTimeInput);
    if (!hours || hours <= 0 || hours > 24) { setSleepError(copy.invalid); return; }
    setSavingLog(true); setSleepError('');
    const result = await api.logSleep(user.id, bedTimeInput, wakeTimeInput, hours, quality === '' ? undefined : Number(quality));
    setSavingLog(false);
    if (result.error) { setSleepError(result.error); return; }
    const log = result.data.log;
    setSleepLogs(previous => [log, ...previous.filter(entry => entry.id !== log.id)]);
    setQuality('');
    setSelected(null);
    setReferenceDate(new Date());
    setLogModalVisible(false);
  };

  const dateLocale = locale === 'pt' ? 'pt-PT' : locale === 'en' ? 'en-GB' : locale;
  const { displayData, weeklyData, sleepScore } = referenceDate
    ? sleepSummary(sleepLogs, timeframe, referenceDate, dateLocale)
    : { displayData: null, weeklyData: [], sleepScore: null };
  const displayTime = displayData ? durationLabel(displayData.hours) : '·';
  const subText = displayData ? (displayData.isAvg ? copy.avg : copy.sleep) : copy.empty;
  const detail = weeklyData.find(row => row.date === selected);
  const max = Math.max(10, ...weeklyData.map(row => row.duration || 0));

  return (
    <AppShell title={copy.sleep}>
      {sleepError && !logModalVisible && <p role="alert">{sleepError}</p>}
      <div className={`${styles.container} fade-up-stagger`}>
        
        <div className={styles.timeframeTabs} style={{ alignSelf: 'center', margin: '0 auto', width: 'fit-content' }}>
          {['Day', 'Week', 'Month', 'Year'].map((tab,index) => (
            <button 
              key={tab}
              className={`${styles.timeframeTab} ${timeframe === tab ? styles.timeframeTabActive : ''}`}
              onClick={() => setTimeframe(tab)}
            >
              {copy.periods.split(',')[index]}
            </button>
          ))}
        </div>
        
        {/* Hero Section: 24h Clock Arc */}
        <section className={styles.hero}>
          <div className={styles.clockContainer}>
            <svg viewBox="0 0 100 100" className={styles.clockFace}>
              {/* Background Circle */}
              <circle 
                cx="50" cy="50" r="45" 
                fill="none" 
                stroke="var(--aura-border)" 
                strokeWidth="1.5" 
              />
              
              {displayData && <circle cx="50" cy="50" r="45" fill="none" stroke="#699cef" strokeWidth="4"
                pathLength="24" strokeDasharray={displayData.hours + ' 24'} strokeLinecap="round" transform="rotate(-90 50 50)" />}
            </svg>
            
            <div className={styles.clockTime}>
              <h2>{displayTime}</h2>
              <p>{subText}</p>
              {displayData?.bedTime && (
                <p style={{ color: '#5B8AF0', fontWeight: 'bold' }}>{displayData.bedTime} · {displayData.wakeTime}</p>
              )}
              
              <button className={styles.logButton} onClick={() => setLogModalVisible(true)} style={{ margin: '16px auto 0' }}>
                <Wind size={16} /> {copy.log}
              </button>
            </div>
          </div>

          <div className={styles.scoreSection}>
            <div className={styles.scoreArcContainer}>
              <svg viewBox="0 0 100 100">
                <circle 
                  cx="50" cy="50" r="40" 
                  fill="none" 
                  stroke="var(--aura-border)" 
                  strokeWidth="6" 
                />
                <circle 
                  cx="50" cy="50" r="40" 
                  fill="none" 
                  stroke="url(#aura-grad)" 
                  strokeWidth="6" 
                  strokeLinecap="round"
                  strokeDasharray={`${sleepScore * 2.51} 251.2`}
                  transform="rotate(-90 50 50)"
                />
                <defs>
                  <linearGradient id="aura-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#7B6EF6" />
                    <stop offset="100%" stopColor="#5B8AF0" />
                  </linearGradient>
                </defs>
              </svg>
              <div className={styles.scoreValue}>{sleepScore ?? '—'}</div>
            </div>
            <div className={styles.scoreInfo}>
              <h3>{copy.quality}</h3>
              <p>/ 100</p>
            </div>
          </div>
        </section>

        <a href="/meditacoes" style={{ color:'var(--fg-foreground)' }}>{copy.pause} →</a>
        <section>
          <h3 className={styles.sectionTitle}>{copy.week}</h3>
          {detail && <p role="status">{detail.date} · {detail.duration ? durationLabel(detail.duration) : copy.empty} · {copy.quality} {detail.quality ?? '—'}</p>}
          <div className={styles.chartContainer}>
            <div className={styles.chartGrid}>
              {weeklyData.map((data, i) => (
                <button key={i} className={styles.chartColumn} onClick={() => setSelected(data.date)}
                  aria-label={data.date + ' · ' + (data.duration ?? '—')} aria-pressed={selected === data.date}
                  style={{ border:0, background:'transparent', cursor:'pointer' }}>
                  <div className={styles.chartTooltip}>
                    {data.duration == null ? '·' : durationLabel(data.duration)}
                  </div>
                  <div 
                    className={styles.chartBar} 
                    style={{ height: `${Math.min((data.duration ?? 0) / max, 1) * 100}%` }}
                  />
                  <div 
                    className={styles.chartDot} 
                    style={{ display: data.quality == null ? 'none' : undefined, bottom: `${data.quality}%` }}
                  />
                </button>
              ))}
            </div>
            <div className={styles.chartLabels}>
              {weeklyData.map((data, i) => (
                <span key={i}>{data.day}</span>
              ))}
            </div>
          </div>
        </section>

      </div>

      {logModalVisible && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContent} role="dialog" aria-modal="true" aria-labelledby="sleep-log-title">
            <h3 id="sleep-log-title">{copy.log}</h3>
            <p>HH:MM</p>
            {sleepError && <p role="alert">{sleepError}</p>}
            
            <div className={styles.inputGroup}>
              <label htmlFor="sleep-bed-time">{copy.bed}</label>
              <input 
                id="sleep-bed-time" type="time" required disabled={savingLog}
                value={bedTimeInput} 
                onChange={(e) => setBedTimeInput(e.target.value)} 
                placeholder="23:30" 
              />
            </div>
            
            <div className={styles.inputGroup}>
              <label htmlFor="sleep-wake-time">{copy.wake}</label>
              <input 
                id="sleep-wake-time" type="time" required disabled={savingLog}
                value={wakeTimeInput} 
                onChange={(e) => setWakeTimeInput(e.target.value)} 
                placeholder="07:15" 
              />
            </div>

            <label className={styles.inputGroup}>{copy.quality}
              <select value={quality} disabled={savingLog} onChange={event => setQuality(event.target.value)}>
                <option value="">{copy.optional}</option>
                {[10,20,30,40,50,60,70,80,90,100].map(score => <option key={score} value={score}>{score / 10}/10</option>)}
              </select>
            </label>
            {calculateSleepHours(bedTimeInput, wakeTimeInput) !== null && (
              <div className={styles.previewText}>
                {calculateSleepHours(bedTimeInput, wakeTimeInput)} h
              </div>
            )}
            
            <div className={styles.modalActions}>
              <button className={styles.cancelBtn} onClick={() => setLogModalVisible(false)} disabled={savingLog}>{copy.cancel}</button>
              <button className={styles.saveBtn} onClick={handleSaveLog} disabled={savingLog}>{savingLog ? '…' : copy.save}</button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
