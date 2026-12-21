"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";

type Cal = {
  month: string;
  today: string;
  days: Record<string, { total: number; done: number; reviewed: boolean }>;
};

export default function CalendarPage() {
  const [month, setMonth] = useState("");
  const [data, setData] = useState<Cal | null>(null);

  useEffect(() => {
    api<{ today: string }>("/api/me").then((me) => setMonth(me.today.slice(0, 7)));
  }, []);

  useEffect(() => {
    if (!month) return;
    api<Cal>(`/api/calendar?mois=${month}`).then(setData).catch(() => undefined);
  }, [month]);

  const cells = useMemo(() => {
    if (!month) return [];
    const start = `${month}-01`;
    const first = new Date(`${start}T00:00:00Z`);
    const weekday = (first.getUTCDay() + 6) % 7;
    const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
    const list: ({ day: string; label: number } | null)[] = Array.from({ length: weekday }, () => null);
    for (let d = 1; d <= last; d += 1) {
      list.push({ day: `${month}-${String(d).padStart(2, "0")}`, label: d });
    }
    return list;
  }, [month]);

  function shift(delta: number) {
    const [y, m] = month.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1 + delta, 1));
    setMonth(dt.toISOString().slice(0, 7));
  }

  return (
    <main className="page stack">
      <div className="between">
        <div>
          <p className="small muted" style={{ margin: 0 }}>Calendrier</p>
          <h1 style={{ margin: "4px 0", fontSize: 30 }}>{month}</h1>
        </div>
        <div className="row">
          <button className="btn secondary" onClick={() => shift(-1)}>‹</button>
          <button className="btn secondary" onClick={() => shift(1)}>›</button>
        </div>
      </div>
      <p className="muted">Les jours passés se relisent. Les jours à venir restent fermés.</p>
      <div className="card">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6, textAlign: "center" }}>
          {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
            <div key={`${d}${i}`} className="small muted">{d}</div>
          ))}
          {cells.map((cell, index) => {
            if (!cell) return <div key={`e${index}`} />;
            const future = data ? cell.day > data.today : false;
            const info = data?.days[cell.day];
            const today = data?.today === cell.day;
            const inner = (
              <div
                style={{
                  minHeight: 44,
                  borderRadius: 12,
                  background: today ? "#1d4a3c" : info?.reviewed ? "#dce8df" : "#fff",
                  color: today ? "#fff" : future ? "#9aa39c" : "#1b2420",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  border: "1px solid #ddd3c2",
                  fontWeight: 700,
                }}
              >
                {cell.label}
              </div>
            );
            return (
              <Link key={cell.day} href={`/calendrier/${cell.day}`} style={{ textDecoration: "none" }}>
                {inner}
              </Link>
            );
          })}
        </div>
      </div>
    </main>
  );
}
