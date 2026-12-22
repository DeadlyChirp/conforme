import type { Bi, Role } from "../types.ts";
import type { Trait } from "./purposes.ts";

/** Flags raised by the code. Each one points to a line. */
export type Sign =
  | "ai" // at least one use of AI
  | "vendor" // a third party runs the model
  | "abroad" // its publisher is outside the EEA, or the region depends on settings
  | "decision" // the output is compared or used to rank
  | "logs"
  | "judges" // the output is compared in the code, or the declared use is itself a decision about a person
  | "faces"; // the code handles faces

export interface Rule {
  /** Entry of texts.json: article, wording, date and link all come from there. */
  text: string;
  /** All must be true. */
  needs: (Trait | Sign)[];
  role?: Exclude<Role, "both">;
  /** Under which condition it would apply. Always a condition, never a verdict. */
  when: Bi;
}

/** Obligations. The annex entry and the ban of the purpose are added by the engine. */
export const RULES: Rule[] = [
  { text: "AIA-4-1", needs: ["ai"], when: { fr: "si votre organisation utilise ou fournit ce système", en: "if your organisation uses or provides this system" } },
  { text: "AIA-6-2", needs: ["highRisk"], when: { fr: "si l'usage déclaré est bien celui-là", en: "if the declared use is the real one" } },
  { text: "AIA-6-3-profiling", needs: ["highRisk", "profiling"], when: { fr: "si le score évalue des aspects personnels d'une personne", en: "if the score evaluates personal aspects of a person" } },
  { text: "AIA-9-1", needs: ["highRisk"], role: "provider", when: { fr: "si vous fournissez un système à haut risque", en: "if you provide a high-risk system" } },
  { text: "AIA-10-1", needs: ["highRisk"], role: "provider", when: { fr: "si vous entraînez un modèle, ou testez le système sur des données", en: "if you train a model, or test the system on data" } },
  { text: "AIA-11-1", needs: ["highRisk"], role: "provider", when: { fr: "si vous fournissez un système à haut risque", en: "if you provide a high-risk system" } },
  { text: "AIA-12-1", needs: ["highRisk"], role: "provider", when: { fr: "si vous fournissez un système à haut risque", en: "if you provide a high-risk system" } },
  { text: "AIA-13-1", needs: ["highRisk"], role: "provider", when: { fr: "si vous fournissez un système à haut risque", en: "if you provide a high-risk system" } },
  { text: "AIA-14-1", needs: ["highRisk"], role: "provider", when: { fr: "si vous fournissez un système à haut risque", en: "if you provide a high-risk system" } },
  { text: "AIA-15-1", needs: ["highRisk"], role: "provider", when: { fr: "si vous fournissez un système à haut risque", en: "if you provide a high-risk system" } },
  { text: "AIA-17-1", needs: ["highRisk"], role: "provider", when: { fr: "si vous fournissez un système à haut risque", en: "if you provide a high-risk system" } },
  { text: "AIA-18-1", needs: ["highRisk"], role: "provider", when: { fr: "si vous fournissez un système à haut risque", en: "if you provide a high-risk system" } },
  { text: "AIA-19-1", needs: ["highRisk"], role: "provider", when: { fr: "si ces journaux sont sous votre contrôle", en: "if these logs are under your control" } },
  { text: "AIA-26-1", needs: ["highRisk"], role: "deployer", when: { fr: "si vous utilisez un système à haut risque", en: "if you use a high-risk system" } },
  { text: "AIA-26-2", needs: ["highRisk"], role: "deployer", when: { fr: "si vous utilisez un système à haut risque", en: "if you use a high-risk system" } },
  { text: "AIA-26-5", needs: ["highRisk"], role: "deployer", when: { fr: "si vous utilisez un système à haut risque", en: "if you use a high-risk system" } },
  { text: "AIA-26-6", needs: ["highRisk"], role: "deployer", when: { fr: "si ces journaux sont sous votre contrôle", en: "if these logs are under your control" } },
  { text: "AIA-26-7", needs: ["highRisk", "workers"], role: "deployer", when: { fr: "si le système sert sur le lieu de travail", en: "if the system is used in the workplace" } },
  { text: "AIA-26-9", needs: ["highRisk", "personal"], role: "deployer", when: { fr: "si une analyse d'impact est requise", en: "if an impact assessment is required" } },
  { text: "AIA-26-11", needs: ["highRisk", "aboutPeople"], role: "deployer", when: { fr: "si le système prend une décision sur une personne ou y aide", en: "if the system makes a decision about a person or helps make it" } },
  { text: "AIA-27-1", needs: ["highRisk", "rights"], role: "deployer", when: { fr: "si vous êtes le déployeur", en: "if you are the deployer" } },
  { text: "AIA-50-1", needs: ["interacts"], role: "provider", when: { fr: "si la personne parle directement au système", en: "if the person talks to the system directly" } },
  { text: "AIA-50-2", needs: ["generates"], role: "provider", when: { fr: "si les sorties sont des contenus de synthèse", en: "if the outputs are synthetic content" } },
  { text: "AIA-50-3", needs: ["emotion"], role: "deployer", when: { fr: "si des personnes y sont exposées", en: "if people are exposed to it" } },
  { text: "AIA-50-4", needs: ["publishes"], role: "deployer", when: { fr: "si le contenu informe le public ou imite une personne réelle", en: "if the content informs the public or imitates a real person" } },
  { text: "AIA-50-5", needs: ["interacts"], when: { fr: "si une information est due à la personne", en: "if the person must be informed" } },
  { text: "AIA-50-5", needs: ["publishes"], when: { fr: "si une information est due au public", en: "if the public must be informed" } },
  { text: "AIA-50-5", needs: ["emotion"], when: { fr: "si une information est due à la personne", en: "if the person must be informed" } },

  { text: "GDPR-5-1-b", needs: ["ai", "personal"], when: { fr: "si ces données ont été collectées pour autre chose", en: "if this data was collected for something else" } },
  { text: "GDPR-5-1-c", needs: ["ai", "personal"], when: { fr: "si l'entrée contient plus que le nécessaire", en: "if the input holds more than needed" } },
  { text: "GDPR-5-1-e", needs: ["ai", "personal", "logs"], when: { fr: "si le journal garde des données de personnes", en: "if the log keeps data about people" } },
  { text: "GDPR-5-2", needs: ["ai", "personal"], when: { fr: "si vous êtes responsable du traitement", en: "if you are the controller" } },
  { text: "GDPR-6-1", needs: ["ai", "personal"], when: { fr: "si des données de personnes entrent dans l'appel", en: "if data about people goes into the call" } },
  { text: "GDPR-9-1", needs: ["ai", "personal", "sensitive"], when: { fr: "si l'entrée relève d'une catégorie particulière", en: "if the input falls in a special category" } },
  { text: "GDPR-9-2", needs: ["ai", "personal", "sensitive"], when: { fr: "si l'entrée relève d'une catégorie particulière", en: "if the input falls in a special category" } },
  { text: "GDPR-13-1", needs: ["ai", "personal"], when: { fr: "si vous collectez ces données auprès de la personne", en: "if you collect this data from the person" } },
  { text: "GDPR-14-1", needs: ["ai", "personal"], when: { fr: "si ces données viennent d'une autre source", en: "if this data comes from another source" } },
  { text: "GDPR-13-2-f", needs: ["personal", "aboutPeople", "judges"], when: { fr: "si la décision est automatisée", en: "if the decision is automated" } },
  { text: "GDPR-15-1-h", needs: ["personal", "aboutPeople", "judges"], when: { fr: "si la décision est automatisée", en: "if the decision is automated" } },
  { text: "GDPR-22-1", needs: ["personal", "aboutPeople", "judges"], when: { fr: "si personne ne revoit le résultat avant qu'il compte", en: "if nobody reviews the result before it counts" } },
  { text: "GDPR-22-3", needs: ["personal", "aboutPeople", "judges"], when: { fr: "si vous vous appuyez sur le contrat ou le consentement", en: "if you rely on contract or consent" } },
  { text: "GDPR-25-1", needs: ["ai", "personal"], when: { fr: "si vous êtes responsable du traitement", en: "if you are the controller" } },
  { text: "GDPR-28-1", needs: ["personal", "vendor"], when: { fr: "si le fournisseur du modèle traite ces données pour vous", en: "if the model provider processes this data for you" } },
  { text: "GDPR-28-3", needs: ["personal", "vendor"], when: { fr: "si le fournisseur du modèle traite ces données pour vous", en: "if the model provider processes this data for you" } },
  { text: "GDPR-30-1", needs: ["ai", "personal"], when: { fr: "si vous êtes responsable du traitement", en: "if you are the controller" } },
  { text: "GDPR-32-1", needs: ["ai", "personal"], when: { fr: "si des données de personnes sont envoyées ou gardées", en: "if data about people is sent or kept" } },
  { text: "GDPR-35-1", needs: ["ai", "personal", "aboutPeople"], when: { fr: "si le risque pour les personnes est élevé", en: "if the risk for people is high" } },
  { text: "GDPR-35-3", needs: ["ai", "personal", "aboutPeople", "judges"], when: { fr: "si l'évaluation est systématique et suivie d'effets", en: "if the evaluation is systematic and has effects" } },
  { text: "GDPR-44", needs: ["personal", "abroad"], when: { fr: "si les données quittent l'Espace économique européen", en: "if the data leaves the European Economic Area" } },
];

export interface QuestionRule {
  id: string;
  needs: (Trait | Sign)[];
  role?: Exclude<Role, "both">;
  /** A fact the team or the data protection officer can state, or a point of law. */
  to: "team" | "lawyer";
  not?: (Trait | Sign)[];
  /** Entries of texts.json. */
  texts: string[];
  ask: Bi;
}

export const QUESTIONS: QuestionRule[] = [
  { id: "role", to: "lawyer", needs: ["ai"], texts: ["AIA-3-3", "AIA-3-4"], ask: { fr: "Sommes-nous fournisseur, déployeur, ou les deux ? Le code appelle un modèle tiers, mais le système porte peut-être notre nom.", en: "Are we provider, deployer, or both? The code calls a third-party model, but the system may carry our name." } },
  { id: "personal", to: "team", needs: ["ai"], not: ["personal"], texts: ["GDPR-6-1", "GDPR-28-3"], ask: { fr: "Les textes envoyés peuvent-ils contenir des données de personnes ? Si oui, le RGPD s'ajoute à ce dossier.", en: "Can the texts sent contain data about people? If so, the GDPR joins this file." } },
  { id: "ban-exception", to: "lawyer", needs: ["prohibited"], texts: ["AIA-5-1-f"], ask: { fr: "Une raison médicale ou de sécurité est-elle le but réel du système, et peut-on l'établir ?", en: "Is a medical or safety reason the real aim of the system, and can it be shown?" } },
  { id: "ban-biometric", to: "lawyer", needs: ["prohibited"], texts: ["AIA-3-39", "AIA-5-1-f"], ask: { fr: "La définition vise les données biométriques (visage, voix). Si le système ne lit que du texte, l'interdiction joue-t-elle ?", en: "The definition covers biometric data (face, voice). If the system only reads text, does the ban apply?" } },
  { id: "exemption", to: "lawyer", needs: ["highRisk"], not: ["profiling"], texts: ["AIA-6-3", "AIA-6-4"], ask: { fr: "Le système peut-il sortir du haut risque parce qu'il prépare seulement le travail d'une personne ? Qui le documente ?", en: "Can the system leave the high-risk category because it only prepares a person's work? Who documents it?" } },
  { id: "learner-profiling", to: "lawyer", needs: ["highRisk", "aboutPeople"], not: ["profiling"], texts: ["AIA-6-3-profiling"], ask: { fr: "Ce score est-il un profilage ? Si oui, la dérogation ne joue pas.", en: "Is this score profiling? If so, the exemption is not available." } },
  { id: "human", to: "team", needs: ["aboutPeople", "decision"], not: ["prohibited"], texts: ["GDPR-22-1", "GDPR-22-2"], ask: { fr: "Une personne revoit-elle vraiment le résultat avant qu'il compte ? Le code compare la sortie du modèle à une valeur.", en: "Does a person really review the result before it counts? The code compares the output of the model to a value." } },
  { id: "human-declared", to: "team", needs: ["aboutPeople", "decides"], not: ["prohibited", "decision"], texts: ["GDPR-22-1", "GDPR-22-2"], ask: { fr: "Une personne revoit-elle vraiment le résultat avant qu'il compte ? L'usage déclaré est une décision sur une personne, même sans seuil vu dans le code.", en: "Does a person really review the result before it counts? The declared use is a decision about a person, even with no threshold seen in the code." } },
  { id: "decision-other", to: "team", needs: ["decision"], not: ["aboutPeople"], texts: ["GDPR-22-1"], ask: { fr: "Que déclenche le seuil appliqué à la sortie du modèle ? Une personne peut-elle en subir l'effet ?", en: "What does the threshold on the model's output trigger? Can a person be affected?" } },
  { id: "processor", to: "team", needs: ["vendor", "personal"], not: ["prohibited"], texts: ["GDPR-28-3"], ask: { fr: "Un contrat de sous-traitance est-il signé avec chaque fournisseur de modèle ? Peut-il réutiliser nos données ?", en: "Is a processing agreement signed with each model provider? Can they reuse our data?" } },
  { id: "transfer", to: "team", needs: ["abroad", "personal"], not: ["prohibited"], texts: ["GDPR-45", "GDPR-46"], ask: { fr: "Où les données sont-elles traitées ? Quelle base permet le transfert : adéquation ou garanties appropriées ?", en: "Where is the data processed? What allows the transfer: adequacy or appropriate safeguards?" } },
  { id: "conformity", to: "lawyer", needs: ["highRisk"], role: "provider", not: ["biometric"], texts: ["AIA-43-2", "AIA-47-1", "AIA-48-3"], ask: { fr: "Évaluation de la conformité, déclaration UE, marquage CE : à partir de quand ? L'article 113 modifié reporte les sections 1 à 3 du chapitre III. Ces articles sont dans la section 5.", en: "Conformity assessment, EU declaration, CE marking: from when? Article 113 as amended postpones sections 1 to 3 of Chapter III. These articles are in section 5." } },
  { id: "conformity-biometric", to: "lawyer", needs: ["highRisk", "biometric"], role: "provider", texts: ["AIA-43-1", "AIA-47-1", "AIA-48-3"], ask: { fr: "Évaluation de la conformité, déclaration UE, marquage CE : faut-il un organisme notifié, et à partir de quand ? L'article 113 modifié reporte les sections 1 à 3 du chapitre III. Ces articles sont dans la section 5.", en: "Conformity assessment, EU declaration, CE marking: is a notified body needed, and from when? Article 113 as amended postpones sections 1 to 3 of Chapter III. These articles are in section 5." } },
  { id: "monitoring", to: "lawyer", needs: ["highRisk"], role: "provider", texts: ["AIA-72-1"], ask: { fr: "À partir de quand faut-il un plan de surveillance après commercialisation ? L'article 72 est dans le chapitre IX, que l'article 113 modifié ne reporte pas.", en: "From when is a post-market monitoring plan needed? Article 72 is in Chapter IX, which Article 113 as amended does not postpone." } },
  { id: "registration", to: "lawyer", needs: ["highRisk"], texts: ["AIA-49"], ask: { fr: "Faut-il enregistrer le système dans la base de l'Union, et à partir de quand ? L'article 113 modifié ne reporte pas l'article 49, alors que le classement dont il dépend est reporté.", en: "Must the system be registered in the EU database, and from when? Article 113 as amended does not postpone Article 49, although the classification it relies on is postponed." } },
  { id: "explanation", to: "lawyer", needs: ["highRisk", "aboutPeople"], texts: ["AIA-86-1"], ask: { fr: "À partir de quand une personne peut-elle demander une explication ? Même doute de date que pour l'article 49.", en: "From when can a person ask for an explanation? Same doubt about the date as for Article 49." } },
  { id: "existing", to: "team", needs: ["highRisk"], texts: ["AIA-111-2"], ask: { fr: "Le système est-il déjà en service, et une modification importante est-elle prévue ? La règle de transition en dépend.", en: "Is the system already in service, and is a significant change planned? The transition rule depends on it." } },
  { id: "public-body", to: "team", needs: ["highRisk"], not: ["rights"], texts: ["AIA-27-1"], ask: { fr: "Êtes-vous un organisme public, ou une entreprise privée qui rend un service public ? Une analyse d'impact sur les droits fondamentaux serait alors due.", en: "Are you a public body or a private provider of public services? A fundamental rights impact assessment would then be due." } },
  { id: "impact", to: "team", needs: ["aboutPeople", "personal"], not: ["prohibited"], texts: ["GDPR-35-1", "GDPR-35-3"], ask: { fr: "Une analyse d'impact relative à la protection des données a-t-elle été faite avant la mise en service ?", en: "Was a data protection impact assessment done before going live?" } },
  { id: "marking", to: "lawyer", needs: ["generates"], texts: ["AIA-50-2", "AIA-111-4"], ask: { fr: "Les sorties doivent-elles porter un marquage lisible par machine, ou l'assistance à la mise en forme en dispense-t-elle ? Le délai accordé aux systèmes existants est échu.", en: "Must outputs carry a machine-readable mark, or does standard formatting assistance exempt them? The extra time given to existing systems has run out." } },
  { id: "real-people", to: "team", needs: ["publishes"], texts: ["AIA-5-1-b-bis", "AIA-5-1-bis"], ask: { fr: "Le système peut-il produire des images intimes d'une personne réelle ? Quels garde-fous l'en empêchent ?", en: "Can the system produce intimate images of a real person? What safeguards prevent it?" } },
  { id: "retention", to: "team", needs: ["logs"], texts: ["GDPR-5-1-e", "AIA-26-6"], ask: { fr: "Combien de temps le journal garde-t-il les entrées et les sorties du modèle, et qui le lit ?", en: "How long does the log keep the model's inputs and outputs, and who reads it?" } },
  { id: "faces", to: "team", needs: ["faces"], texts: ["GDPR-9-1", "GDPR-9-2", "AIA-A3-1-a"], ask: { fr: "Le code traite des visages. Sert-il à reconnaître une personne parmi d'autres, ou à vérifier une seule identité ?", en: "The code handles faces. Is it used to recognise one person among others, or to check a single identity?" } },
  { id: "device", to: "lawyer", needs: ["medical"], texts: ["AIA-113-c"], ask: { fr: "Le logiciel est-il un dispositif médical ? Il pourrait alors suivre la voie de l'annexe I et son propre calendrier.", en: "Is the software a medical device? It could then follow the Annex I route and its own calendar." } },
];
