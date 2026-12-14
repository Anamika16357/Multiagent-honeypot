"""Agent 3: MITRE ATT&CK technique and tactic mapping agent."""

from __future__ import annotations

import re
import time
from typing import Any

from state import HoneypotGraphState, make_trace_entry

_MITRE_CATALOG: dict[str, dict[str, str]] = {
    "T1082": {
        "id": "T1082",
        "name": "System Information Discovery",
        "tactic": "Discovery",
    },
    "T1552": {
        "id": "T1552",
        "name": "Unsecured Credentials",
        "tactic": "Credential Access",
    },
    "T1548": {
        "id": "T1548",
        "name": "Abuse Elevation Control Mechanism",
        "tactic": "Privilege Escalation",
    },
    "T1105": {
        "id": "T1105",
        "name": "Ingress Tool Transfer",
        "tactic": "Command and Control",
    },
    "T1110": {
        "id": "T1110",
        "name": "Brute Force",
        "tactic": "Credential Access",
    },
}

_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("T1082", re.compile(r"\b(whoami|uname|hostname|id|lscpu|ifconfig|netstat|ip\s+addr|ps\s+aux)\b|/proc/(cpuinfo|meminfo|version)", re.I)),
    ("T1552", re.compile(r"/etc/(passwd|shadow|gshadow)|(\.ssh/id_rsa|\.aws/credentials|\.env|bash_history|\bhistory\b|grep.+pass)", re.I)),
    ("T1548", re.compile(r"\b(sudo|su\b|setuid|chmod\s+\+s|sudoers)\b|perm\s+-4000", re.I)),
    ("T1105", re.compile(r"\b(wget|curl|tftp|scp|ftp|fetch|busybox)\b|\|\s*(ba)?sh\b|chmod\s+\+x", re.I)),
    ("T1110", re.compile(r"login\s+failed|brute|hydra|enable;\s*system", re.I)),
]

_CLASSIFICATION_FALLBACK: dict[str, str] = {
    "Reconnaissance": "T1082",
    "Credential Harvesting": "T1552",
    "Privilege Escalation": "T1548",
    "Malware Dropper Staging": "T1105",
    "Brute Force / Auth Probe": "T1110",
}


def map_mitre_techniques(
    command: str,
    classification: str,
    event_type: str,
) -> tuple[list[dict[str, str]], list[str]]:
    """Map command, classification, and Cowrie event type to MITRE ATT&CK techniques & tactics."""
    matched_ids: list[str] = []

    for tech_id, pattern in _PATTERNS:
        if pattern.search(command):
            matched_ids.append(tech_id)

    if event_type == "cowrie.login.failed" and "T1110" not in matched_ids:
        matched_ids.append("T1110")

    fallback_id = _CLASSIFICATION_FALLBACK.get(classification)
    if not matched_ids and fallback_id:
        matched_ids.append(fallback_id)

    techniques = [_MITRE_CATALOG[tid] for tid in matched_ids if tid in _MITRE_CATALOG]
    tactics = list(dict.fromkeys(t["tactic"] for t in techniques))
    return techniques, tactics


def threat_intel_node(state: HoneypotGraphState) -> dict[str, Any]:
    """LangGraph Node 3: Annotate event with MITRE ATT&CK techniques & tactics."""
    t0 = time.perf_counter()
    command = str(state.get("command") or "")
    classification = str(state.get("classification") or "")
    event_type = str(state.get("event_type") or "")

    techniques, tactics = map_mitre_techniques(command, classification, event_type)
    latency_ms = (time.perf_counter() - t0) * 1000.0

    tech_label = ", ".join(t["id"] for t in techniques) if techniques else "None"
    trace = list(state.get("agent_trace") or [])
    trace.append(
        make_trace_entry(
            agent_id="agent-command-classification",
            agent_name="Threat Intel Agent",
            summary=f"Mapped MITRE ATT&CK techniques [{tech_label}] across tactics {tactics or ['Observation']}.",
            metrics={
                "technique_ids": [t["id"] for t in techniques],
                "tactics": tactics,
            },
            latency_ms=latency_ms,
        )
    )
    return {
        "mitre_techniques": techniques,
        "mitre_tactics": tactics,
        "agent_trace": trace,
    }
