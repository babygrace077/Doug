"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type MentorPayload = {
  referralCode: string;
  pendingMentorName: string | null;
  mentor: { display_name: string; chatUrl: string | null } | null;
  mentees: {
    mentee_sub: string;
    display_name: string;
    chatUrl: string | null;
    callUrl: string | null;
    localDemo: boolean;
  }[];
};

export default function MentorPage() {
  const [data, setData] = useState<MentorPayload | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [status, setStatus] = useState("");

  async function load() {
    setData(await api<MentorPayload>("/api/mentor"));
  }

  useEffect(() => {
    load().catch((err: Error) => setStatus(err.message));
  }, []);

  async function join() {
    try {
      await api("/api/mentor", { method: "POST", body: JSON.stringify({ code, mentorName: name }) });
      setStatus("Mentor enregistré.");
      setCode("");
      setName("");
      await load();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Impossible de rejoindre.");
    }
  }

  if (!data) return <main className="page muted">{status || "Chargement…"}</main>;

  return (
    <main className="page stack">
      <div>
        <p className="small muted" style={{ margin: 0 }}>Accompagnement</p>
        <h1 style={{ margin: "4px 0", fontSize: 30 }}>Mentor et mentorés</h1>
      </div>
      <section className="card stack">
        <strong>Ton mentor</strong>
        {data.mentor ? <p>Tu es accompagné par {data.mentor.display_name}.</p> : <p className="muted">Pas encore de mentor lié.</p>}
        {data.pendingMentorName ? <p className="small">Nom noté en attente : {data.pendingMentorName}</p> : null}
        {data.mentor?.chatUrl ? (
          <a className="btn secondary" href={data.mentor.chatUrl} target="_blank" rel="noreferrer">Écrire sur WhatsApp</a>
        ) : null}
        <input className="field" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code de parrainage" />
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ou le nom du mentor" />
        <button className="btn" onClick={join}>Relier mon mentor</button>
      </section>
      <section className="card stack">
        <strong>Tes mentorés</strong>
        <p className="small muted">Tu peux écrire leur vision et leurs objectifs. Le bilan du jour leur appartient.</p>
        {data.mentees.length === 0 ? <p className="muted">Personne pour le moment.</p> : null}
        {data.mentees.map((mentee) => (
          <div key={mentee.mentee_sub} className="stack">
            <strong>{mentee.display_name}{mentee.localDemo ? " (exemple local)" : ""}</strong>
            <Link className="btn" href={`/mentor/${encodeURIComponent(mentee.mentee_sub)}`}>Ouvrir l&apos;espace</Link>
            <div className="row">
              {mentee.chatUrl ? <a className="btn secondary" href={mentee.chatUrl} target="_blank" rel="noreferrer">Message</a> : null}
              {mentee.callUrl ? <a className="btn secondary" href={mentee.callUrl} target="_blank" rel="noreferrer">Appel ou visio</a> : null}
            </div>
          </div>
        ))}
      </section>
      <section className="card">
        <p className="small muted" style={{ margin: 0 }}>Ton code à partager</p>
        <h2 style={{ margin: "6px 0" }}>{data.referralCode}</h2>
        <p className="small">Lien : /rejoindre?code={data.referralCode}</p>
      </section>
      {status ? <p className="small">{status}</p> : null}
    </main>
  );
}
