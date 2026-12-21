"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Category = { id: string; name: string; color: string; vision: string };

export default function SpacesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const data = await api<{ categories: Category[] }>("/api/categories");
    setCategories(data.categories);
  }

  useEffect(() => {
    load().catch((err: Error) => setError(err.message));
  }, []);

  async function create() {
    try {
      await api("/api/categories", { method: "POST", body: JSON.stringify({ name }) });
      setName("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de créer.");
    }
  }

  return (
    <main className="page stack">
      <div>
        <p className="small muted" style={{ margin: 0 }}>Espaces personnels</p>
        <h1 style={{ margin: "4px 0", fontSize: 30 }}>Tes catégories</h1>
        <p className="muted">Chaque espace a une vision en une phrase, puis tes objectifs.</p>
      </div>
      {categories.map((category) => (
        <Link key={category.id} href={`/espaces/${category.id}`} className="card" style={{ textDecoration: "none", color: "inherit" }}>
          <div className="row">
            <span style={{ width: 12, height: 36, borderRadius: 99, background: category.color }} />
            <div>
              <strong>{category.name}</strong>
              <div className="small muted">{category.vision || "Écrire la vision de cet espace"}</div>
            </div>
          </div>
        </Link>
      ))}
      <section className="card stack">
        <strong>Nouvelle catégorie</strong>
        <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. Cuisine, études…" />
        <button className="btn" onClick={create}>Créer l&apos;espace</button>
        {error ? <p className="small">{error}</p> : null}
      </section>
    </main>
  );
}
