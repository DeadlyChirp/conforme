# Conforme: research notes (22 Dec 2026)

Draft for a lawyer to check. Not legal advice. Items marked [unverified] were not read in a primary source in this pass.

## 1. AI Act calendar now
- Digital Omnibus on AI = Regulation (EU) 2026/1744 of 8 Jul 2026, published OJ 24 Jul 2026, in force on the 3rd day after (recital 46) -> https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng . Parliament vote: https://www.europarl.europa.eu/news/en/press-room/20260611IPR45207/ai-act-ep-approves-simplification-measures-and-nudifier-app-ban
- New dates (Art. 113(c)): Annex III high-risk (Art. 6(2)) 2 Dec 2027; Annex I product-embedded (Art. 6(1)) 2 Aug 2028 (same EUR-Lex URL).
- Art. 4 replaced: providers/deployers must "take measures to support" AI literacy, no guarantee of a level; Commission/Board give examples (same URL).
- Art. 50(2) grace: generative systems placed on market before 2 Aug 2026 must comply "by 2 December 2026" (new Art. 111(4)). So as of today the grace has ended (same URL).
- New Art. 5(1)(ba),(bb), 5(1a),(1b) (nudifier / CSAM generation) apply from 2 Dec 2026 (Art. 113(a), same URL). Scope detail: https://www.bsigroup.com/en-GB/insights-and-media/insights/blogs/what-the-ai-omnibus-now-prohibits/ (secondary).
- Penalties: new Art. 99(4)(da), lower-of rule for small mid-caps; AI Office fines (Art. 75c) (EUR-Lex URL above).
- Unchanged, original text (Art. 113 of https://eur-lex.europa.eu/eli/reg/2024/1689/oj): Art. 5 and Art. 4 since 2 Feb 2025; GPAI obligations and penalties since 2 Aug 2025; Art. 50 and general application since 2 Aug 2026. [unverified in this pass, taken from Art. 113(a) of 2026/1744 for Ch. I-II and from the general knowledge of the original]

## 2. Definitions for the scanner (https://artificialintelligenceact.eu/article/3/ ; OJ text on EUR-Lex)
- Art. 3(1) AI system: machine-based system designed to operate with varying autonomy, may adapt after deployment, infers from input how to generate outputs (predictions, content, recommendations, decisions) that can influence environments.
- 3(3) provider: develops (or has developed) an AI system/GPAI model and places it on the market or puts it into service under its own name, paid or free. 3(4) deployer: uses an AI system under its authority, except personal non-professional use.
- Annex III areas (https://artificialintelligenceact.eu/annex/3/): 1 biometrics; 2 critical infrastructure; 3 education and vocational training; 4 employment, workers' management, self-employment; 5 access to essential private/public services and benefits; 6 law enforcement; 7 migration, asylum, border control; 8 administration of justice and democratic processes.
- Art. 50 (https://artificialintelligenceact.eu/article/50/): providers: tell people they interact with an AI (50(1)); mark synthetic outputs machine-readable (50(2)). Deployers: inform people exposed to emotion recognition / biometric categorisation (50(3)); disclose deep fakes and AI text published to inform the public (50(4)).
- Art. 26 deployer (https://artificialintelligenceact.eu/article/26/): follow instructions (1); monitor and suspend on risk (5); keep logs under their control at least 6 months (6); inform workers before workplace use (7); use Art. 13 info for the DPIA (9); inform affected persons for Annex III decisions (11).
- Art. 19(1) provider log retention: at least 6 months, unless other law says otherwise (https://artificialintelligenceact.eu/article/19/). Art. 12(1): high-risk systems must allow automatic event logging [text not read].

## 3. GDPR hooks
- Regulation (EU) 2016/679: https://eur-lex.europa.eu/eli/reg/2016/679/oj . Code evidence maps to: Art. 28 processors (each SDK/API vendor = candidate processor, DPA needed); Chapter V (vendor region/endpoint); Art. 22 (AI output feeding a decision with legal/similar effect); Art. 30 record; Art. 35 DPIA. [article text not re-read in this pass]
- DPF state: General Court upheld it 3 Sep 2025 (T-553/23); Latombe appeal C-703/25 P filed 31 Oct 2025, pending, no ruling found; DPF remains valid. Sources: https://www.wilmerhale.com/en/insights/blogs/wilmerhale-privacy-and-cybersecurity-law-blog/20251201-european-court-of-justice-to-review-challenge-to-eu-us-data-privacy-framework ; https://eur-lex.europa.eu/eli/C/2025/6610/oj . Check the CJEU register before each release.
- CNIL: AI how-to sheets https://cnil.fr/fr/les-fiches-pratiques-ia ; legitimate interest (19 Jun 2025) https://cnil.fr/fr/recommandations-developpement-ia-interet-legitime ; final recommendations 22 Jul 2025 https://cnil.fr/fr/ia-finalisation-recommandations-developpement-des-systemes-ia ; checklist https://www.cnil.fr/sites/default/files/2025-07/ia_liste_de_verification.pdf ; 2026 programme (DPIA consolidation, work, health) https://cnil.fr/fr/accompagnement-des-professionnels-le-programme-de-travail-de-la-cnil-pour-2026 . Sheets target developers; no deployer-specific sheet found.

## 4. Existing tools (README claims, not tested)
| Tool | Detects / output | Licence | Lacks |
|---|---|---|---|
| Systima Comply https://github.com/systima-ai/comply | 37+ frameworks Py/TS, Annex III flow via call-chain, checks Art. 5,9-14,27,50; PR comment, SARIF, JSON, MD; 0 stars | Apache-2.0 | English, no GDPR, no lawyer questions, no FR |
| Systima aiact-docs https://github.com/systima-ai/aiact-docs | Annex IV doc generator | MIT | not a scanner, 1 star |
| annexiv https://github.com/Ravi-Pulist/annexiv-generator | Annex IV from repo, each claim cites evidence or gap register; knows Omnibus | none shown | high-risk only, English, no GDPR |
| Trusera ai-bom https://github.com/Trusera/ai-bom | AI inventory (LLM, agents, MCP, models, keys); CycloneDX 1.6, SPDX, SARIF, HTML; 384 stars | Apache-2.0 | EU report in paid platform |
| Cisco aibom https://github.com/cisco-ai-defense/aibom | 23 scanners, 7 languages, containers, policy engine, LLM enrichment; 120 stars | Apache-2.0 | security focus, no legal draft |
| Snyk AI-BOM | no official repo found (snyk/aibom 404; only snyk-labs/ai-bom-goof demo) | n/a | n/a |
| ark-forge eu-ai-act-scanner https://github.com/ark-forge/eu-ai-act-scanner | framework scan, EU AI Act + GDPR pass/fail | MIT | 2 stars, no evidence links, English |
| saasvista aibom-scanner https://github.com/saasvista/aibom-scanner | SDK/MCP scan mapped to NIST, ISO 42001, AI Act | Apache-2.0 | no document |
| AIR Blackbox https://github.com/airblackbox/airblackbox | 51 checks Arts. 9-15, trust layers | see repo | runtime-oriented |
| COMPL-AI https://github.com/compl-ai/compl-ai | LLM benchmark of models vs AI Act | Apache-2.0 | evaluates models, not code |
| ai-sbom-gate https://github.com/NPLMSHJTR/ai-sbom-gate | licence gate, CycloneDX ML-BOM | see repo | not AI Act |
- Nobody found that drafts a French AI Act + GDPR file with line-level links plus open questions for a lawyer. Several carry "not legal advice" notes. Free angle: French, deployer-side view (Art. 26/50 + GDPR 28/Ch. V/22/30/35), per-line permalinks, explicit "question for counsel" list, Omnibus dates, no verdicts. Risk: Systima Comply can add GDPR and a doc mode fast.

## 5. Demo targets (licence from GitHub API; size = GitHub repo size)
1. srbhr/Resume-Matcher, Apache-2.0, 30k stars, ~200 MB, Python: resume/job matching with LLMs; Annex III(4) employment, personal data. https://github.com/srbhr/Resume-Matcher
2. Hungreeee/Resume-Screening-RAG-Pipeline, Apache-2.0, 191 stars, ~210 MB (notebook): LLM chatbot retrieving and ranking resumes; recruiter screening. https://github.com/Hungreeee/Resume-Screening-RAG-Pipeline
3. ageitgey/face_recognition, MIT, 57k stars, ~100 MB: face matching; Annex III(1) biometrics, GDPR Art. 9. https://github.com/ageitgey/face_recognition
4. serengil/deepface, MIT, 24k stars, ~59 MB: face recognition plus age/gender/emotion; Art. 50(3) and Art. 5 emotion questions. https://github.com/serengil/deepface
5. RasaHQ/rasa, Apache-2.0, 21k stars, ~1.7 GB: chatbot framework; Art. 50(1) disclosure, vendor/transfer questions. https://github.com/RasaHQ/rasa
6. Project-MONAI/MONAI, Apache-2.0, 9k stars, ~74 MB: medical imaging toolkit; medical-device route (Annex I), health data. https://github.com/Project-MONAI/MONAI
- Gap: no credit-scoring repo with real adoption and permissive licence found. Use a small, clearly licensed one later, or skip. These are libraries, not deployments: output must say "if used in X, questions are...". Never "violation". Ask authors for no sign-off but keep wording neutral. Check face-model weights licences separately.
