import type { Bi } from "../types.ts";

/** What the person says the code is for. The law starts here: the code alone never sets any of these. */
export type Trait =
  | "highRisk" // Annex III area, see `annex`
  | "prohibited" // Article 5, see `ban`
  | "interacts" // people talk to it
  | "generates" // its text, images or sound are handed over as such
  | "publishes" // to inform the public
  | "emotion" // emotions or categories read from a body, outside the Article 5 ban
  | "personal" // cannot be done without data about people
  | "sensitive" // special categories
  | "aboutPeople" // the output concerns one given person
  | "decides" // the use is itself a decision, or the mark a decision rests on, about a person
  | "biometric" // Annex III, point 1
  | "profiling" // evaluates personal aspects
  | "workers"
  | "rights" // credit, life or health insurance: Article 27(1)
  | "medical";

export interface Purpose {
  id: string;
  /** Completes « Ce code sert à … ». */
  label: Bi;
  detail: Bi;
  traits: Trait[];
  annex?: string;
  ban?: string;
}

export const PURPOSES: Purpose[] = [
  { id: "spelling", label: { fr: "corriger l'orthographe", en: "fix spelling" }, detail: { fr: "Un texte entre, le même texte corrigé sort.", en: "A text goes in, the same text comes out corrected." }, traits: [] },
  { id: "support", label: { fr: "répondre aux clients", en: "answer customers" }, detail: { fr: "La réponse part vers une personne.", en: "The answer goes to a person." }, traits: ["interacts", "generates", "personal"] },
  { id: "grading", label: { fr: "noter des copies", en: "grade papers" }, detail: { fr: "La note évalue ce qu'un élève a appris.", en: "The mark assesses what a student has learned." }, traits: ["highRisk", "personal", "aboutPeople", "decides"], annex: "AIA-A3-3-b" },
  { id: "cv", label: { fr: "trier des CV", en: "screen CVs" }, detail: { fr: "Le score filtre des candidats à un emploi.", en: "The score filters job applicants." }, traits: ["highRisk", "personal", "aboutPeople", "decides", "profiling"], annex: "AIA-A3-4-a" },
  { id: "emotion", label: { fr: "lire l'émotion d'un salarié", en: "read a worker's emotion" }, detail: { fr: "Sur son visage ou dans sa voix, au travail.", en: "On their face or in their voice, at work." }, traits: ["prohibited", "personal", "sensitive", "aboutPeople", "workers"], ban: "AIA-5-1-f" },
  { id: "search", label: { fr: "chercher dans des documents internes", en: "search internal documents" }, detail: { fr: "Retrouver ou résumer des documents de l'organisation.", en: "Find or summarise the organisation's documents." }, traits: [] },
  { id: "content", label: { fr: "publier des textes ou des images", en: "publish texts or images" }, detail: { fr: "Le contenu produit est montré au public.", en: "What is produced is shown to the public." }, traits: ["generates", "publishes"] },
  { id: "monitoring", label: { fr: "suivre ou évaluer des salariés", en: "monitor or assess workers" }, detail: { fr: "Tâches, performances, promotion ou fin de contrat.", en: "Tasks, performance, promotion or end of contract." }, traits: ["highRisk", "personal", "aboutPeople", "decides", "profiling", "workers"], annex: "AIA-A3-4-b" },
  { id: "credit", label: { fr: "évaluer la solvabilité d'une personne", en: "assess a person's creditworthiness" }, detail: { fr: "Accorder ou refuser un crédit.", en: "Grant or refuse credit." }, traits: ["highRisk", "personal", "aboutPeople", "decides", "profiling", "rights"], annex: "AIA-A3-5-b" },
  { id: "insurance", label: { fr: "tarifer une assurance vie ou santé", en: "price life or health insurance" }, detail: { fr: "Évaluer le risque d'une personne.", en: "Assess a person's risk." }, traits: ["highRisk", "personal", "sensitive", "aboutPeople", "decides", "profiling", "rights"], annex: "AIA-A3-5-c" },
  { id: "identify", label: { fr: "identifier des personnes à distance", en: "identify people at a distance" }, detail: { fr: "Comparer un visage ou une voix à une base de personnes.", en: "Compare a face or a voice with a database of people." }, traits: ["highRisk", "biometric", "personal", "sensitive", "aboutPeople"], annex: "AIA-A3-1-a" },
  { id: "emotion-other", label: { fr: "lire des émotions hors du travail et de l'école", en: "read emotions outside work and school" }, detail: { fr: "Sur un visage ou dans une voix.", en: "On a face or in a voice." }, traits: ["highRisk", "biometric", "emotion", "personal", "sensitive", "aboutPeople"], annex: "AIA-A3-1-c" },
  { id: "health", label: { fr: "aider un soignant", en: "help a clinician" }, detail: { fr: "Lire un dossier, une image ou un résultat médical.", en: "Read a medical record, image or result." }, traits: ["personal", "sensitive", "aboutPeople", "medical"] },
];

/** The five of the wheel, in order. */
export const WHEEL = ["spelling", "support", "grading", "cv", "emotion"] as const;

export function purpose(id: string): Purpose {
  const p = PURPOSES.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown purpose: ${id}`);
  return p;
}
