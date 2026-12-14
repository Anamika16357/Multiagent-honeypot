"""FastAPI server + async Cowrie JSON log tailer broadcasting via WebSocket."""

from __future__ import annotations

import asyncio
import json
import os
from contextlib import asynccontextmanager, suppress
from pathlib import Path
from typing import Any

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from agents import get_blocked_ips_snapshot, get_deception_snapshot
from agents.log_analysis_agent import DEFAULT_COWRIE_LOG_PATH, parse_cowrie_line
from orchestrator import run_pipeline, store
from state import utc_iso_now

POLL_INTERVAL_SEC = float(os.getenv("COWRIE_TAIL_POLL_SEC", "0.4"))


class ConnectionManager:
    """Tracks connected WebSocket clients for ws://localhost:8000/ws/live-attacks."""

    def __init__(self) -> None:
        self._clients: set[WebSocket] = set()
        self._lock = asyncio.Lock()

    async def connect(self, ws: WebSocket) -> None:
        await ws.accept()
        async with self._lock:
            self._clients.add(ws)

    async def disconnect(self, ws: WebSocket) -> None:
        async with self._lock:
            self._clients.discard(ws)

    async def broadcast(self, payload: dict[str, Any]) -> None:
        text = json.dumps(payload)
        async with self._lock:
            targets = list(self._clients)
        stale: list[WebSocket] = []
        for ws in targets:
            try:
                await ws.send_text(text)
            except Exception:
                stale.append(ws)
        if stale:
            async with self._lock:
                for ws in stale:
                    self._clients.discard(ws)


ws_manager = ConnectionManager()


async def tail_cowrie(log_path: Path) -> None:
    """Seek to the end of cowrie.json on startup and broadcast only newly arriving live events."""
    offset = 0
    if log_path.exists():
        with log_path.open("r", encoding="utf-8", errors="replace") as f:
            f.seek(0, os.SEEK_END)
            offset = f.tell()

    while True:
        try:
            if log_path.exists():
                file_size = log_path.stat().st_size
                if file_size < offset:
                    # File was rotated or truncated
                    offset = 0

                if file_size > offset:
                    with log_path.open("r", encoding="utf-8", errors="replace") as f:
                        f.seek(offset)
                        chunk = f.read()
                        offset = f.tell()

                    for line in chunk.splitlines():
                        parsed = parse_cowrie_line(line)
                        if parsed is None:
                            continue
                        enriched = await asyncio.to_thread(run_pipeline, parsed, False)
                        await ws_manager.broadcast(
                            {
                                "type": "attack_event",
                                "event": enriched,
                                "agents": store.get_agents(),
                                "blockedIps": get_blocked_ips_snapshot(),
                                "deception": get_deception_snapshot(),
                            }
                        )
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            # Keep tailer resilient against transient file-lock contention on Windows
            print(f"[cowrie-tailer] warning: {exc}")

        await asyncio.sleep(POLL_INTERVAL_SEC)


tail_cowrie_logs = tail_cowrie


@asynccontextmanager
async def lifespan(_app: FastAPI):
    tail_task = asyncio.create_task(tail_cowrie(DEFAULT_COWRIE_LOG_PATH))
    try:
        yield
    finally:
        tail_task.cancel()
        with suppress(asyncio.CancelledError):
            await tail_task


app = FastAPI(
    title="Spectre Adaptive Threat Matrix Backend",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "*",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class DefenseDecisionBody(BaseModel):
    decision: str


@app.websocket("/ws/live-attacks")
async def live_attacks_websocket(websocket: WebSocket) -> None:
    """Broadcast real-time LangGraph 6-agent attack analyses from Cowrie logs."""
    await ws_manager.connect(websocket)
    try:
        await websocket.send_text(
            json.dumps(
                {
                    "type": "snapshot",
                    "events": store.get_events()[:40],
                    "agents": store.get_agents(),
                    "blockedIps": get_blocked_ips_snapshot(),
                    "deception": get_deception_snapshot(),
                }
            )
        )
        while True:
            # Keep socket alive and answer lightweight client pings
            msg = await websocket.receive_text()
            if msg.strip().lower() == "ping":
                await websocket.send_text(json.dumps({"type": "pong", "timestamp": utc_iso_now()}))
    except WebSocketDisconnect:
        await ws_manager.disconnect(websocket)
    except Exception:
        await ws_manager.disconnect(websocket)


@app.get("/api/v1/honeypot/health")
def health_check() -> dict[str, Any]:
    return {
        "ok": True,
        "service": "Spectre 6-Agent LangGraph Backend",
        "version": "2.0.0",
        "activeNodes": 1,
        "ingestionQueueDepth": 0,
        "lastHeartbeat": utc_iso_now(),
        "logPath": str(DEFAULT_COWRIE_LOG_PATH),
        "logExists": DEFAULT_COWRIE_LOG_PATH.exists(),
    }


@app.get("/api/v1/honeypot/dashboard")
def get_dashboard() -> dict[str, Any]:
    return store.get_dashboard_snapshot()


@app.get("/api/v1/honeypot/events")
def get_events() -> list[dict[str, Any]]:
    return store.get_events()


@app.get("/api/v1/honeypot/agents")
def get_agents() -> list[dict[str, Any]]:
    return store.get_agents()


@app.get("/api/v1/honeypot/attackers")
def get_attackers() -> list[dict[str, Any]]:
    return store.get_attackers()


@app.get("/api/v1/honeypot/defense")
def get_defense() -> dict[str, Any]:
    return store.get_defense_state()


@app.post("/api/v1/honeypot/defense/recommendations/{rec_id}")
def authorize_recommendation(rec_id: str, body: DefenseDecisionBody) -> dict[str, Any]:
    return store.authorize_recommendation(rec_id, body.decision)
