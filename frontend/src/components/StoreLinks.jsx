'use client';

import { useState } from 'react';
import { Check, Copy, Download, ExternalLink, Smartphone } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useI18n } from '@/i18n';
import androidDownload from '@/lib/android-download.json';
import styles from '@/app/page.module.css';

function verifiedStoreUrl(value, hostname) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === hostname ? url.toString() : null;
  } catch {
    return null;
  }
}

export default function StoreLinks({ inApp = false }) {
  const { t } = useI18n();
  const [copyStatus, setCopyStatus] = useState('');
  async function copyDownloadLink() {
    try {
      await navigator.clipboard.writeText(androidDownload.url);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    }
  }
  const stores = [
    {
      name: 'Google Play',
      href: verifiedStoreUrl(process.env.NEXT_PUBLIC_GOOGLE_PLAY_URL, 'play.google.com'),
    },
    {
      name: 'App Store',
      href: verifiedStoreUrl(process.env.NEXT_PUBLIC_APP_STORE_URL, 'apps.apple.com'),
    },
  ].filter(store => store.href);

  return (
    <section id="instalar-app" className={`${styles.mobileApps} ${inApp ? styles.mobileAppsInApp : ''}`} aria-labelledby="mobile-apps-title">
      <div className={styles.storeIcon} aria-hidden="true"><Smartphone size={28} /></div>
      <h2 id="mobile-apps-title" className={styles.sectionTitle}>{t('landing.mobileTitle')}</h2>
      <p className={styles.sectionSubtitle}>
        {t('landing.apkIntro')}
      </p>
      <div className={styles.apkInstall}>
        <div className={styles.apkQrColumn}>
          <a className={styles.apkQr} href={androidDownload.url} target="_blank" rel="noreferrer" aria-label={t('landing.apkDownload')}>
            <QRCodeSVG value={androidDownload.url} size={224} marginSize={4} level="M" title={t('landing.apkQrTitle')} />
          </a>
          <p className={styles.apkScan}>{t('landing.apkScan')}</p>
        </div>
        <div className={styles.apkDetails}>
          <span className={styles.apkBadge}>Android · APK · v{androidDownload.version}</span>
          <a className={styles.apkDownload} href={androidDownload.url} target="_blank" rel="noreferrer">
            <Download size={20} aria-hidden="true" />{t('landing.apkDownload')}
          </a>
          <p className={styles.apkHint}>{t('landing.apkRequirements', { size: androidDownload.sizeMB })}</p>
          <p className={styles.apkHint}>{t('landing.apkConnection')}</p>
          <button type="button" className={styles.apkCopy} onClick={copyDownloadLink}>
            {copyStatus === 'copied' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            {t('landing.apkCopy')}
          </button>
          <span className={styles.apkCopyStatus} role="status">
            {copyStatus === 'copied' ? t('landing.apkCopied') : copyStatus === 'failed' ? t('landing.apkCopyFailed') : ''}
          </span>
        </div>
      </div>
      <div className={styles.apkDirectLink}>
        <p>{t('landing.apkLinkLabel')}</p>
        <a href={androidDownload.url} target="_blank" rel="noreferrer">{androidDownload.url}</a>
      </div>
      {stores.length > 0 && (
        <div className={styles.storeLinks}>
          {stores.map(store => (
            <a
              key={store.name}
              className={styles.storeLink}
              href={store.href}
              target="_blank"
              rel="noreferrer"
            >
              {store.name}<ExternalLink size={16} aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
