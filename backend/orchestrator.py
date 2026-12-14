"""LangGraph StateGraph orchestrator chaining all 6 adaptive honeypot agents."""

from __future__ import annotations

import threading
from collections import defaultdict
from datetime import datetime, timezone
from typing import Any

from langchain_core.runnables import RunnableLambda
from langgraph.graph import END, START, StateGraph

from agents import (
    behavior_ml_node,
    deception_node,
    get_blocked_ips_snapshot,
    get_deception_snapshot,
    log_analysis_node,
    response_node,
    risk_assessment_node,
    threat_intel_node,
)
from state import HoneypotGraphState, utc_iso_now


def _build_workflow():
    workflow = StateGraph(HoneypotGraphState)
    workflow.add_node("log_analysis", log_analysis_node)
    workflow.add_node("behavior_ml", behavior_ml_node)
    workflow.add_node("threat_intel", threat_intel_node)
    workflow.add_node("risk_assessment", risk_assessment_node)
    workflow.add_node("deception", deception_node)
    workflow.add_node("response", response_node)

    workflow.add_edge(START, "log_analysis")
    workflow.add_edge("log_analysis", "behavior_ml")
    workflow.add_edge("behavior_ml", "threat_intel")
    workflow.add_edge("threat_intel", "risk_assessment")
    workflow.add_edge("risk_assessment", "deception")
    workflow.add_edge("deception", "response")
    workflow.add_edge("response", END)
    return workflow.compile()


_GRAPH = _build_workflow()


def _format_enriched_event(state: HoneypotGraphState) -> dict[str, Any]:
    """Map LangGraph output into the frontend TelemetryEvent + enriched 6-agent schema."""
    severity = str(state.get("severity") or "Low")
    blocked = bool(state.get("blocked"))
    risk_score = int(state.get("risk_score") or 0)
    if blocked:
        detection_status = "Blocked"
    elif risk_score >= 65:
        detection_status = "Contained"
    elif risk_score >= 35:
        detection_status = "Flagged"
    else:
        detection_status = "Captured"

    raw_ts = str(state.get("timestamp") or utc_iso_now())
    display_ts = raw_ts.replace("T", " ").replace("Z", " UTC")
    if len(display_ts) > 23 and "." in display_ts:
        head, tail = display_ts.split(".", 1)
        display_ts = f"{head.split(' ')[-1]}.{tail[:3]} UTC"

    trace = [
        {
            "agentId": item["agent_id"],
            "agentName": item["agent_name"],
            "summary": item["summary"],
            "metrics": item["metrics"],
            "timestamp": item["timestamp"],
            "latencyMs": item["latency_ms"],
        }
        for item in (state.get("agent_trace") or [])
    ]

    return {
        "id": str(state.get("event_id") or "cowrie-evt"),
        "timestamp": display_ts,
        "rawTimestamp": raw_ts,
        "sourceIp": str(state.get("src_ip") or "0.0.0.0"),
        "protocol": str(state.get("protocol") or "SSH"),
        "port": int(state.get("dst_port") or 2222),
        "command": str(state.get("command") or ""),
        "classification": str(state.get("classification") or "Observation"),
        "severity": severity,
        "detectionStatus": detection_status,
        "nodeId": f"cowrie-{state.get('deception_hostname') or 'svr04'}",
        "sessionId": str(state.get("session_id") or "unknown"),
        "geo": "Cowrie Sensor · Docker Edge",
        "eventType": str(state.get("event_type") or ""),
        "mlProbability": float(state.get("ml_probability") or 0.0),
        "riskScore": risk_score,
        "mitreTechniques": state.get("mitre_techniques") or [],
        "mitreTactics": state.get("mitre_tactics") or [],
        "deceptionAction": str(state.get("deception_action") or ""),
        "deceptionExecuted": bool(state.get("deception_executed")),
        "blocked": blocked,
        "containmentAction": str(state.get("containment_action") or "Captured Telemetry"),
        "sessionDuration": float(state.get("session_duration") or 0.0),
        "commandFrequency": int(state.get("command_frequency") or 0),
        "uniqueCommands": int(state.get("unique_commands") or 0),
        "failedLogins": int(state.get("failed_logins") or 0),
        "agentTrace": trace,
    }


_EVENT_FORMATTER = RunnableLambda(_format_enriched_event)


class TelemetryStore:
    """Thread-safe store aggregating real Cowrie events and 6-agent LangGraph outputs."""

    def __init__(self, max_events: int = 120) -> None:
        self._lock = threading.Lock()
        self._max_events = max_events
        self._events: list[dict[str, Any]] = []
        self._total_events: int = 0
        self._agent_stats: dict[str, dict[str, Any]] = {
            "agent-log-analysis": {
                "id": "agent-log-analysis",
                "name": "Log Analysis Agent",
                "role": "Parses Cowrie JSON telemetry and tracks session duration, command frequency, unique commands, and failed logins.",
                "status": "Idle",
                "lastExecution": None,
                "eventsProcessed": 0,
                "latestAnalysis": "Waiting for live Cowrie attacks...",
                "confidenceScore": None,
                "modelName": "cowrie-json-parser-v2",
                "latencyMs": 0,
                "findings": [],
            },
            "agent-threat-detection": {
                "id": "agent-threat-detection",
                "name": "Threat Detection Agent",
                "role": "Trains TF-IDF + RandomForestClassifier(100, max_depth=10) on SSH/Telnet commands to output threat class and ML probability.",
                "status": "Idle",
                "lastExecution": None,
                "eventsProcessed": 0,
                "latestAnalysis": "Waiting for live Cowrie attacks...",
                "confidenceScore": None,
                "modelName": "TfidfVectorizer + RandomForestClassifier",
                "latencyMs": 0,
                "findings": [],
            },
            "agent-command-classification": {
                "id": "agent-command-classification",
                "name": "Command Classification Agent",
                "role": "Maps observed commands and login attacks to MITRE ATT&CK technique IDs (T1082, T1552, T1548, T1105, T1110) and tactics.",
                "status": "Idle",
                "lastExecution": None,
                "eventsProcessed": 0,
                "latestAnalysis": "Waiting for live Cowrie attacks...",
                "confidenceScore": None,
                "modelName": "mitre-attack-mapper",
                "latencyMs": 0,
                "findings": [],
            },
            "agent-risk-assessment": {
                "id": "agent-risk-assessment",
                "name": "Risk Assessment Agent",
                "role": "Computes 0-100 risk_score and discrete severity (Low, Medium, High, Critical) across ML, MITRE, and session features.",
                "status": "Idle",
                "lastExecution": None,
                "eventsProcessed": 0,
                "latestAnalysis": "Waiting for live Cowrie attacks...",
                "confidenceScore": None,
                "modelName": "composite-risk-scorer",
                "latencyMs": 0,
                "findings": [],
            },
            "agent-adaptive-response": {
                "id": "agent-adaptive-response",
                "name": "Adaptive Response Agent",
                "role": "Runs NumPy Q-Learning RL Q-table to rotate Cowrie hostname and SSH version on High/Critical threats (20s cooldown).",
                "status": "Idle",
                "lastExecution": None,
                "eventsProcessed": 0,
                "latestAnalysis": "Waiting for live Cowrie attacks...",
                "confidenceScore": None,
                "modelName": "numpy-q-learning-4x4",
                "latencyMs": 0,
                "findings": [],
            },
            "agent-behaviour-analysis": {
                "id": "agent-behaviour-analysis",
                "name": "Attacker Behaviour Analysis Agent",
                "role": "Tracks blocked attacker IPs and enforces automated containment when ml_probability >= 0.90 or risk_score >= 85.",
                "status": "Idle",
                "lastExecution": None,
                "eventsProcessed": 0,
                "latestAnalysis": "Waiting for live Cowrie attacks...",
                "confidenceScore": None,
                "modelName": "containment-enforcer",
                "latencyMs": 0,
                "findings": [],
            },
        }
        self._attackers: dict[str, dict[str, Any]] = {}
        self._category_counts: dict[str, int] = defaultdict(int)
        self._protocol_counts: dict[str, int] = defaultdict(int)
        self._recommendations: list[dict[str, Any]] = []
        self._executed_responses: list[dict[str, Any]] = []

    def record_pipeline_output(self, state: HoneypotGraphState) -> dict[str, Any]:
        """Convert graph output into UI event and update dashboard aggregations."""
        formatted = _EVENT_FORMATTER.invoke(state)
        src_ip = formatted["sourceIp"]
        now_utc = utc_iso_now()

        with self._lock:
            self._total_events += 1
            self._events.insert(0, formatted)
            if len(self._events) > self._max_events:
                self._events = self._events[: self._max_events]

            self._category_counts[formatted["classification"]] += 1
            self._protocol_counts[formatted["protocol"]] += 1

            # Update per-agent telemetry cards
            for trace_item in formatted["agentTrace"]:
                aid = trace_item["agentId"]
                rec = self._agent_stats.get(aid)
                if not rec:
                    continue
                rec["status"] = "Running"
                rec["lastExecution"] = formatted["timestamp"]
                rec["eventsProcessed"] += 1
                rec["latestAnalysis"] = trace_item["summary"]
                rec["latencyMs"] = max(1, int(round(trace_item.get("latencyMs") or 1)))
                if aid == "agent-threat-detection":
                    rec["confidenceScore"] = int(round(formatted["mlProbability"] * 100))

                finding = {
                    "id": f"{aid}-{self._total_events}",
                    "timestamp": formatted["timestamp"],
                    "summary": trace_item["summary"],
                    "targetIp": src_ip,
                    "metricTag": formatted["severity"].upper(),
                }
                rec["findings"] = [finding, *rec["findings"]][:6]

            # Update attacker profile index
            atk = self._attackers.get(src_ip)
            if not atk:
                atk = {
                    "id": f"atk-{src_ip.replace('.', '-')}",
                    "sourceIp": src_ip,
                    "asnLabel": "Cowrie Observed Origin",
                    "geo": formatted["geo"],
                    "firstDetected": formatted["timestamp"],
                    "lastActivity": formatted["timestamp"],
                    "sessionsSet": set(),
                    "commandsExecuted": 0,
                    "classification": formatted["classification"],
                    "riskScore": formatted["riskScore"],
                    "behaviourAnalysis": formatted["deceptionAction"],
                    "protocols": set(),
                    "timeline": [],
                }
                self._attackers[src_ip] = atk

            atk["lastActivity"] = formatted["timestamp"]
            atk["sessionsSet"].add(formatted["sessionId"])
            if formatted["eventType"] == "cowrie.command.input" or formatted["command"]:
                atk["commandsExecuted"] += 1
            atk["classification"] = formatted["classification"]
            atk["riskScore"] = max(atk["riskScore"], formatted["riskScore"])
            atk["behaviourAnalysis"] = (
                f"Severity {formatted['severity']} ({formatted['classification']}), "
                f"ML Prob {int(round(formatted['mlProbability'] * 100))}%, "
                f"RL Action: {formatted['deceptionAction']}."
            )
            atk["protocols"].add(formatted["protocol"])
            atk["timeline"].append(
                {
                    "id": formatted["id"],
                    "timestamp": formatted["timestamp"],
                    "offsetLabel": f"+{int(formatted['sessionDuration'])}s",
                    "protocol": formatted["protocol"],
                    "command": formatted["command"],
                    "classification": formatted["classification"],
                    "decoyResponse": formatted["containmentAction"],
                    "severity": formatted["severity"],
                }
            )
            atk["timeline"] = atk["timeline"][-15:]

            # Track adaptive defense actions executed by RL / Containment agents
            if formatted["deceptionExecuted"]:
                self._executed_responses.insert(
                    0,
                    {
                        "id": f"exec-rl-{self._total_events}",
                        "executedAt": now_utc,
                        "action": f"{formatted['deceptionAction']} ({formatted['nodeId']})",
                        "targetScope": src_ip,
                        "authorizedBy": "Deception RL Agent (20s Cooldown Policy)",
                        "triggerSource": "Backend Policy",
                        "responseStatus": "Executed",
                    },
                )
                self._executed_responses = self._executed_responses[:20]

            if formatted["blocked"]:
                rec_id = f"rec-block-{src_ip.replace('.', '-')}"
                if not any(r["id"] == rec_id for r in self._recommendations):
                    self._recommendations.insert(
                        0,
                        {
                            "id": rec_id,
                            "createdAt": now_utc,
                            "targetScope": f"{src_ip} · {formatted['nodeId']}",
                            "detectedBehaviour": f"{formatted['classification']} (risk={formatted['riskScore']})",
                            "proposedAction": f"Persist host firewall drop rule for {src_ip}",
                            "rationale": formatted["containmentAction"],
                            "impactLevel": "High",
                            "requiresAuthorization": True,
                            "status": "Pending Authorization",
                        },
                    )
                    self._recommendations = self._recommendations[:10]

        return formatted

    def get_events(self) -> list[dict[str, Any]]:
        with self._lock:
            return list(self._events)

    def get_agents(self) -> list[dict[str, Any]]:
        with self._lock:
            return [dict(v, findings=list(v["findings"])) for v in self._agent_stats.values()]

    def get_attackers(self) -> list[dict[str, Any]]:
        with self._lock:
            out: list[dict[str, Any]] = []
            for a in self._attackers.values():
                out.append(
                    {
                        "id": a["id"],
                        "sourceIp": a["sourceIp"],
                        "asnLabel": a["asnLabel"],
                        "geo": a["geo"],
                        "firstDetected": a["firstDetected"],
                        "lastActivity": a["lastActivity"],
                        "sessionsCount": len(a["sessionsSet"]),
                        "commandsExecuted": a["commandsExecuted"],
                        "classification": a["classification"],
                        "riskScore": a["riskScore"],
                        "behaviourAnalysis": a["behaviourAnalysis"],
                        "protocols": sorted(a["protocols"]),
                        "timeline": list(a["timeline"]),
                    }
                )
            return sorted(out, key=lambda item: item["riskScore"], reverse=True)

    def get_defense_state(self) -> dict[str, Any]:
        deception = get_deception_snapshot()
        blocked = get_blocked_ips_snapshot()
        with self._lock:
            if self._total_events == 0:
                return {
                    "configs": [],
                    "detectedBehaviourSummary": "Waiting for live Cowrie attacks...",
                    "recommendations": [],
                    "executedResponses": [],
                }
            return {
                "configs": [
                    {
                        "id": "cfg-cowrie-live",
                        "nodeName": f"cowrie-{deception['hostname']}",
                        "protocol": "SSH",
                        "personaBanner": deception["ssh_version"],
                        "tarpitDelayMs": 20000 if deception["cooldown_remaining"] > 0 else 450,
                        "isolationPolicy": f"RL Action: {deception['last_action']} · Blocked IPs: {len(blocked)}",
                        "status": "Active",
                    }
                ],
                "detectedBehaviourSummary": (
                    f"LangGraph 6-agent pipeline processing Cowrie events. "
                    f"Blocked IPs: {len(blocked)} · Active Cowrie Hostname: {deception['hostname']}"
                ),
                "recommendations": list(self._recommendations),
                "executedResponses": list(self._executed_responses),
            }

    def authorize_recommendation(self, rec_id: str, decision: str) -> dict[str, Any]:
        now_utc = utc_iso_now()
        with self._lock:
            target = next((r for r in self._recommendations if r["id"] == rec_id), None)
            if not target:
                return {"accepted": False, "executedAt": now_utc, "message": f"Unknown recommendation {rec_id}"}
            target["status"] = "Authorized" if decision == "authorize" else "Rejected"
            if decision == "authorize":
                self._executed_responses.insert(
                    0,
                    {
                        "id": f"exec-op-{len(self._executed_responses) + 1}",
                        "executedAt": now_utc,
                        "action": target["proposedAction"],
                        "targetScope": target["targetScope"],
                        "authorizedBy": "SecOps Operator",
                        "triggerSource": "Operator Approved",
                        "responseStatus": "Executed",
                    },
                )
            return {
                "accepted": True,
                "executedAt": now_utc,
                "message": f"Recommendation {rec_id} marked {target['status']} by backend.",
            }

    def get_dashboard_snapshot(self) -> dict[str, Any]:
        events = self.get_events()
        agents = self.get_agents()
        attackers = self.get_attackers()
        defense = self.get_defense_state()
        blocked = get_blocked_ips_snapshot()

        with self._lock:
            total = self._total_events
            ssh_count = self._protocol_counts.get("SSH", 0)
            telnet_count = self._protocol_counts.get("TELNET", 0)
            recent_series_vals = [int(e["riskScore"]) for e in reversed(events[:24])]

            # Map observed counts into AnalyticsBento schema
            brute = self._category_counts.get("Brute Force / Auth Probe", 0)
            recon = self._category_counts.get("Reconnaissance", 0)
            priv = self._category_counts.get("Privilege Escalation", 0)
            cred = self._category_counts.get("Credential Harvesting", 0)
            malware = self._category_counts.get("Malware Dropper Staging", 0)
            other = self._category_counts.get("Benign / Session Noise", 0)

            hourly_ssh = [0] * 25
            hourly_telnet = [0] * 25
            for idx, ev in enumerate(events[:25]):
                bucket = idx % 25
                if ev["protocol"] == "TELNET":
                    hourly_telnet[bucket] += 1
                else:
                    hourly_ssh[bucket] += 1

            radar_vals = [0] * 12
            for ev in events:
                raw_ts = str(ev.get("rawTimestamp") or "")
                month_idx: int
                try:
                    if raw_ts:
                        month_idx = datetime.fromisoformat(raw_ts.replace("Z", "+00:00")).month - 1
                    else:
                        month_idx = datetime.now(timezone.utc).month - 1
                except ValueError:
                    month_idx = datetime.now(timezone.utc).month - 1
                if 0 <= month_idx < 12:
                    radar_vals[month_idx] += 1

        table_rows = (
            [
                {"label": "SSH (Port 2222)", "values": [str(ssh_count), str(len(blocked)), "6 Active"]},
                {"label": "Telnet (Port 2323)", "values": [str(telnet_count), "0", "6 Active"]},
            ]
            if total > 0
            else []
        )

        return {
            "fetchedAt": utc_iso_now(),
            "summaryHighlights": {
                "activeSshSessions": ssh_count,
                "activeTelnetSessions": telnet_count,
                "blockedSources": len(blocked),
                "meanDeceptionDwell": (
                    f"{round(sum(e['sessionDuration'] for e in events[:20]) / min(20, len(events)), 1)}s"
                    if events
                    else "0.0s"
                ),
            },
            "bento": {
                "currency": "",
                "revenue": {
                    "label": "Attack Activity",
                    "value": total,
                    "delta": f"{len(blocked)} blocked" if total > 0 else "0 blocked",
                    "note": "Live Cowrie · LangGraph 6-agent pipeline" if total > 0 else "Waiting for live Cowrie attacks...",
                    "caption": "Observed session risk sequence",
                    "metricLabel": "Risk score",
                    "series": [{"label": f"Evt {i + 1}", "value": v} for i, v in enumerate(recent_series_vals)],
                },
                "sessions": {
                    "label": "Honeypot Sessions",
                    "value": ssh_count + telnet_count,
                    "delta": f"{len(attackers)} IPs",
                    "note": "Live SSH & Telnet distribution" if total > 0 else "Waiting for live Cowrie attacks...",
                    "desktop": [hourly_ssh],
                    "mobile": [hourly_telnet],
                    "labels": {
                        "desktop": "SSH",
                        "mobile": "Telnet",
                        "prior": "History",
                        "current": "live",
                    },
                },
                "categories": {
                    "title": "Attack Distribution",
                    "groups": [
                        {"id": "recon", "name": "Recon", "color": "#7CFF5B", "ink": "dark"},
                        {"id": "brute", "name": "Brute & Cred", "color": "#8B3DFF", "ink": "light"},
                        {"id": "cmd", "name": "Priv & Cmd", "color": "#FFB800", "ink": "dark"},
                        {"id": "malware", "name": "Malware", "color": "#FF5A1F", "ink": "dark"},
                        {"id": "other", "name": "Noise / Other", "color": "color-mix(in oklab, var(--color-muted-foreground) 45%, var(--color-muted))"},
                    ],
                    "periods": [
                        {"label": "Weekly", "total": total, "delta": "Live" if total > 0 else "0", "compare": f"{len(attackers)} unique IPs"},
                        {"label": "Monthly", "total": total, "delta": "Live" if total > 0 else "0", "compare": "Cowrie real log window"},
                        {"label": "Yearly", "total": total, "delta": "Live" if total > 0 else "0", "compare": "Cumulative session store"},
                    ],
                    "items": [
                        {"name": "Brute Force", "group": "brute", "values": [brute, brute, brute]},
                        {"name": "Reconnaissance", "group": "recon", "values": [recon, recon, recon]},
                        {"name": "Command Injection", "group": "cmd", "values": [priv, priv, priv]},
                        {"name": "Credential Attacks", "group": "brute", "values": [cred, cred, cred]},
                        {"name": "Malware Activity", "group": "malware", "values": [malware, malware, malware]},
                        {"name": "Other Threats", "group": "other", "values": [other, other, other]},
                    ],
                    "table": {
                        "columns": ["Protocol", "Observed", "Blocked IPs", "Agents"],
                        "rows": table_rows,
                    },
                },
                "seasonality": {
                    "title": "Attack Pattern Analysis",
                    "metricLabel": "Events",
                    "axis": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
                    "years": [
                        {
                            "label": str(datetime.now(timezone.utc).year),
                            "values": radar_vals,
                            "stats": [
                                {"label": "Total observed", "value": total, "delta": "Live" if total > 0 else "0", "note": "Cowrie stream"},
                                {"label": "Blocked IPs", "value": len(blocked), "delta": "Active" if blocked else "0", "note": "Auto-containment"},
                            ],
                            "rows": [
                                {"label": "SSH Activity", "value": str(ssh_count)},
                                {"label": "Telnet Activity", "value": str(telnet_count)},
                                {"label": "Unique Sources", "value": str(len(attackers))},
                            ],
                        }
                    ],
                },
            },
            "events": events,
            "agents": agents,
            "attackers": attackers,
            "defense": defense,
        }


store = TelemetryStore()


def run_pipeline(raw_event: dict[str, Any], skip_side_effects: bool = False) -> dict[str, Any]:
    """Execute the 6-agent LangGraph pipeline synchronously for a raw Cowrie event."""
    initial_state: HoneypotGraphState = {
        "raw_event": raw_event,
        "skip_side_effects": skip_side_effects,
        "agent_trace": [],
    }
    final_state = _GRAPH.invoke(initial_state)
    return store.record_pipeline_output(final_state)
