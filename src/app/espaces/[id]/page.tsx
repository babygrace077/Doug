"use client";

import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { api, withOwner } from "@/lib/client";

type Goal = {
  id: string;
  title: string;
  kind: string;
  year: number | null;
  start_date: string | null;
  end_date: string | null;
};

function SpaceInner() {
  const params = useParams<{ id: string }>();
  const search = useSearchParams();
  const owner = search.get("pour");
  const [name, setName] = useState("");
  const [vision, setVision] = useState("");
  const [goals, setGoals] = useState<Goal[]>([]);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<"yearly" | "period">("yearly");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [startDate, setStartDate] = useState("2026-08-01");
  const [endDate, setEndDate] = useState("2026-10-31");
  const [status, setStatus] = useState("");

  async function load() {
    const data = await api<{ category: { name: string; vision: string }; goals: Goal[] }>(
      withOwner(`/api/categories/${params.id}`, owner),
    );
    setName(data.category.name);
    setVision(data.category.vision);
    setGoals(data.goals);
  }

  useEffect(() => {
    load().catch((err: Error) => setStatus(err.message));
  }, [params.id, owner]);

  async function saveVision() {
    await api(withOwner(`/api/categories/${params.id}`, owner), {
      method: "PATCH",
      body: JSON.stringify({ vision }),
    });
    setStatus("Vision enregistrée.");
  }

  async function addGoal() {
    await api(withOwner("/api/goals", owner), {
      method: "POST",
      body: JSON.stringify({
        categoryId: params.id,
        title,
        kind,
        year: Number(year),
        startDate,
        endDate,
      }),
    });
    setTitle("");
    await load();
  }

  return (
    <main className="page stack">
      <div>
        <p className="small muted" style={{ margin: 0 }}>{owner ? "Espace du mentoré" : "Espace personnel"}</p>
        <h1 style={{ margin: "4px 0", fontSize: 30 }}>{name || "Espace"}</h1>
      </div>
      <section className="card stack">
        <strong>Vision en une phrase</strong>
        <textarea className="field" rows={3} value={vision} onChange={(e) => setVision(e.target.value)} placeholder="Une phrase qui dit où tu veux aller." />
        <button className="btn" onClick={saveVision}>Enregistrer la vision</button>
      </section>
      <section className="card stack">
        <strong>Objectifs</strong>
        {goals.length === 0 ? <p className="muted">Pas encore d&apos;objectif dans cet espace.</p> : null}
        {goals.map((goal) => (
          <div key={goal.id}>
            <div>{goal.title}</div>
            <div className="small muted">
              {goal.kind === "yearly"
                ? `Année ${goal.year}`
                : `Période ${goal.start_date} → ${goal.end_date}`}
            </div>
          </div>
        ))}
        <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Nouvel objectif" />
        <div className="row">
          <button className={`btn ${kind === "yearly" ? "" : "secondary"}`} onClick={() => setKind("yearly")}>Annuel</button>
          <button className={`btn ${kind === "period" ? "" : "secondary"}`} onClick={() => setKind("period")}>Période</button>
        </div>
        {kind === "yearly" ? (
          <input className="field" value={year} onChange={(e) => setYear(e.target.value)} />
        ) : (
          <div className="stack">
            <input className="field" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            <input className="field" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            <p className="small muted">Exemple : août à octobre, la phase desserts pour apprendre à cuisiner.</p>
          </div>
        )}
        <button className="btn clay" onClick={addGoal}>Ajouter l&apos;objectif</button>
        {status ? <p className="small">{status}</p> : null}
      </section>
    </main>
  );
}

export default function SpacePage() {
  return (
    <Suspense fallback={<main className="page muted">Chargement…</main>}>
      <SpaceInner />
    </Suspense>
  );
}
