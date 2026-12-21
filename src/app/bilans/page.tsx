"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Stats = { total: number; done: number; reviews: number; byCategory: { name: string; total: number; done: number }[] };
type Payload = {
  week: Stats;
  month: Stats;
  weekStart: string;
  monthStart: string;
};

function Block({ title, stats, note, onNote, onSave }: { title: string; stats: Stats; note: string; onNote: (v: string) => void; onSave: () => void }) {
  return (
    <section className="card stack">
      <h2 style={{ margin: 0, fontSize: 22 }}>{title}</h2>
      <p className="muted" style={{ margin: 0 }}>
        {stats.done} / {stats.total} objectifs cochés · {stats.reviews} bilans de journée
      </p>
      {stats.byCategory.filter((c) => c.total > 0).map((c) => (
        <div key={c.name} className="between small">
          <span>{c.name}</span>
          <span>{c.done}/{c.total}</span>
        </div>
      ))}
      <textarea className="field" rows={3} value={note} onChange={(e) => onNote(e.target.value)} placeholder="Ce que tu retiens" />
      <button className="btn" onClick={onSave}>Enregistrer</button>
    </section>
  );
}

export default function ReviewsPage() {
  const [data, setData] = useState<Payload | null>(null);
  const [weekNote, setWeekNote] = useState("");
  const [monthNote, setMonthNote] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    api<Payload>("/api/reviews").then(setData).catch((err: Error) => setStatus(err.message));
  }, []);

  async function save(kind: "week" | "month") {
    await api("/api/reviews", { method: "POST", body: JSON.stringify({ kind, note: kind === "week" ? weekNote : monthNote }) });
    setStatus(kind === "week" ? "Bilan de la semaine enregistré." : "Bilan du mois enregistré.");
  }

  if (!data) return <main className="page muted">{status || "Chargement…"}</main>;

  return (
    <main className="page stack">
      <div>
        <p className="small muted" style={{ margin: 0 }}>Recul</p>
        <h1 style={{ margin: "4px 0", fontSize: 30 }}>Bilans</h1>
        <p className="muted">La semaine commence le {data.weekStart}. Le mois, le {data.monthStart}.</p>
      </div>
      <Block title="Cette semaine" stats={data.week} note={weekNote} onNote={setWeekNote} onSave={() => save("week")} />
      <Block title="Ce mois" stats={data.month} note={monthNote} onNote={setMonthNote} onSave={() => save("month")} />
      {status ? <p className="small">{status}</p> : null}
    </main>
  );
}
