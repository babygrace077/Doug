"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type DayPayload = {
  day: string;
  today: string;
  items: { id: string; title: string; done: boolean }[];
  review: { note: string; mood: string | null; submitted_at: string | null } | null;
  previewMessage: string;
};

type Me = { today: string; profile: { display_name: string } };

export default function TodayPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [day, setDay] = useState<DayPayload | null>(null);
  const [note, setNote] = useState("");
  const [mood, setMood] = useState("serein");
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState("");
  const [whatsappNote, setWhatsappNote] = useState("");

  async function load() {
    const profile = await api<Me>("/api/me");
    setMe(profile);
    const data = await api<DayPayload>(`/api/days/${profile.today}`);
    setDay(data);
    setNote(data.review?.note ?? "");
    const preview = await api<{ message: string; whatsapp: { configured: boolean } }>("/api/whatsapp/preview");
    const checkin = await api<{ status: string }>("/api/whatsapp/checkin", { method: "POST" });
    if (checkin.status === "sent") {
      setWhatsappNote("Le message WhatsApp de ce soir est parti.");
    } else if (preview.whatsapp.configured && checkin.status === "not_due") {
      setWhatsappNote("Le message WhatsApp partira à l'heure choisie, si l'application est ouverte.");
    } else if (checkin.status === "already") {
      setWhatsappNote("Le message WhatsApp de ce soir est déjà parti.");
    } else {
      setWhatsappNote("WhatsApp n'est pas encore branché. Le bilan se fait ici, à la main.");
    }
  }

  useEffect(() => {
    load().catch((err: Error) => setStatus(err.message));
  }, []);

  async function toggle(id: string, done: boolean) {
    if (!me) return;
    await api(`/api/days/${me.today}/items/${id}`, { method: "PATCH", body: JSON.stringify({ done: !done }) });
    await load();
  }

  async function addItem() {
    if (!me || draft.trim().length < 2) return;
    await api(`/api/days/${me.today}/items`, { method: "POST", body: JSON.stringify({ title: draft.trim() }) });
    setDraft("");
    await load();
  }

  async function submit() {
    if (!me) return;
    await api(`/api/days/${me.today}/review`, { method: "POST", body: JSON.stringify({ note, mood }) });
    setStatus("Bilan enregistré.");
    await load();
  }

  if (!day || !me) {
    return <main className="page muted">Chargement de ta journée…</main>;
  }

  const done = day.items.filter((i) => i.done).length;

  return (
    <main className="page stack">
      <section>
        <p className="small muted" style={{ margin: 0 }}>Aujourd&apos;hui</p>
        <h1 style={{ margin: "4px 0 8px", fontSize: 30 }}>Faire le point</h1>
        <p className="muted" style={{ margin: 0 }}>
          {done} / {day.items.length} objectifs du jour. Les objectifs viennent de tes visions et de tes périodes.
        </p>
      </section>

      <section className="card stack">
        {day.items.length === 0 ? (
          <p className="muted">Aucun objectif pour aujourd&apos;hui. Ajoute-en un, ou pose d&apos;abord une vision dans tes espaces.</p>
        ) : (
          day.items.map((item) => (
            <button
              key={item.id}
              className="row"
              onClick={() => toggle(item.id, item.done)}
              style={{ background: "transparent", border: 0, textAlign: "left", padding: 0 }}
            >
              <span className={`check ${item.done ? "on" : ""}`}>{item.done ? "✓" : ""}</span>
              <span style={{ textDecoration: item.done ? "line-through" : "none" }}>{item.title}</span>
            </button>
          ))
        )}
        <div className="row">
          <input className="field" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ajouter un objectif du jour" />
          <button className="btn" onClick={addItem}>OK</button>
        </div>
      </section>

      <section className="card stack">
        <h2 style={{ margin: 0, fontSize: 22 }}>Bilan du soir</h2>
        <p className="small muted" style={{ margin: 0 }}>{whatsappNote}</p>
        <div className="row" style={{ flexWrap: "wrap" }}>
          {["serein", "fatigué", "reconnaissant", "dispersé"].map((value) => (
            <button
              key={value}
              className={`btn ${mood === value ? "" : "secondary"}`}
              style={{ minHeight: 40 }}
              onClick={() => setMood(value)}
            >
              {value}
            </button>
          ))}
        </div>
        <textarea className="field" rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Comment s'est passée ta journée ?" />
        <button className="btn clay" onClick={submit}>Enregistrer mon bilan</button>
        {day.review?.submitted_at ? <p className="small muted">Déjà noté aujourd&apos;hui. Tu peux le reprendre.</p> : null}
        {status ? <p className="small">{status}</p> : null}
      </section>

      <section className="card stack">
        <h2 style={{ margin: 0, fontSize: 20 }}>Message prévu</h2>
        <pre style={{ whiteSpace: "pre-wrap", margin: 0, fontFamily: "inherit" }}>{day.previewMessage}</pre>
        <Link href="/calendrier" className="btn secondary">Revoir un jour passé</Link>
      </section>
    </main>
  );
}
