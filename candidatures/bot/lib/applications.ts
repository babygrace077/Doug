/** Shared application types and kv helpers. Object literals / type aliases only. */

export type ApplicationGroup = "Enregistrées" | "Afrique";

export type ApplicationStatus =
  | "envoyée"
  | "Prête, à valider"
  | "En préparation"
  | "abandonnée"
  | string;

export type ProcedureKind = "email" | "portal" | "linkedin" | "unknown";

export type Application = {
  id: string;
  n: string;
  poste: string;
  entreprise: string;
  lieu: string;
  linkedInJobId: string;
  limite: string;
  statut: ApplicationStatus;
  /** True once the candidature left (checkbox on the canvas). */
  postule: boolean;
  groupe: ApplicationGroup;
  procedureKind: ProcedureKind;
  /** Mailto or form URL when known; otherwise LinkedIn job URL. */
  applyTarget: string;
  procedureNotes: string;
  relance?: string;
  packet?: ApplicationPacket | null;
  lastSend?: SendRecord | null;
};

export type ApplicationPacket = {
  preparedAt: string;
  subject: string;
  body: string;
  attachmentHints: string[];
  steps: string[];
  procedureKind: ProcedureKind;
  applyTarget: string;
};

export type SendRecord = {
  at: string;
  mode: "webhook" | "manual_portal" | "manual_email" | "recorded";
  detail: string;
  approved: boolean;
};

export type ApplicationsStore = {
  seededAt: string;
  items: Application[];
};

export const KV_KEY = "applications";

export function linkedInUrl(jobId: string): string {
  return `https://www.linkedin.com/jobs/view/${jobId}/`;
}

export function isOpen(app: Application): boolean {
  if (app.postule) return false;
  const s = app.statut.toLowerCase();
  if (s.startsWith("abandon")) return false;
  return true;
}

export function findById(items: Application[], id: string): Application | undefined {
  const needle = id.trim().toLowerCase();
  return items.find(
    (a) =>
      a.id.toLowerCase() === needle ||
      a.n.toLowerCase() === needle ||
      a.linkedInJobId === id.trim(),
  );
}

type Kv = {
  get(key: string): Promise<unknown>;
  put(key: string, value: unknown): Promise<void>;
};

export async function loadStore(kv: Kv): Promise<ApplicationsStore> {
  const raw = await kv.get(KV_KEY);
  if (raw && typeof raw === "object" && raw !== null && "items" in (raw as object)) {
    return raw as ApplicationsStore;
  }
  const seeded = seedStore();
  await kv.put(KV_KEY, seeded);
  return seeded;
}

export async function saveStore(kv: Kv, store: ApplicationsStore): Promise<void> {
  await kv.put(KV_KEY, store);
}

function base(
  partial: Omit<Application, "procedureKind" | "applyTarget" | "procedureNotes" | "packet" | "lastSend"> &
    Partial<Pick<Application, "procedureKind" | "applyTarget" | "procedureNotes" | "relance">>,
): Application {
  const applyTarget = partial.applyTarget ?? linkedInUrl(partial.linkedInJobId);
  return {
    ...partial,
    procedureKind: partial.procedureKind ?? "linkedin",
    applyTarget,
    procedureNotes:
      partial.procedureNotes ??
      "Suivre la procédure indiquée sur la fiche LinkedIn (Easy Apply ou formulaire employeur).",
    packet: null,
    lastSend: null,
  };
}

/** Snapshot from canvas « Suivi des candidatures de Grace » (18/12/2026). */
export function seedStore(): ApplicationsStore {
  const items: Application[] = [
    base({
      id: "03",
      n: "03",
      poste: "Mission Bilan de Compétence 2027 (profil Data Analyst)",
      entreprise: "AFEC Cameroun",
      lieu: "Cameroun",
      linkedInJobId: "4501188269",
      limite: "28/12/2026",
      statut: "envoyée",
      postule: true,
      groupe: "Enregistrées",
    }),
    base({
      id: "08",
      n: "08",
      poste: "IT talent pool",
      entreprise: "Beneva",
      lieu: "Canada",
      linkedInJobId: "4207339782",
      limite: "04/01/2027",
      statut: "Prête, à valider",
      postule: false,
      groupe: "Enregistrées",
    }),
    base({
      id: "01",
      n: "01",
      poste: "IRATA Rope Access",
      entreprise: "Glink",
      lieu: "Doha",
      linkedInJobId: "4503046982",
      limite: "—",
      statut: "envoyée",
      postule: true,
      groupe: "Enregistrées",
    }),
    base({
      id: "02",
      n: "02",
      poste: "IT Helpdesk Support Specialist",
      entreprise: "Catalyx",
      lieu: "Dublin",
      linkedInJobId: "4500773372",
      limite: "—",
      statut: "envoyée (18/12/2026, relance 08/01/2027)",
      postule: true,
      groupe: "Enregistrées",
      relance: "08/01/2027",
    }),
    base({
      id: "04",
      n: "04",
      poste: "French Data Annotator",
      entreprise: "Perit AI",
      lieu: "À distance",
      linkedInJobId: "4502140167",
      limite: "—",
      statut: "Prête, à valider",
      postule: false,
      groupe: "Enregistrées",
    }),
    base({
      id: "05",
      n: "05",
      poste: "Programme Jeunes Diplômés 2027",
      entreprise: "Schneider Electric",
      lieu: "Cameroun",
      linkedInJobId: "4501803959",
      limite: "—",
      statut: "Prête, à valider",
      postule: false,
      groupe: "Enregistrées",
    }),
    base({
      id: "06",
      n: "06",
      poste: "Bilingual L2 IT Technician",
      entreprise: "Jobgether",
      lieu: "À distance",
      linkedInJobId: "4500155218",
      limite: "—",
      statut: "Prête, à valider",
      postule: false,
      groupe: "Enregistrées",
    }),
    base({
      id: "07",
      n: "07",
      poste: "Technical Support Engineer",
      entreprise: "Nexcess",
      lieu: "Bratislava",
      linkedInJobId: "4449875003",
      limite: "—",
      statut: "envoyée (18/12/2026, relance 08/01/2027)",
      postule: true,
      groupe: "Enregistrées",
      relance: "08/01/2027",
    }),
    base({
      id: "09",
      n: "09",
      poste: "Agent de Liaison Temporaire",
      entreprise: "Jhpiego",
      lieu: "Garoua",
      linkedInJobId: "4441484376",
      limite: "—",
      statut: "Prête, à valider (peut-être close)",
      postule: false,
      groupe: "Enregistrées",
    }),
    base({
      id: "10",
      n: "10",
      poste: "Talent Scientist – Graduate Lead",
      entreprise: "Canonical",
      lieu: "À distance",
      linkedInJobId: "4294341861",
      limite: "—",
      statut: "abandonnée",
      postule: false,
      groupe: "Enregistrées",
    }),
    base({
      id: "11",
      n: "11",
      poste: "Talent Partner",
      entreprise: "TechTree",
      lieu: "À distance",
      linkedInJobId: "4405694758",
      limite: "—",
      statut: "abandonnée",
      postule: false,
      groupe: "Enregistrées",
    }),
    base({
      id: "12",
      n: "12",
      poste: "Third Mate",
      entreprise: "Allseas",
      lieu: "International",
      linkedInJobId: "4394773437",
      limite: "—",
      statut: "abandonnée",
      postule: false,
      groupe: "Enregistrées",
    }),
    base({
      id: "13",
      n: "13",
      poste: "AI BPR Consultant",
      entreprise: "PKSHA",
      lieu: "Tokyo",
      linkedInJobId: "4357703113",
      limite: "—",
      statut: "abandonnée",
      postule: false,
      groupe: "Enregistrées",
    }),
    base({
      id: "A1",
      n: "A1",
      poste: "IT Operations Officer NOA",
      entreprise: "WFP (PAM)",
      lieu: "Maiduguri, Nigeria",
      linkedInJobId: "4502216483",
      limite: "27/12/2026",
      statut: "En préparation",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A2",
      n: "A2",
      poste: "IT Operations Engineer",
      entreprise: "Xftech",
      lieu: "Lagos",
      linkedInJobId: "4495802390",
      limite: "—",
      statut: "envoyée (16/12/2026, relance 06/01/2027)",
      postule: true,
      groupe: "Afrique",
      relance: "06/01/2027",
    }),
    base({
      id: "A3",
      n: "A3",
      poste: "Field Support Engineer",
      entreprise: "Dangote",
      lieu: "Lagos",
      linkedInJobId: "4494244473",
      limite: "—",
      statut: "envoyée (18/12/2026, relance 08/01/2027)",
      postule: true,
      groupe: "Afrique",
      relance: "08/01/2027",
    }),
    base({
      id: "A4",
      n: "A4",
      poste: "IT Support Engineer",
      entreprise: "Brilliant Computers",
      lieu: "Lagos",
      linkedInJobId: "4497313477",
      limite: "—",
      statut: "envoyée (17/12/2026, relance 07/01/2027)",
      postule: true,
      groupe: "Afrique",
      relance: "07/01/2027",
    }),
    base({
      id: "A5",
      n: "A5",
      poste: "Field Service Technician",
      entreprise: "SICPA",
      lieu: "Yaoundé (aussi Douala, Bafoussam, Garoua)",
      linkedInJobId: "4498119670",
      limite: "—",
      statut: "envoyée (17/12/2026, relance 07/01/2027)",
      postule: true,
      groupe: "Afrique",
      relance: "07/01/2027",
    }),
    base({
      id: "A6",
      n: "A6",
      poste: "Conseiller technique",
      entreprise: "Intelcia",
      lieu: "Douala",
      linkedInJobId: "4495317377",
      limite: "—",
      statut: "abandonnée",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A7",
      n: "A7",
      poste: "Cyber Security Analyst",
      entreprise: "Britam",
      lieu: "Nairobi",
      linkedInJobId: "4502704663",
      limite: "—",
      statut: "abandonnée",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A8",
      n: "A8",
      poste: "Cloud Support Associate Internship",
      entreprise: "AWS",
      lieu: "Nairobi",
      linkedInJobId: "4474798571",
      limite: "—",
      statut: "En préparation",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A9",
      n: "A9",
      poste: "NPO Engineer",
      entreprise: "Nokia",
      lieu: "Kenya",
      linkedInJobId: "4496102227",
      limite: "—",
      statut: "En préparation",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A10",
      n: "A10",
      poste: "IT Support Engineer",
      entreprise: "Zipline",
      lieu: "Abidjan",
      linkedInJobId: "4492024306",
      limite: "—",
      statut: "envoyée (17/12/2026, relance 07/01/2027)",
      postule: true,
      groupe: "Afrique",
      relance: "07/01/2027",
    }),
    base({
      id: "A11",
      n: "A11",
      poste: "SAP IT Support",
      entreprise: "Olam Agri",
      lieu: "Abidjan",
      linkedInJobId: "4500701558",
      limite: "—",
      statut: "En préparation",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A12",
      n: "A12",
      poste: "Technicien Réseaux et Télécom",
      entreprise: "Africa Global Logistics",
      lieu: "Libreville",
      linkedInJobId: "4493806635",
      limite: "—",
      statut: "En préparation",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A13",
      n: "A13",
      poste: "Ingénieur en informatique",
      entreprise: "Cotexa",
      lieu: "Libreville",
      linkedInJobId: "4503062237",
      limite: "—",
      statut: "En préparation",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A14",
      n: "A14",
      poste: "Administrateur Nouvelles Technologies",
      entreprise: "Neemba Group",
      lieu: "Dakar",
      linkedInJobId: "4503213318",
      limite: "—",
      statut: "envoyée (16/12/2026, relance 06/01/2027)",
      postule: true,
      groupe: "Afrique",
      relance: "06/01/2027",
    }),
    base({
      id: "A15",
      n: "A15",
      poste: "Technical Support Engineer",
      entreprise: "Whale Cloud",
      lieu: "Dakar",
      linkedInJobId: "4501471993",
      limite: "—",
      statut: "envoyée (16/12/2026, relance 06/01/2027)",
      postule: true,
      groupe: "Afrique",
      relance: "06/01/2027",
    }),
    base({
      id: "A16",
      n: "A16",
      poste: "SOC Analyste N1",
      entreprise: "Devoteam",
      lieu: "Rabat",
      linkedInJobId: "4494910811",
      limite: "—",
      statut: "En préparation",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A17",
      n: "A17",
      poste: "Analyste SOC Niveau 1",
      entreprise: "Deloitte",
      lieu: "Casablanca",
      linkedInJobId: "4480235512",
      limite: "—",
      statut: "En préparation",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A18",
      n: "A18",
      poste: "Ingénieur réseau & sécurité",
      entreprise: "Sofrecom",
      lieu: "Rabat",
      linkedInJobId: "4499858456",
      limite: "—",
      statut: "En préparation",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A19",
      n: "A19",
      poste: "Network & System Administrator",
      entreprise: "Intelcia",
      lieu: "Casablanca",
      linkedInJobId: "4495302938",
      limite: "—",
      statut: "En préparation",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A20",
      n: "A20",
      poste: "Ingénieur Cloud DevOps – Réseau & Support N1",
      entreprise: "Ingeline",
      lieu: "Tunis",
      linkedInJobId: "4496725155",
      limite: "—",
      statut: "En préparation",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A21",
      n: "A21",
      poste: "Service desk Analyst FR/EN",
      entreprise: "Everience",
      lieu: "Tunis",
      linkedInJobId: "4495316151",
      limite: "—",
      statut: "En préparation",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A22",
      n: "A22",
      poste: "IT Service Desk Agent (FR)",
      entreprise: "Accenture",
      lieu: "Ébène, Maurice",
      linkedInJobId: "4496645383",
      limite: "—",
      statut: "En préparation",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A23",
      n: "A23",
      poste: "Junior IT Support",
      entreprise: "BDO Solutions",
      lieu: "Moka, Maurice",
      linkedInJobId: "4490840552",
      limite: "—",
      statut: "En préparation",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A24",
      n: "A24",
      poste: "Customer Security Operation",
      entreprise: "Orange Business",
      lieu: "Ébène, Maurice",
      linkedInJobId: "4498604504",
      limite: "—",
      statut: "En préparation",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A25",
      n: "A25",
      poste: "L1 Network and Security Engineer",
      entreprise: "Orange Business",
      lieu: "Le Caire",
      linkedInJobId: "4498414867",
      limite: "—",
      statut: "En préparation",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A26",
      n: "A26",
      poste: "Systems, Network & Cybersecurity Administrator",
      entreprise: "GI Expertise",
      lieu: "Conakry",
      linkedInJobId: "4497288508",
      limite: "—",
      statut: "En préparation",
      postule: false,
      groupe: "Afrique",
    }),
    base({
      id: "A27",
      n: "A27",
      poste: "Learner Network Security Engineer",
      entreprise: "NTT DATA",
      lieu: "Dar es-Salaam",
      linkedInJobId: "4497977046",
      limite: "—",
      statut: "En préparation",
      postule: false,
      groupe: "Afrique",
    }),
  ];

  return {
    seededAt: "2026-12-18T08:47:00+01:00",
    items,
  };
}
