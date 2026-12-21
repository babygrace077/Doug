"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api, withOwner } from "@/lib/client";

type Category = { id: string; name: string; vision: string };

export default function MenteePage() {
  const params = useParams<{ id: string }>();
  const owner = decodeURIComponent(params.id);
  const [categories, setCategories] = useState<Category[]>([]);
  const [today, setToday] = useState("");
  const [blocked, setBlocked] = useState("");
  const [name, setName] = useState("");

  useEffect(() => {
    api<{ categories: Category[] }>(withOwner("/api/categories", owner))
      .then((data) => setCategories(data.categories))
      .catch((err: Error) => setBlocked(err.message));
    api<{ today: string; profile: { display_name: string } }>("/api/me").then((me) => {
      setToday(me.today);
    });
    api<{ mentees: { mentee_sub: string; display_name: string }[] }>("/api/mentor").then((data) => {
      const found = data.mentees.find((m) => m.mentee_sub === owner);
      if (found) setName(found.display_name);
    });
  }, [owner]);

  async function trySubmitReview() {
    if (!today) return;
    try {
      await api(withOwner(`/api/days/${today}/review`, owner), {
        method: "POST",
        body: JSON.stringify({ note: "tentative mentor" }),
      });
      setBlocked("Le serveur a accepté le bilan, ce qui ne devrait pas arriver.");
    } catch (err) {
      setBlocked(err instanceof Error ? err.message : "Refusé.");
    }
  }

  return (
    <main className="page stack">
      <div>
        <p className="small muted" style={{ margin: 0 }}>Espace mentoré</p>
        <h1 style={{ margin: "4px 0", fontSize: 30 }}>{name || "Mentoré"}</h1>
        <p className="muted">Tu peux lire et écrire la vision et les objectifs. Tu ne valides pas le bilan du jour.</p>
      </div>
      {categories.map((category) => (
        <Link
          key={category.id}
          href={`/espaces/${category.id}?pour=${encodeURIComponent(owner)}`}
          className="card"
          style={{ textDecoration: "none", color: "inherit" }}
        >
          <strong>{category.name}</strong>
          <div className="small muted">{category.vision || "Vision à écrire"}</div>
        </Link>
      ))}
      <section className="card stack">
        <strong>Bilan du jour</strong>
        <p className="muted">Ce bilan lui appartient. Tu peux l&apos;accompagner, pas le valider à sa place.</p>
        <button className="btn secondary" onClick={trySubmitReview}>Envoyer son bilan</button>
        {blocked ? <p>{blocked}</p> : null}
      </section>
    </main>
  );
}
