'use client';

import AppShell from '@/components/AppShell';
import StoreLinks from '@/components/StoreLinks';
import { useI18n } from '@/i18n';

export default function DownloadPage() {
  const { t } = useI18n();

  return (
    <AppShell title={t('landing.downloadApp')}>
      <StoreLinks inApp />
    </AppShell>
  );
}
