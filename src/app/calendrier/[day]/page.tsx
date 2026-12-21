"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type DayPayload = {
  day: string;
  today: string;
  future: boolean;
  writable: boolean;
  items: { id: string; title: string; done: boolean }[];
  review: { note: string; submitted_at: string | null } | null;
};

export default function DayPage() {
  const params = useParams<{ day: string }>();
  const [data, setData] = useState<DayPayload | null>(null);
  const [note, setNote] = useState("");
  const [status, setStatus] = useState("");

  async function load() {
    const payload = await api<DayPayload>(`/api/days/${params.day}`);
    setData(payload);
    setNote(payload.review?.note ?? "");
  }

  useEffect(() => {
    load().catch((err: Error) => setStatus(err.message));
  }, [params.day]);

  async function toggle(id: string, done: boolean) {
    await api(`/api/days/${params.day}/items/${id}`, { method: "PATCH", body: JSON.stringify({ done: !done }) });
    await load();
  }

  async function submit() {
    await api(`/api/days/${params.day}/review`, { method: "POST", body: JSON.stringify({ note }) });
    setStatus("Bilan enregistré.");
    await load();
  }

  if (!data) return <main className="page muted">{status || "Chargement…"}</main>;

  if (data.future) {
    return (
      <main className="page stack">
        <h1 style={{ fontSize: 30 }}>Jour à venir</h1>
        <section className="card">
          <p>Ce jour n&apos;est pas encore arrivé. Tu pourras le remplir le moment venu.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="page stack">
      <h1 style={{ fontSize: 28 }}>{data.day === data.today ? "Aujourd'hui" : data.day}</h1>
      <section className="card stack">
        {data.items.length === 0 ? <p className="muted">Rien n&apos;a été noté ce jour-là.</p> : null}
        {data.items.map((item) => (
          <button
            key={item.id}
            className="row"
            onClick={() => data.writable && toggle(item.id, item.done)}
            style={{ background: "transparent", border: 0, textAlign: "left", padding: 0 }}
          >
            <span className={`check ${item.done ? "on" : ""}`}>{item.done ? "✓" : ""}</span>
            <span>{item.title}</span>
          </button>
        ))}
      </section>
      <section className="card stack">
        <textarea className="field" rows={4} value={note} onChange={(e) => setNote(e.target.value)} />
        <button className="btn clay" onClick={submit} disabled={!data.writable}>Enregistrer le bilan</button>
        {status ? <p className="small">{status}</p> : null}
      </section>
    </main>
  );
}
