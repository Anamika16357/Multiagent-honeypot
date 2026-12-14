import { useState } from "react";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { DecryptText } from "@/components/ui/decrypt-text";
import { Button } from "@/components/ui/button";

const DEPLOY_COMMAND = "npx spectre-honeypot init --decoys ssh,http,smtp";

const BENCHMARK_METRICS = [
  { value: "< 12ms", label: "Edge lure routing latency" },
  { value: "4 Agents", label: "Sensor · Persona · Forensic · Contain" },
  { value: "100%", label: "Ephemeral isolated sandboxes" },
  { value: "0", label: "Production blast radius" },
];

export function DeploySection() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(DEPLOY_COMMAND);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      id="deploy"
      className="relative overflow-hidden bg-[#080c14] px-6 pt-20 pb-14 text-slate-100 sm:px-10"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-slate-700/80 to-transparent"
      />

      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-2 gap-6 border-b border-slate-800/80 pb-14 sm:grid-cols-4">
          {BENCHMARK_METRICS.map((metric) => (
            <div key={metric.label}>
              <div className="font-mono text-2xl font-semibold text-white sm:text-3xl">
                {metric.value}
              </div>
              <p className="mt-1.5 text-xs text-slate-400">{metric.label}</p>
            </div>
          ))}
        </div>

        <div className="mx-auto flex max-w-3xl flex-col items-center py-20 text-center">
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-sky-400">
            Quick Start
          </span>

          <DecryptText
            as="h2"
            text="Deploy your first decoy in one command."
            variant="display"
            trigger="inview"
            loop={false}
            stagger={24}
            jitter={60}
            className="mt-4 text-center text-3xl font-semibold tracking-tight text-white sm:text-4xl"
          />

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-400 sm:text-base">
            Spin up SSH, HTTP, and SMTP traps locally or in Kubernetes. All sessions
            shown on this page use simulated telemetry with zero live attack traffic.
          </p>

          <div className="mt-8 flex w-full max-w-2xl flex-col items-center gap-4">
            <DecryptText
              text={DEPLOY_COMMAND}
              variant="terminal"
              trigger="inview"
              startDelay={300}
              loop={6500}
              className="w-full"
            />

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button
                type="button"
                onClick={handleCopy}
                className="h-10 gap-2 rounded-full bg-white px-5 text-xs font-medium text-slate-950 hover:bg-slate-200"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied command
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy CLI command
                  </>
                )}
              </Button>
              <a
                href="#live-capture"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-slate-700 px-5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:text-white"
              >
                Watch live capture
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>

        <footer className="flex flex-col items-center justify-between gap-4 border-t border-slate-800/80 pt-8 text-xs text-slate-500 sm:flex-row">
          <div className="flex items-center gap-2 font-medium text-slate-300">
            <span>Spectre°</span>
            <span className="text-slate-600">·</span>
            <span className="font-normal text-slate-500">
              Multi-Agent Adaptive Honeypot
            </span>
          </div>
          <nav className="flex flex-wrap items-center gap-5" aria-label="Footer">
            <a href="#overview" className="hover:text-slate-300">
              Overview
            </a>
            <a href="#live-capture" className="hover:text-slate-300">
              Live Capture
            </a>
            <a href="#how-it-works" className="hover:text-slate-300">
              How it works
            </a>
            <a href="#threat-intel" className="hover:text-slate-300">
              Threat intel
            </a>
          </nav>
        </footer>
      </div>
    </section>
  );
}
