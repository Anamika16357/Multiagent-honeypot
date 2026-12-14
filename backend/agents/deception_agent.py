"""Agent 5: NumPy Q-Learning adaptive deception agent with Cowrie persona rotation."""

from __future__ import annotations

import configparser
import os
import subprocess
import threading
import time
from pathlib import Path
from typing import Any

import numpy as np

from state import HoneypotGraphState, make_trace_entry, utc_iso_now

DEFAULT_COWRIE_CFG_PATH = Path(
    os.getenv("COWRIE_CFG_PATH", r"D:\honeypot\cowrie-etc\cowrie.cfg")
)
DOCKER_CONTAINER_NAME = os.getenv("COWRIE_CONTAINER_NAME", "cowrie")
DOCKER_COOLDOWN_SECONDS = float(os.getenv("COWRIE_RESTART_COOLDOWN", "20.0"))

_SEVERITY_TO_STATE = {"Low": 0, "Medium": 1, "High": 2, "Critical": 3}

# Distinct adaptive Cowrie persona actions indexed 0..3 in Q-table
_DECEPTION_PROFILES: list[dict[str, str]] = [
    {
        "action": "Maintain Baseline Decoy Persona",
        "hostname": "svr04",
        "version": "SSH-2.0-OpenSSH_6.0p1 Debian-4+deb7u2",
    },
    {
        "action": "Rotate to Ubuntu 22.04 Production Stub",
        "hostname": "prod-app-eu02",
        "version": "SSH-2.0-OpenSSH_8.9p1 Ubuntu-3ubuntu0.6",
    },
    {
        "action": "Rotate to Kernel Build Bastion Trap",
        "hostname": "ci-runner-07",
        "version": "SSH-2.0-OpenSSH_9.3p1 Debian-1+deb12u2",
    },
    {
        "action": "Rotate to Isolated IoT Edge Gateway",
        "hostname": "edge-gw-ap03",
        "version": "SSH-2.0-dropbear_2022.83",
    },
]


class QLearningDeceptionController:
    """Tabular Q-Learning RL agent controlling Cowrie hostname/SSH banner rotation."""

    def __init__(self, alpha: float = 0.25, gamma: float = 0.85, epsilon: float = 0.12) -> None:
        self._lock = threading.Lock()
        self.alpha = alpha
        self.gamma = gamma
        self.epsilon = epsilon
        # Warm-initialized 4x4 Q-table (states: Low/Med/High/Critical x actions: 0..3)
        self.q_table = np.array(
            [
                [0.85, 0.20, 0.15, 0.10],
                [0.35, 0.78, 0.45, 0.25],
                [0.10, 0.65, 0.88, 0.55],
                [0.05, 0.45, 0.72, 0.94],
            ],
            dtype=np.float64,
        )
        self.last_restart_monotonic: float = 0.0
        self.last_restart_utc: str | None = None
        self.active_profile_idx: int = 0
        self.last_selected_action: str = _DECEPTION_PROFILES[0]["action"]
        self.rng = np.random.default_rng(seed=42)

    def _read_current_cfg(self) -> tuple[str, str]:
        cfg = configparser.ConfigParser()
        if DEFAULT_COWRIE_CFG_PATH.exists():
            cfg.read(DEFAULT_COWRIE_CFG_PATH, encoding="utf-8")
        hostname = cfg.get("honeypot", "hostname", fallback=_DECEPTION_PROFILES[self.active_profile_idx]["hostname"])
        version = cfg.get("ssh", "version", fallback=_DECEPTION_PROFILES[self.active_profile_idx]["version"])
        return hostname, version

    def _write_cowrie_cfg(self, hostname: str, version: str) -> None:
        if not DEFAULT_COWRIE_CFG_PATH.parent.exists():
            return
        cfg = configparser.ConfigParser()
        if DEFAULT_COWRIE_CFG_PATH.exists():
            cfg.read(DEFAULT_COWRIE_CFG_PATH, encoding="utf-8")
        if not cfg.has_section("honeypot"):
            cfg.add_section("honeypot")
        if not cfg.has_section("ssh"):
            cfg.add_section("ssh")
        cfg.set("honeypot", "hostname", hostname)
        cfg.set("ssh", "version", version)
        with DEFAULT_COWRIE_CFG_PATH.open("w", encoding="utf-8") as fh:
            cfg.write(fh)

    def _trigger_docker_restart_async(self) -> None:
        if os.getenv("COWRIE_DISABLE_DOCKER_RESTART") == "1":
            return

        def _worker() -> None:
            try:
                # Allow any remaining commands in the current SSH channel to flush into cowrie.json first
                time.sleep(1.5)
                subprocess.run(
                    ["docker", "restart", DOCKER_CONTAINER_NAME],
                    capture_output=True,
                    text=True,
                    timeout=20,
                    check=False,
                )
            except Exception:
                # Non-fatal if Docker daemon is unavailable
                pass

        threading.Thread(target=_worker, name="cowrie-docker-restart", daemon=True).start()

    def decide_and_adapt(self, state: HoneypotGraphState) -> dict[str, Any]:
        """Select optimal deception action using Q-table, update Q-values, and rotate Cowrie config."""
        severity = str(state.get("severity") or "Low")
        risk_score = int(state.get("risk_score") or 0)
        s_idx = _SEVERITY_TO_STATE.get(severity, 0)

        with self._lock:
            # Epsilon-greedy exploration constrained to active profiles on elevated threats
            if float(self.rng.random()) < self.epsilon:
                a_idx = int(self.rng.integers(1 if s_idx >= 2 else 0, len(_DECEPTION_PROFILES)))
            else:
                row = self.q_table[s_idx]
                a_idx = int(np.argmax(row))

            # Rotate away from current profile on High/Critical so attacker observes active mutation
            if s_idx >= 2 and a_idx == self.active_profile_idx:
                candidates = [i for i in range(1, len(_DECEPTION_PROFILES)) if i != self.active_profile_idx]
                best_alt = max(candidates, key=lambda idx: float(self.q_table[s_idx, idx]))
                a_idx = best_alt

            profile = _DECEPTION_PROFILES[a_idx]

            # Bellman Q-learning update using engagement reward proxy
            dwell = float(state.get("session_duration") or 0.0)
            cmds = int(state.get("command_frequency") or 0)
            reward = (0.4 if s_idx >= 2 and a_idx != 0 else 0.15) + min(0.5, dwell * 0.02 + cmds * 0.05)
            if risk_score >= 85 and a_idx == 0:
                reward = -0.3
            next_state = min(3, s_idx + (1 if cmds > 2 else 0))

            old_q = float(self.q_table[s_idx, a_idx])
            td_target = reward + self.gamma * float(np.max(self.q_table[next_state]))
            self.q_table[s_idx, a_idx] = round(old_q + self.alpha * (td_target - old_q), 4)

            deception_executed = False
            now_mono = time.monotonic()
            current_host, current_ver = self._read_current_cfg()

            skip_side_effects = bool(state.get("skip_side_effects"))
            event_type = str(state.get("event_type") or "")
            is_actionable_event = event_type in ("cowrie.command.input", "cowrie.session.closed") or (
                event_type == "cowrie.login.failed" and risk_score >= 75
            )
            if severity in ("High", "Critical") and is_actionable_event and not skip_side_effects:
                if (now_mono - self.last_restart_monotonic) >= DOCKER_COOLDOWN_SECONDS:
                    self._write_cowrie_cfg(profile["hostname"], profile["version"])
                    self._trigger_docker_restart_async()
                    self.last_restart_monotonic = now_mono
                    self.last_restart_utc = utc_iso_now()
                    self.active_profile_idx = a_idx
                    current_host = profile["hostname"]
                    current_ver = profile["version"]
                    deception_executed = True

            self.last_selected_action = profile["action"]
            cooldown_remaining = max(
                0.0,
                round(DOCKER_COOLDOWN_SECONDS - (now_mono - self.last_restart_monotonic), 1),
            )

            return {
                "action": profile["action"],
                "executed": deception_executed,
                "hostname": current_host,
                "ssh_version": current_ver,
                "q_value": float(self.q_table[s_idx, a_idx]),
                "cooldown_remaining": cooldown_remaining,
            }

    def snapshot(self) -> dict[str, Any]:
        """Return current Q-table matrix and Cowrie persona state."""
        with self._lock:
            hostname, ssh_version = self._read_current_cfg()
            cooldown_rem = (
                0.0
                if self.last_restart_monotonic == 0.0
                else max(0.0, round(DOCKER_COOLDOWN_SECONDS - (time.monotonic() - self.last_restart_monotonic), 1))
            )
            return {
                "hostname": hostname,
                "ssh_version": ssh_version,
                "last_action": self.last_selected_action,
                "last_restart_utc": self.last_restart_utc,
                "cooldown_seconds": DOCKER_COOLDOWN_SECONDS,
                "cooldown_remaining": cooldown_rem,
                "q_table": self.q_table.round(3).tolist(),
            }


_controller = QLearningDeceptionController()


def get_deception_snapshot() -> dict[str, Any]:
    """Expose controller snapshot for status APIs."""
    return _controller.snapshot()


def deception_node(state: HoneypotGraphState) -> dict[str, Any]:
    """LangGraph Node 5: Run Q-Learning RL step and rotate Cowrie config on High/Critical."""
    t0 = time.perf_counter()
    result = _controller.decide_and_adapt(state)
    latency_ms = (time.perf_counter() - t0) * 1000.0

    mode_note = (
        f"Rotated cowrie.cfg -> {result['hostname']} & restarted Docker container"
        if result["executed"]
        else f"Selected RL policy (cooldown={result['cooldown_remaining']}s)"
    )
    trace = list(state.get("agent_trace") or [])
    trace.append(
        make_trace_entry(
            agent_id="agent-adaptive-response",
            agent_name="Deception RL Agent",
            summary=f"{result['action']}: {mode_note}.",
            metrics={
                "q_value": result["q_value"],
                "deception_executed": result["executed"],
                "hostname": result["hostname"],
                "ssh_version": result["ssh_version"],
            },
            latency_ms=latency_ms,
        )
    )
    return {
        "deception_action": result["action"],
        "deception_executed": result["executed"],
        "deception_hostname": result["hostname"],
        "deception_ssh_version": result["ssh_version"],
        "agent_trace": trace,
    }
