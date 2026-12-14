import { AgentMonitoring } from '@/components/dashboard/AgentMonitoring';
import type { AiAgentRecord, BackendConnectionState } from '@/types/honeypot';

interface AgentsPageProps {
  agents: AiAgentRecord[];
  connectionState: BackendConnectionState;
  hasLiveEvents: boolean;
  isLoading: boolean;
}

export function AgentsPage(props: AgentsPageProps) {
  return (
    <div className="space-y-4">
      <AgentMonitoring {...props} />
    </div>
  );
}
