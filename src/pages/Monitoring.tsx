import { LiveMonitoring } from '@/components/dashboard/LiveMonitoring';
import type { BackendConnectionState, TelemetryEvent } from '@/types/honeypot';

interface MonitoringPageProps {
  events: TelemetryEvent[];
  connectionState: BackendConnectionState;
  streamStatus: 'connecting' | 'open' | 'disconnected' | 'error';
  streamDetail: string;
  isPaused: boolean;
  bufferedCount: number;
  isLoading: boolean;
  onTogglePause: () => void;
  selectedEventId?: string | null;
  onSelectEventId?: (id: string) => void;
}

export function MonitoringPage(props: MonitoringPageProps) {
  return (
    <div className="space-y-4">
      <LiveMonitoring {...props} />
    </div>
  );
}
