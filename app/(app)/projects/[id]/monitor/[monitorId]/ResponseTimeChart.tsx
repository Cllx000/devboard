"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface Point {
  t: number; // epoch ms
  ms: number;
  ok: boolean;
}

function fmtTime(t: number) {
  return new Date(t).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ResponseTimeChart({ data }: { data: Point[] }) {
  if (data.length === 0) {
    return (
      <p className="text-sm p-6" style={{ color: "var(--text-muted)" }}>
        Pas encore assez de données sur cette période.
      </p>
    );
  }

  const downs = data.filter((d) => !d.ok);

  return (
    <div style={{ width: "100%", height: 260 }}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -8 }}>
          <defs>
            <linearGradient id="rt" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#a78bfa" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--border-subtle)" vertical={false} />
          <XAxis
            dataKey="t"
            type="number"
            domain={["dataMin", "dataMax"]}
            scale="time"
            tickFormatter={(t) =>
              new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
            }
            stroke="var(--text-muted)"
            fontSize={11}
          />
          <YAxis
            stroke="var(--text-muted)"
            fontSize={11}
            width={48}
            tickFormatter={(v) => `${v}ms`}
          />
          <Tooltip
            contentStyle={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              fontSize: 12,
            }}
            labelFormatter={(t) => fmtTime(t as number)}
            formatter={(v) => [`${v} ms`, "Réponse"]}
          />
          <Area
            type="monotone"
            dataKey="ms"
            stroke="#a78bfa"
            strokeWidth={1.5}
            fill="url(#rt)"
            isAnimationActive={false}
          />
          {downs.map((d, i) => (
            <ReferenceDot key={i} x={d.t} y={d.ms} r={3} fill="#f87171" stroke="none" />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
