"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Me = {
  profile: {
    display_name: string;
    whatsapp_e164: string | null;
    checkin_hour: number;
    checkin_minute: number;
    timezone: string;
    referral_code: string;
    pending_mentor_name: string | null;
  };
  whatsapp: { configured: boolean; missing: string[] };
};

export default function MePage() {
  const [me, setMe] = useState<Me | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [hour, setHour] = useState(21);
  const [minute, setMinute] = useState(0);
  const [timezone, setTimezone] = useState("Africa/Douala");
  const [status, setStatus] = useState("");

  useEffect(() => {
    api<Me>("/api/me").then((data) => {
      setMe(data);
      setName(data.profile.display_name);
      setPhone(data.profile.whatsapp_e164 ?? "");
      setHour(data.profile.checkin_hour);
      setMinute(data.profile.checkin_minute);
      setTimezone(data.profile.timezone);
    });
  }, []);

  async function save() {
    try {
      await api("/api/me", {
        method: "PATCH",
        body: JSON.stringify({ displayName: name, whatsapp: phone, checkinHour: hour, checkinMinute: minute, timezone }),
      });
      setStatus("Réglages enregistrés.");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Impossible d'enregistrer.");
    }
  }

  if (!me) return <main className="page muted">Chargement…</main>;

  return (
    <main className="page stack">
      <h1 style={{ margin: 0, fontSize: 30 }}>Moi</h1>
      <section className="card stack">
        <label>Nom affiché<input className="field" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label>WhatsApp<input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+237…" /></label>
        <div className="row">
          <label>Heure
            <input className="field" type="number" min={0} max={23} value={hour} onChange={(e) => setHour(Number(e.target.value))} />
          </label>
          <label>Minutes
            <input className="field" type="number" min={0} max={59} value={minute} onChange={(e) => setMinute(Number(e.target.value))} />
          </label>
        </div>
        <label>Fuseau
          <input className="field" value={timezone} onChange={(e) => setTimezone(e.target.value)} />
        </label>
        <button className="btn" onClick={save}>Enregistrer</button>
        {status ? <p className="small">{status}</p> : null}
      </section>
      <section className="card stack">
        <strong>WhatsApp</strong>
        {me.whatsapp.configured ? (
          <p>Les identifiants sont présents. Le message partira à l&apos;heure choisie.</p>
        ) : (
          <p className="muted">
            L&apos;envoi réel attend les identifiants officiels. Le bilan manuel reste disponible.
          </p>
        )}
      </section>
      <section className="card">
        <p className="small muted" style={{ marginTop: 0 }}>Code de parrainage</p>
        <strong>{me.profile.referral_code}</strong>
      </section>
    </main>
  );
}
