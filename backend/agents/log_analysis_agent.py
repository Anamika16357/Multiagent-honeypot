"""Agent 1: Cowrie JSON log parser and per-session telemetry tracker."""

from __future__ import annotations

import json
import os
import threading
import time
from datetime import datetime
from pathlib import Path
from typing import Any

from state import HoneypotGraphState, make_trace_entry, utc_iso_now

DEFAULT_COWRIE_LOG_PATH = Path(
    os.getenv("COWRIE_LOG_PATH", r"D:\honeypot\cowrie-logs\cowrie.json")
)


def _parse_iso_seconds(ts: str) -> float:
    if not ts:
        return time.time()
    try:
        clean = ts.replace("Z", "+00:00")
        return datetime.fromisoformat(clean).timestamp()
    except ValueError:
        return time.time()


class LogAnalysisTracker:
    """Maintains sliding session durations, command frequencies, unique commands, and login failures."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._sessions: dict[str, dict[str, Any]] = {}
        self._ip_failed_logins: dict[str, int] = {}
        self._event_seq: int = 0

    def process_raw_event(self, raw_event: dict[str, Any]) -> dict[str, Any]:
        """Extract normalized Cowrie attributes and update session statistics."""
        session_id = str(raw_event.get("session") or "unknown-session")
        src_ip = str(raw_event.get("src_ip") or "0.0.0.0")
        protocol_raw = str(raw_event.get("protocol") or "ssh").upper()
        protocol = "TELNET" if "TELNET" in protocol_raw else "SSH"
        dst_port = int(raw_event.get("dst_port") or (2323 if protocol == "TELNET" else 2222))
        event_type = str(raw_event.get("eventid") or "cowrie.unknown")
        timestamp = str(raw_event.get("timestamp") or utc_iso_now())
        username = str(raw_event.get("username") or "")
        sensor = str(raw_event.get("sensor") or "cowrie-decoy")

        cmd = str(raw_event.get("input") or "").strip()
        if not cmd:
            if event_type == "cowrie.login.failed":
                cmd = f"login failed [user={username or 'unknown'}]"
            elif event_type == "cowrie.login.success":
                cmd = f"auth accepted [user={username or 'root'}]"
            elif event_type == "cowrie.client.version":
                cmd = f"client banner: {raw_event.get('version', 'unknown')}"
            else:
                cmd = str(raw_event.get("message") or event_type).strip()

        ts_epoch = _parse_iso_seconds(timestamp)

        with self._lock:
            sess = self._sessions.setdefault(
                session_id,
                {
                    "first_ts": ts_epoch,
                    "last_ts": ts_epoch,
                    "command_frequency": 0,
                    "unique_commands": set(),
                    "failed_logins": 0,
                },
            )
            sess["last_ts"] = max(sess["last_ts"], ts_epoch)

            if event_type == "cowrie.command.input" and raw_event.get("input"):
                sess["command_frequency"] += 1
                sess["unique_commands"].add(cmd)
            elif event_type == "cowrie.login.failed":
                sess["failed_logins"] += 1
                self._ip_failed_logins[src_ip] = self._ip_failed_logins.get(src_ip, 0) + 1

            if "duration" in raw_event and raw_event["duration"] is not None:
                session_duration = float(raw_event["duration"])
            elif "duration_ms" in raw_event and raw_event["duration_ms"] is not None:
                session_duration = float(raw_event["duration_ms"]) / 1000.0
            else:
                session_duration = max(0.0, sess["last_ts"] - sess["first_ts"])

            self._event_seq += 1
            return {
                "event_id": f"cowrie-{self._event_seq}-{session_id}-{int(ts_epoch * 1000)}",
                "timestamp": timestamp,
                "session_id": session_id,
                "src_ip": src_ip,
                "dst_port": dst_port,
                "protocol": protocol,
                "event_type": event_type,
                "command": cmd,
                "username": username,
                "sensor": sensor,
                "session_duration": round(session_duration, 3),
                "command_frequency": int(sess["command_frequency"]),
                "unique_commands": len(sess["unique_commands"]),
                "failed_logins": max(
                    int(sess["failed_logins"]),
                    self._ip_failed_logins.get(src_ip, 0),
                ),
            }


_default_tracker = LogAnalysisTracker()


def parse_cowrie_line(line: str) -> dict[str, Any] | None:
    """Safely parse a single JSON line from cowrie.json."""
    stripped = line.strip()
    if not stripped:
        return None
    try:
        parsed = json.loads(stripped)
        return parsed if isinstance(parsed, dict) else None
    except json.JSONDecodeError:
        return None


def log_analysis_node(
    state: HoneypotGraphState,
    tracker: LogAnalysisTracker | None = None,
) -> dict[str, Any]:
    """LangGraph Node 1: Parse Cowrie event and update session/IP telemetry metrics."""
    t0 = time.perf_counter()
    active_tracker = tracker or _default_tracker
    raw_event = state.get("raw_event") or {}
    parsed = active_tracker.process_raw_event(raw_event)

    latency_ms = (time.perf_counter() - t0) * 1000.0
    summary = (
        f"Parsed {parsed['event_type']} from {parsed['src_ip']} "
        f"(session={parsed['session_id']}, cmds={parsed['command_frequency']}, "
        f"unique={parsed['unique_commands']}, failed_logins={parsed['failed_logins']})."
    )
    trace = list(state.get("agent_trace") or [])
    trace.append(
        make_trace_entry(
            agent_id="agent-log-analysis",
            agent_name="Log Analysis Agent",
            summary=summary,
            metrics={
                "session_duration": parsed["session_duration"],
                "command_frequency": parsed["command_frequency"],
                "unique_commands": parsed["unique_commands"],
                "failed_logins": parsed["failed_logins"],
            },
            latency_ms=latency_ms,
        )
    )
    return {**parsed, "agent_trace": trace}
