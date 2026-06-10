// components/debug/WebSocketStatus.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import { useWs } from "@/src/hooks/useWs";
import { useWsStore, type WsLogEntry } from "@/src/stores/ws.store";
import type { WsNamespace, WsConnectionStatus } from "@/src/types/ws.types";

const STATUS_CONFIG: Record<
  WsConnectionStatus,
  { label: string; color: string; dot: string; bg: string }
> = {
  connected: {
    label: "CONNECTÉ",
    color: "#22c55e",
    dot: "#16a34a",
    bg: "rgba(34,197,94,0.08)",
  },
  connecting: {
    label: "CONNEXION",
    color: "#f59e0b",
    dot: "#d97706",
    bg: "rgba(245,158,11,0.08)",
  },
  reconnecting: {
    label: "RECONNEXION",
    color: "#f97316",
    dot: "#ea580c",
    bg: "rgba(249,115,22,0.08)",
  },
  error: {
    label: "ERREUR",
    color: "#ef4444",
    dot: "#dc2626",
    bg: "rgba(239,68,68,0.08)",
  },
  disconnected: {
    label: "DÉCONNECTÉ",
    color: "#6b7280",
    dot: "#4b5563",
    bg: "rgba(107,114,128,0.06)",
  },
};

function StatusDot({ status }: { status: WsConnectionStatus }) {
  const cfg = STATUS_CONFIG[status];
  const isPulsing =
    status === "connected" ||
    status === "connecting" ||
    status === "reconnecting";
  return (
    <span
      style={{
        display: "inline-block",
        width: 8,
        height: 8,
        borderRadius: "50%",
        background: cfg.dot,
        boxShadow: isPulsing ? `0 0 0 2px ${cfg.dot}33` : "none",
        animation: isPulsing ? "pulse 2s infinite" : "none",
        flexShrink: 0,
      }}
    />
  );
}

function ConnectionRow({
  namespace,
  onReconnect,
}: {
  namespace: WsNamespace;
  onReconnect: (ns: WsNamespace) => void;
}) {
  // Un seul appel useWs par composant — pas deux
  const { connectionState, isConnected, emit, on } = useWs(namespace);
  const [lastPong, setLastPong] = useState<string | null>(null);
  const [pinging, setPinging] = useState(false);

  useEffect(() => {
    return on("pong", () => {
      setLastPong(
        new Date().toLocaleTimeString("fr-FR", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
      );
      setPinging(false);
    });
  }, [on]);

  const handlePing = useCallback(() => {
    if (!isConnected) return;
    setPinging(true);
    emit("ping");
    setTimeout(() => setPinging(false), 3000);
  }, [isConnected, emit]);

  if (!connectionState) return null;

  const cfg = STATUS_CONFIG[connectionState.status];
  const shortNs = namespace.replace("/", "");
  const socketShort = connectionState.socketId
    ? `${connectionState.socketId.slice(0, 6)}…`
    : "—";
  const connectedSince = connectionState.connectedAt
    ? connectionState.connectedAt.toLocaleTimeString("fr-FR", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "—";
  const errorDetails =
    connectionState.status === "error" && connectionState.lastError
      ? connectionState.lastError
      : null;

  return (
    <div
      title={errorDetails ?? undefined}
      style={{
        display: "grid",
        gridTemplateColumns: "8px 120px 110px 70px 80px 70px 70px",
        alignItems: "center",
        gap: "0 12px",
        padding: "6px 10px",
        borderRadius: 4,
        background: cfg.bg,
        borderLeft: `2px solid ${cfg.color}`,
        fontFamily: '"JetBrains Mono", "Fira Code", "Courier New", monospace',
        fontSize: 11,
        color: "#cbd5e1",
        transition: "background 0.3s ease",
      }}
    >
      <StatusDot status={connectionState.status} />
      <span style={{ color: "#e2e8f0", fontWeight: 600 }}>{shortNs}</span>
      <span style={{ color: cfg.color, fontSize: 10, letterSpacing: "0.04em" }}>
        {cfg.label}
        {connectionState.reconnectAttempts > 0 &&
          ` ×${connectionState.reconnectAttempts}`}
      </span>
      <span
        style={{
          color: "#fca5a5",
          fontSize: 10,
          maxWidth: 140,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          display: "inline-block",
        }}
      >
        {errorDetails ? `Erreur: ${errorDetails}` : ""}
      </span>
      <span style={{ color: "#64748b", fontSize: 10 }}>{socketShort}</span>
      <span style={{ color: "#64748b", fontSize: 10 }}>{connectedSince}</span>
      <span style={{ color: lastPong ? "#a78bfa" : "#4b5563", fontSize: 10 }}>
        {lastPong ?? "—"}
      </span>
      <div style={{ display: "flex", gap: 4 }}>
        <button
          onClick={handlePing}
          disabled={!isConnected || pinging}
          title="Envoyer un ping"
          style={{
            padding: "2px 6px",
            fontSize: 10,
            background:
              isConnected && !pinging
                ? "rgba(99,102,241,0.15)"
                : "rgba(255,255,255,0.04)",
            color: isConnected && !pinging ? "#818cf8" : "#4b5563",
            border: "1px solid",
            borderColor: isConnected && !pinging ? "#6366f1" : "#374151",
            borderRadius: 3,
            cursor: isConnected && !pinging ? "pointer" : "default",
            transition: "all 0.15s",
            fontFamily: "inherit",
          }}
        >
          {pinging ? "…" : "ping"}
        </button>
        <button
          onClick={() => onReconnect(namespace)}
          title="Forcer une reconnexion"
          style={{
            padding: "2px 6px",
            fontSize: 10,
            background: "rgba(255,255,255,0.04)",
            color: "#6b7280",
            border: "1px solid #374151",
            borderRadius: 3,
            cursor: "pointer",
            transition: "all 0.15s",
            fontFamily: "inherit",
          }}
        >
          ↺
        </button>
      </div>
    </div>
  );
}

function EventLog({ entries }: { entries: WsLogEntry[] }) {
  return (
    <div
      style={{
        height: 160,
        overflowY: "auto",
        fontFamily: '"JetBrains Mono", "Fira Code", monospace',
        fontSize: 10,
        color: "#64748b",
        display: "flex",
        flexDirection: "column-reverse",
        gap: 1,
        padding: "4px 0",
      }}
    >
      {entries.length === 0 && (
        <span style={{ color: "#374151", padding: "4px 8px" }}>
          Aucun événement reçu…
        </span>
      )}
      {entries.map((entry) => (
        <div
          key={entry.id}
          style={{
            display: "grid",
            gridTemplateColumns: "65px 100px 1fr",
            gap: "0 8px",
            padding: "1px 8px",
            borderRadius: 2,
          }}
        >
          <span style={{ color: "#374151" }}>
            {entry.timestamp.toLocaleTimeString("fr-FR", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })}
          </span>
          <span style={{ color: "#6d28d9" }}>
            {entry.namespace.replace("/", "")}
          </span>
          <span style={{ color: "#94a3b8" }}>{entry.event}</span>
        </div>
      ))}
    </div>
  );
}

interface WebSocketStatusProps {
  showEventLog?: boolean;
  compact?: boolean;
}

export function WebSocketStatus({
  showEventLog = true,
  compact = false,
}: WebSocketStatusProps) {
  const connections = useWsStore((s) => s.connections);
  const eventLog = useWsStore((s) => s.eventLog);
  // Afficher les namespaces dès que les publics sont ouverts, pas seulement après auth
  const publicInitialized = useWsStore((s) => s.publicInitialized);
  const initialized = useWsStore((s) => s.initialized);
  const role = useWsStore((s) => s.role);
  const reconnectNamespace = useWsStore((s) => s.reconnectNamespace);
  const getOverallStatus = useWsStore((s) => s.getOverallStatus);

  const [showLog, setShowLog] = useState(showEventLog);

  // Re-render chaque seconde pour les "connected since"
  const [, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 1000);
    return () => clearInterval(t);
  }, []);

  const namespaces = Array.from(connections.keys()).sort();
  const connectedCount = namespaces.filter(
    (ns) => connections.get(ns)?.status === "connected",
  ).length;

  // Statut global : dès que au moins les publics sont là
  const isAnyReady = publicInitialized || initialized;
  const overallStatus = isAnyReady ? getOverallStatus() : "disconnected";
  const overallCfg = STATUS_CONFIG[overallStatus];

  if (compact) {
    return (
      <>
        <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }`}</style>
        <div
          title={`${connectedCount}/${namespaces.length} namespaces connectés`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "4px 10px",
            borderRadius: 20,
            background: overallCfg.bg,
            border: `1px solid ${overallCfg.color}44`,
            fontFamily: '"JetBrains Mono", monospace',
            fontSize: 11,
            color: overallCfg.color,
            cursor: "default",
            userSelect: "none",
          }}
        >
          <StatusDot status={overallStatus} />
          WS {connectedCount}/{namespaces.length}
        </div>
      </>
    );
  }

  return (
    <>
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; box-shadow: 0 0 0 2px var(--dot-color, #22c55e33); }
          50% { opacity: 0.7; box-shadow: 0 0 0 4px var(--dot-color, #22c55e11); }
        }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 2px; }
      `}</style>

      <div
        style={{
          background: "#0b0f1a",
          border: "1px solid #1e293b",
          borderRadius: 8,
          overflow: "hidden",
          fontFamily: '"JetBrains Mono", "Fira Code", monospace',
          minWidth: 580,
          maxWidth: 780,
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "10px 14px",
            borderBottom: "1px solid #1e293b",
            background: "#080c15",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <StatusDot status={overallStatus} />
            <span
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: "#e2e8f0",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              WebSocket Monitor
            </span>
            {/* Badge rôle ou "public" si pas encore authentifié */}
            <span
              style={{
                fontSize: 10,
                color: role ? "#6366f1" : "#64748b",
                background: role
                  ? "rgba(99,102,241,0.12)"
                  : "rgba(100,116,139,0.12)",
                padding: "1px 6px",
                borderRadius: 3,
                border: `1px solid ${role ? "rgba(99,102,241,0.25)" : "rgba(100,116,139,0.25)"}`,
              }}
            >
              {role ?? "anonymous"}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 10, color: "#334155" }}>
              {connectedCount}/{namespaces.length} ns
            </span>
            <span
              style={{
                fontSize: 10,
                color: overallCfg.color,
                background: overallCfg.bg,
                padding: "1px 6px",
                borderRadius: 3,
                border: `1px solid ${overallCfg.color}44`,
              }}
            >
              {overallCfg.label}
            </span>
          </div>
        </div>

        {/* Column headers */}
        {namespaces.length > 0 && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "8px 120px 110px 70px 80px 70px 70px",
              gap: "0 12px",
              padding: "5px 10px",
              fontSize: 9,
              color: "#334155",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              borderBottom: "1px solid #0f172a",
            }}
          >
            <span />
            <span>Namespace</span>
            <span>Status</span>
            <span>Socket ID</span>
            <span>Since</span>
            <span>Last pong</span>
            <span>Actions</span>
          </div>
        )}

        {/* Rows */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 2,
            padding: "6px 8px",
          }}
        >
          {!isAnyReady ? (
            <div
              style={{
                padding: "20px",
                textAlign: "center",
                color: "#334155",
                fontSize: 11,
              }}
            >
              Initialisation des WebSockets…
            </div>
          ) : namespaces.length === 0 ? (
            <div
              style={{
                padding: "20px",
                textAlign: "center",
                color: "#334155",
                fontSize: 11,
              }}
            >
              Aucun namespace actif
            </div>
          ) : (
            namespaces.map((ns) => (
              <ConnectionRow
                key={ns}
                namespace={ns}
                onReconnect={reconnectNamespace}
              />
            ))
          )}
        </div>

        {/* Event log — visible dès que des sockets existent */}
        {isAnyReady && (
          <>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "6px 12px",
                borderTop: "1px solid #0f172a",
                cursor: "pointer",
              }}
              onClick={() => setShowLog((v) => !v)}
            >
              <span
                style={{
                  fontSize: 10,
                  color: "#334155",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                }}
              >
                Event Log
              </span>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span
                  style={{
                    fontSize: 9,
                    background: "rgba(109,40,217,0.15)",
                    color: "#8b5cf6",
                    padding: "1px 5px",
                    borderRadius: 2,
                    border: "1px solid rgba(109,40,217,0.25)",
                  }}
                >
                  {eventLog.length}
                </span>
                <span style={{ fontSize: 10, color: "#334155" }}>
                  {showLog ? "▲" : "▼"}
                </span>
              </div>
            </div>
            {showLog && (
              <div
                style={{
                  borderTop: "1px solid #0f172a",
                  background: "#060a12",
                }}
              >
                <EventLog entries={eventLog} />
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}

export default WebSocketStatus;
