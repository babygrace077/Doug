"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { api } from "@/lib/client";

function JoinInner() {
  const search = useSearchParams();
  const router = useRouter();
  const [code, setCode] = useState(search.get("code") ?? "");
  const [status, setStatus] = useState("");

  async function join() {
    try {
      const result = await api<{ mentorName?: string }>("/api/mentor", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      setStatus(result.mentorName ? `Tu es relié à ${result.mentorName}.` : "C'est noté.");
      router.push("/mentor");
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Code introuvable.");
    }
  }

  return (
    <main className="page stack">
      <h1 style={{ fontSize: 32 }}>Rejoindre un mentor</h1>
      <section className="card stack">
        <input className="field" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Code" />
        <button className="btn" onClick={join}>Rejoindre</button>
        {status ? <p>{status}</p> : null}
      </section>
    </main>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={<main className="page">Chargement…</main>}>
      <JoinInner />
    </Suspense>
  );
}
