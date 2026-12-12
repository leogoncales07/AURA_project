'use client';

import AppShell from '@/componentes/AppShell';
import StoreLinks from '@/componentes/StoreLinks';
import { useI18n } from '@/i18n';

export default function DownloadPage() {
  const { t } = useI18n();

  return (
    <AppShell title={t('landing.downloadApp')}>
      <StoreLinks inApp />
    </AppShell>
  );
}
