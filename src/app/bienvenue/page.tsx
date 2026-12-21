"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

export default function WelcomePage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [mentorName, setMentorName] = useState("");
  const [code, setCode] = useState("");
  const [phone, setPhone] = useState("");
  const [hour, setHour] = useState(21);
  const [status, setStatus] = useState("");

  useEffect(() => {
    api<{ profile: { display_name: string } }>("/api/me").then((me) => setName(me.profile.display_name)).catch(() => undefined);
  }, []);

  async function finish() {
    try {
      await api("/api/me", {
        method: "PATCH",
        body: JSON.stringify({
          displayName: name,
          whatsapp: phone,
          checkinHour: hour,
          checkinMinute: 0,
          pendingMentorName: mentorName,
          onboarded: true,
        }),
      });
      if (code.trim() || mentorName.trim()) {
        await api("/api/mentor", { method: "POST", body: JSON.stringify({ code, mentorName }) });
      }
      router.replace("/");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Impossible de continuer.");
    }
  }

  return (
    <main className="page stack">
      <h1 style={{ fontSize: 34, marginBottom: 0 }}>Bienvenue dans Doug</h1>
      <p className="muted">Des espaces pour ta vision, des objectifs pour l&apos;année et pour une période, puis un bilan chaque jour.</p>
      <section className="card stack">
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ton prénom" />
        <input className="field" value={mentorName} onChange={(e) => setMentorName(e.target.value)} placeholder="Nom du mentor (facultatif)" />
        <input className="field" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code de parrainage (facultatif)" />
        <input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="WhatsApp, ex. +237…" />
        <label className="small">Heure du bilan
          <input className="field" type="number" min={0} max={23} value={hour} onChange={(e) => setHour(Number(e.target.value))} />
        </label>
        <button className="btn clay" onClick={finish}>Entrer dans mes espaces</button>
        {status ? <p className="small">{status}</p> : null}
      </section>
    </main>
  );
}
