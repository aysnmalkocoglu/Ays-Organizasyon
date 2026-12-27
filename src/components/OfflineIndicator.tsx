import { WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const { t } = useTranslation('common');

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 right-4 z-50 mx-auto flex w-fit items-center gap-2 rounded-md bg-[#2A2622] px-3.5 py-2 text-xs font-medium text-[#FAF8F4] shadow-lg sm:start-4 sm:end-auto sm:mx-0"
    >
      <WifiOff className="h-3.5 w-3.5 text-[#E5B869]" />
      <span>{t('status.offline')}</span>
    </div>
  );
}
