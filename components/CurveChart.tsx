"use client";

import React from "react";

interface CurveChartProps {
  planCurve: number[];
  actualPoints: { week: number; percent: number }[];
  terminPoints?: { week: number; percent: number }[];
  height?: number;
}

export default function CurveChart({
  planCurve,
  actualPoints,
  terminPoints = [],
  height = 240,
}: CurveChartProps) {
  const maxWeeks = Math.max(40, planCurve.length, actualPoints.length);
  const width = 900;
  const padL = 48;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const xScale = (w: number) => padL + (w / maxWeeks) * plotW;
  const yScale = (p: number) => padT + plotH - (Math.min(100, Math.max(0, p)) / 100) * plotH;

  const planPolyline =
    planCurve.length > 0
      ? ["0," + yScale(0), ...planCurve.map((val, idx) => `${xScale(idx + 1)},${yScale(val)}`)].join(" ")
      : "";

  const planFixedPolyline =
    planCurve.length > 0
      ? [`${xScale(0)},${yScale(0)}`, ...planCurve.map((val, idx) => `${xScale(idx + 1)},${yScale(val)}`)].join(" ")
      : "";

  const actualPolyline =
    actualPoints.length > 0
      ? [`${xScale(0)},${yScale(0)}`, ...actualPoints.map((pt) => `${xScale(pt.week)},${yScale(pt.percent)}`)].join(" ")
      : `${xScale(0)},${yScale(0)}`;

  const terminPolyline =
    terminPoints.length > 0
      ? [`${xScale(0)},${yScale(0)}`, ...terminPoints.map((pt) => `${xScale(pt.week)},${yScale(pt.percent)}`)].join(" ")
      : "";

  const yTicks = [0, 20, 40, 60, 80, 100];
  const xTicks = [0, 5, 10, 15, 20, 25, 30, 35, 40];

  const latestActual = actualPoints.length > 0 ? actualPoints[actualPoints.length - 1] : { week: 0, percent: 0 };

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
        {yTicks.map((t) => (
          <g key={t}>
            <line
              x1={padL}
              y1={yScale(t)}
              x2={width - padR}
              y2={yScale(t)}
              stroke="#E2E8F0"
              strokeWidth="1"
            />
            <text x={padL - 8} y={yScale(t) + 4} textAnchor="end" fontSize="11" fill="#64748B">
              {t} %
            </text>
          </g>
        ))}

        <line
          x1={padL}
          y1={padT}
          x2={padL}
          y2={height - padB}
          stroke="#94A3B8"
          strokeDasharray="3 3"
          strokeWidth="1"
        />

        {xTicks.map((w) => (
          <text
            key={w}
            x={xScale(w)}
            y={height - 10}
            textAnchor="middle"
            fontSize="11"
            fill="#64748B"
          >
            {w === 0 ? "Mulai" : `M${w}`}
          </text>
        ))}

        {planFixedPolyline && (
          <polyline
            fill="none"
            stroke="#F59E0B"
            strokeWidth="2.5"
            strokeDasharray="6 4"
            points={planFixedPolyline}
          />
        )}

        {terminPolyline && (
          <polyline
            fill="none"
            stroke="#10B981"
            strokeWidth="2"
            points={terminPolyline}
          />
        )}

        <polyline fill="none" stroke="#13294B" strokeWidth="3" points={actualPolyline} />

        <circle
          cx={xScale(latestActual.week)}
          cy={yScale(latestActual.percent)}
          r="4.5"
          fill="#13294B"
        />
        <text
          x={xScale(latestActual.week) + 8}
          y={yScale(latestActual.percent) - 8}
          fontSize="11"
          fontWeight="bold"
          fill="#13294B"
        >
          {latestActual.percent.toFixed(2).replace(".", ",")}%
        </text>
      </svg>

      <div className="flex flex-wrap gap-4 mt-2 text-xs text-slate-600">
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-[#13294B] inline-block" /> Realisasi Fisik
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-amber-500 border-b border-dashed inline-block" /> Rencana (Kurva S)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-emerald-500 inline-block" /> Rencana Pencairan (Termin)
        </span>
      </div>
    </div>
  );
}
