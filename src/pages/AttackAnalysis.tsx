import { AttackIntelligenceView } from '@/components/dashboard/AttackIntelligenceView';
import type { TelemetryEvent } from '@/types/honeypot';

interface AttackAnalysisPageProps {
  events: TelemetryEvent[];
  streamStatus: 'connecting' | 'open' | 'disconnected' | 'error';
  isLoading: boolean;
}

export function AttackAnalysisPage(props: AttackAnalysisPageProps) {
  return (
    <div className="space-y-4">
      <AttackIntelligenceView {...props} />
    </div>
  );
}
