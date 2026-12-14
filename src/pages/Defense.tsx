import { AdaptiveDefense } from '@/components/dashboard/AdaptiveDefense';
import type { AdaptiveDefenseState, BackendConnectionState } from '@/types/honeypot';

interface DefensePageProps {
  defense: AdaptiveDefenseState;
  connectionState: BackendConnectionState;
  hasLiveEvents: boolean;
  authNotice: { kind: 'error' | 'info'; message: string } | null;
  onDismissNotice: () => void;
  onDecision: (recommendationId: string, decision: 'authorize' | 'reject') => void;
}

export function DefensePage(props: DefensePageProps) {
  return (
    <div className="space-y-4">
      <AdaptiveDefense {...props} />
    </div>
  );
}
