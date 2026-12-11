"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { won } from "@/lib/utils";

export function PriceChart({ data, color = "#f26f30", height = 200 }: { data: { month: string; price: number }[]; color?: string; height?: number | `${number}%` }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 10, right: 8, left: 8, bottom: 0 }}>
        <defs>
          <linearGradient id="chart-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity={0.3} />
            <stop offset="1" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#f3eeea" />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fill: "#8c8784", fontSize: 12 }} />
        <YAxis
          width={56}
          tickLine={false}
          axisLine={false}
          domain={["auto", "auto"]}
          tick={{ fill: "#8c8784", fontSize: 12 }}
          tickFormatter={(v: number) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}백만` : `${Math.round(v / 1000)}천`)}
        />
        <Tooltip
          formatter={(v) => [won(Number(v)), "매입 단가"]}
          contentStyle={{ borderRadius: 12, border: "1px solid #ece6e1", boxShadow: "0 8px 24px rgb(0 0 0 / .08)" }}
        />
        <Area type="monotone" dataKey="price" stroke={color} strokeWidth={3} fill="url(#chart-area)" dot={{ r: 3, fill: "#fff", strokeWidth: 2 }} activeDot={{ r: 6 }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

/* ---------- 가격 비교 막대그래프 (출시가 · 거래가 · 과거 비딩 · 중고가 · 예상 매입단가) ---------- */
export interface PriceBar {
  label: string;
  price: number;
  color: string;
}

const manwon = (v: number) => `${Math.round(v / 10_000).toLocaleString()}만원`;

export function PriceBarChart({ data, height = 200, target }: { data: PriceBar[]; height?: number | `${number}%`; target?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 22, right: 8, left: 8, bottom: 0 }} barCategoryGap="28%">
        <CartesianGrid vertical={false} stroke="#f3eeea" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} interval={0} tick={{ fill: "#57524f", fontSize: 12, fontWeight: 600 }} />
        <YAxis width={64} tickLine={false} axisLine={false} domain={[0, "auto"]} tick={{ fill: "#8c8784", fontSize: 12 }} tickFormatter={manwon} />
        <Tooltip
          cursor={{ fill: "#f26f30", fillOpacity: 0.06 }}
          formatter={(v) => [won(Number(v)), "가격"]}
          contentStyle={{ borderRadius: 12, border: "1px solid #ece6e1", boxShadow: "0 8px 24px rgb(0 0 0 / .08)" }}
        />
        {/* 예상 매입단가 기준선: 다른 가격과 바로 비교되게 */}
        {target ? <ReferenceLine y={target} stroke="#f26f30" strokeDasharray="5 4" strokeOpacity={0.7} ifOverflow="extendDomain" /> : null}
        <Bar dataKey="price" radius={[10, 10, 4, 4]} maxBarSize={56}>
          {data.map((d) => (
            <Cell key={d.label} fill={d.color} />
          ))}
          <LabelList dataKey="price" position="top" formatter={(v) => manwon(Number(v))} style={{ fill: "#2a2827", fontSize: 12, fontWeight: 700 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
