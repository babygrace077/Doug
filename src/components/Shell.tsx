"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

type Me = {
  profile: { onboarded_at: string | null; display_name: string };
  person: { name: string };
  localDemo: boolean;
};

const TABS = [
  { href: "/", label: "Jour" },
  { href: "/espaces", label: "Espaces" },
  { href: "/calendrier", label: "Agenda" },
  { href: "/mentor", label: "Mentor" },
  { href: "/moi", label: "Moi" },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Me>("/api/me")
      .then((data) => {
        setMe(data);
        if (!data.profile.onboarded_at && pathname !== "/bienvenue" && pathname !== "/rejoindre") {
          router.replace("/bienvenue");
        }
      })
      .catch((err: Error) => setError(err.message));
  }, [pathname, router]);

  const hideNav = pathname === "/bienvenue";

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="between">
          <div>
            <div className="small muted">Doug</div>
            <div className="display" style={{ fontSize: 22, lineHeight: 1.1 }}>
              {me?.profile.display_name || "Ton rythme"}
            </div>
          </div>
          <Link href="/bilans" className="btn secondary" style={{ minHeight: 40, padding: "0 12px" }}>
            Bilans
          </Link>
        </div>
        {me?.localDemo ? (
          <p className="small muted" style={{ margin: "8px 0 0" }}>
            Aperçu local : le visiteur simulé n&apos;est pas un vrai compte.
          </p>
        ) : null}
        {error ? <p className="small" style={{ color: "#9a3412" }}>{error}</p> : null}
      </header>
      {children}
      {hideNav ? null : (
        <nav className="nav">
          {TABS.map((tab) => {
            const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
            return (
              <Link key={tab.href} href={tab.href} className={active ? "active" : ""}>
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
