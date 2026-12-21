import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 right-4 z-50 mx-auto flex w-fit items-center gap-2 rounded-md bg-[#2A2622] px-3.5 py-2 text-xs font-medium text-[#FAF8F4] shadow-lg sm:left-4 sm:right-auto sm:mx-0"
    >
      <WifiOff className="h-3.5 w-3.5 text-[#E5B869]" />
      <span>Çevrimdışı mod — kayıtlı taslaklarınız gösteriliyor.</span>
    </div>
  );
}
