import { Check } from 'lucide-react';

interface PricingSectionProps {
  onOpenDashboard: () => void;
}

const TIERS = [
  {
    name: 'Sandbox',
    price: '$0',
    period: 'for researchers',
    description: 'Explore simulated SSH & Telnet honeypot telemetry in an isolated lab.',
    features: [
      'Up to 3 adaptive decoy personas',
      'Simulated RFC-5737 replay stream',
      'Deception Index & dwell analytics',
    ],
    featured: false,
    cta: 'Launch Sandbox',
  },
  {
    name: 'SecOps Team',
    price: '$79',
    period: 'per month',
    description: 'Full adaptive deception mesh with MicroVM payload quarantine.',
    features: [
      '25 regional SSH & Telnet decoy nodes',
      'Real-time AI shell persona morphing',
      'Zero-egress MicroVM detonation vault',
      'JSON / STIX signal export',
    ],
    featured: true,
    cta: 'Start 14-day trial',
  },
  {
    name: 'Enterprise Mesh',
    price: 'Custom',
    period: 'dedicated VPC',
    description: 'Air-gapped or private cloud deployment with custom decoy topologies.',
    features: [
      'Unlimited decoy sensors & personas',
      'Custom LLM shell prompt tuning',
      'SIEM & SOAR webhook orchestration',
    ],
    featured: false,
    cta: 'Open Signal Demo',
  },
];

export function PricingSection({ onOpenDashboard }: PricingSectionProps) {
  return (
    <section
      id="pricing"
      aria-label="Pricing"
      className="border-t border-black/[0.06] py-16 sm:py-22"
    >
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
        <div className="mx-auto max-w-[560px] text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-black/[0.08] bg-white px-3 py-1 font-mono text-[11px] font-medium text-[#6B7075]">
            TRANSPARENT PLANS
          </span>
          <h2 className="mt-4 font-serif text-[38px] leading-[1.02] tracking-[-0.025em] text-[#111315] sm:text-[48px]">
            Simple tiers for quiet security.
          </h2>
          <p className="mt-3 text-[14.5px] text-[#6B7075]">
            Begin with simulated telemetry in seconds, or deploy private decoy meshes across your
            cloud perimeter.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-3">
          {TIERS.map((tier) => (
            <article
              key={tier.name}
              className={`flex flex-col justify-between rounded-[28px] p-7 ${
                tier.featured
                  ? 'editorial-card-shadow border border-[#111315] bg-[#111315] text-[#F7F6F2]'
                  : 'editorial-pill-shadow border border-black/[0.06] bg-white text-[#111315]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">{tier.name}</h3>
                  {tier.featured && (
                    <span className="rounded-full bg-[#DCFCE7] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#15803D]">
                      MOST POPULAR
                    </span>
                  )}
                </div>

                <div className="mt-4 flex items-baseline gap-2">
                  <span className="font-serif text-[44px] leading-none">
                    {tier.price}
                  </span>
                  <span
                    className={`text-xs ${
                      tier.featured ? 'text-white/65' : 'text-[#6B7075]'
                    }`}
                  >
                    {tier.period}
                  </span>
                </div>

                <p
                  className={`mt-3 text-[13.5px] leading-relaxed ${
                    tier.featured ? 'text-white/75' : 'text-[#6B7075]'
                  }`}
                >
                  {tier.description}
                </p>

                <ul className="mt-6 space-y-2.5">
                  {tier.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5 text-[13px]">
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                          tier.featured
                            ? 'bg-[#86EFAC]/20 text-[#86EFAC]'
                            : 'bg-[#DCFCE7] text-[#15803D]'
                        }`}
                      >
                        <Check className="h-2.5 w-2.5" />
                      </span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={onOpenDashboard}
                className={`mt-8 w-full rounded-full py-2.5 text-[13px] font-medium transition-colors ${
                  tier.featured
                    ? 'bg-[#F7F6F2] text-[#111315] hover:bg-white'
                    : 'bg-[#111315] text-[#F7F6F2] hover:bg-[#23272B]'
                }`}
              >
                {tier.cta}
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
