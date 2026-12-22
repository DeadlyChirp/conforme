import type { Bi } from "../types.ts";

/**
 * Word families looked for in what goes into a call: names of variables and fields, text of prompts.
 * A family is a clue, never a conclusion. `hint` names the uses it makes worth asking about.
 */
export interface Topic {
  id: string;
  label: Bi;
  /** Single words, lower case, without accents. Plurals in -s are accepted. */
  words: string[];
  sensitive?: boolean;
  hint?: string[];
}

export const TOPICS: Topic[] = [
  { id: "candidate", label: { fr: "candidatures", en: "job applications" }, words: ["resume", "resumes", "cv", "candidate", "candidat", "candidature", "applicant", "recruiter", "recruteur", "recrutement", "embauche", "hiring", "jobseeker"], hint: ["cv"] },
  { id: "learner", label: { fr: "élèves et copies", en: "learners and papers" }, words: ["student", "eleve", "etudiant", "essay", "copie", "pupil", "homework", "exam", "examen", "learner", "apprenant"], hint: ["grading"] },
  { id: "worker", label: { fr: "salariés", en: "workers" }, words: ["employee", "salarie", "employe", "worker", "coworker", "colleague", "staff"], hint: ["monitoring", "emotion"] },
  { id: "customer", label: { fr: "clients et messages", en: "customers and messages" }, words: ["customer", "client_message", "ticket", "complaint", "reclamation", "abonne"], hint: ["support"] },
  { id: "identity", label: { fr: "identité et coordonnées", en: "identity and contact details" }, words: ["firstname", "lastname", "fullname", "surname", "prenom", "nom_famille", "email", "courriel", "phone", "telephone", "address", "adresse", "birthdate", "birthday", "naissance", "passport", "iban", "ssn"] },
  { id: "health", label: { fr: "santé", en: "health" }, words: ["patient", "diagnosis", "diagnostic_medical", "medical", "symptom", "symptome", "ordonnance", "prescription", "disease", "maladie"], sensitive: true, hint: ["health"] },
  { id: "face", label: { fr: "visage ou voix", en: "face or voice" }, words: ["face", "visage", "portrait", "selfie", "voiceprint"], sensitive: true, hint: ["identify", "emotion"] },
  { id: "credit", label: { fr: "revenus et crédit", en: "income and credit" }, words: ["salary", "salaire", "income", "revenu", "credit", "loan", "borrower", "emprunteur"], hint: ["credit"] },
];

const plain = (s: string): string => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/** `candidateEmail`, `candidate_email` and « Candidate email » give the same words. */
export const split = (s: string): string[] =>
  plain(s)
    .replace(/([a-z\d])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .toLowerCase()
    .split(/[^a-z\d]+/)
    .filter(Boolean);

export function topicsIn(text: string): { topic: Topic; word: string }[] {
  // « résume ce texte » is a verb, « un résumé » is a summary: only the unaccented word points to a CV
  const words = split(text.replace(/\br(é|e\u0301)sum(e|é|er|ez|es|és)\b/gi, " "));
  const joined = `_${words.join("_")}_`;
  const out: { topic: Topic; word: string }[] = [];
  for (const topic of TOPICS) {
    const word = topic.words.find((w) => (w.includes("_") ? joined.includes(`_${w}_`) : words.includes(w) || words.includes(`${w}s`)));
    if (word) out.push({ topic, word });
  }
  // « first name », « last_name », « nom de famille »
  if (!out.some((o) => o.topic.id === "identity") && /_(first|last|full)_name_|_nom_(de_)?famille_|_date_(of_birth|de_naissance)_/.test(joined)) out.push({ topic: TOPICS.find((t) => t.id === "identity")!, word: "name" });
  return out;
}
