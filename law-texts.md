# law-texts.json: read notes (22 Dec 2026)

Draft for a lawyer to check. Not legal advice.

## What was read, and where
- AI Act: **consolidated text of Regulation (EU) 2024/1689 as of 27.07.2026**, French (CELEX `02024R1689-20260727`). It already includes Regulation (EU) 2026/1744 (marked `▼M1`). The 2026/1744 act itself (CELEX `32026R1744`) was also read, mainly Art. 4 (entry into force: third day after the OJ of 24.7.2026, so 27.07.2026).
- GDPR: Regulation (EU) 2016/679, French, OJ L 119 of 4.5.2016 (original text).
- How: `eur-lex.europa.eu` answers curl with an empty HTTP 202 (bot challenge), for ELI and `legal-content` URLs alike. The same documents were fetched from the Publications Office cellar (`http://publications.europa.eu/resource/celex/<CELEX>` with `Accept: application/xhtml+xml`, `Accept-Language: fra`). `source_url` in the JSON points to the EUR-Lex address of the same text. Raw files and converted text are in the scratchpad (`...\scratchpad\law\`).
- Check: a script (`...\scratchpad\build_law.py`) confirms that every `extract_fr` is a verbatim substring of the downloaded text (apostrophe style and the line-split `a)`/`i)` labels ignored; `[…]` marks a cut), and that each is at most 60 words.

## Result
91 entries, all `status: "read"` (76 at first, 15 added later the same day, see the end). None `not_read`. Every article and paragraph on the list was read.

## What I could not read or check
- A consolidated AI Act version dated after 27.07.2026: I tried 2026-07-28, 08-02, 12-01, 12-02, 12-03, all 404. Assumed none exists yet. Check the "Consolidated versions" tab on EUR-Lex.
- Whether any 2026 act amended the GDPR (for example a GDPR part of a Digital Omnibus). The GDPR text read is the 2016 original. Not checked.
- Annex III: sub-points 3(a), 3(c), 3(d) and 1 as a heading are only named in paraphrases. Each has its own extract only for the sub-points listed (1(a), 1(b), 1(c), 3(b), 4(a), 4(b), 5(b), 5(c)).
- GDPR 28(3): the extract is the lead-in; points a) to h) are summarised, not quoted.

## Surprises and differences with DESIGN.md / research.md
1. **No date differs on the four dates in DESIGN.md.** Annex III 2027-12-02, Annex I 2028-08-02, Art. 50(2) grace to 2026-12-02 (Art. 111(4)), Art. 4 as replaced: all confirmed in Art. 113(c) and 111(4) as amended.
2. **Art. 49 (registration) and Art. 86 (right to explanation) have no carve-out in Art. 113 as amended.** Art. 49 sits in Chapter III section 5 and Art. 86 in Chapter IX section 4; Art. 113(c) moves only Chapter III sections 1, 2 and 3. By the text, both fall under the general date 2026-08-02, although the Annex III classification they rely on applies from 2027-12-02. I stored 2026-08-02 as read and flagged it in `condition`. The rule engine should treat it as a question for counsel, not state a date as certain.
3. **French numbering of the 2026 additions to Art. 5:** `b bis)`, `b ter)`, `1 bis`, `1 ter` (research.md used the English `(ba)`, `(bb)`, `(1a)`, `(1b)`). They apply from 2026-12-02 (Art. 113(a)). Art. 5(1)(f) is unchanged.
4. **Art. 4 as replaced:** the duty exists since 2025-02-02 (Chapter I), but the new wording ("prennent des mesures pour favoriser", no guaranteed level) only entered into force on 2026-07-27. `applies_from` holds 2025-02-02. Also new: Art. 4 bis (special-category data for bias detection), not in scope, not extracted.
5. **Art. 111(2) now has a second sentence:** high-risk systems for public authorities must comply by 2030-08-02 at the latest; others only after a significant design change.
6. **Art. 6 gained 1 bis, 1 ter, 1 quater** (safety components). Art. 6(2) to 6(4) wording is unchanged. Art. 6(5) (guidelines) is excluded from the Chapter III dates.
7. **Art. 99:** the 2026 text adds item (d bis) (Art. 25(2) and (4)) and 99(6 bis) (lower-of rule for small mid-caps). Fines for Chapter XII apply from 2025-08-02 in Art. 113(b), even though most high-risk duties start later.
8. **Art. 113(d):** Articles 102 to 110 apply from 2026-07-27 (not used by the engine).
9. **GDPR numbering trap:** transfer information is Art. 13(1)(f); the automated-decision information is Art. 13(2)(f) (as the list asked) and Art. 15(1)(h).
10. **Tone:** `condition` texts are conditional on purpose; no "violation" wording about a repository.

## Added on 22 Dec 2026, after the first review
Read in the same downloaded texts, with the same verbatim check on all 91 entries.
- AI Act, Chapter III sections 2 and 3, dated 2027-12-02 by Art. 113(c): 9(1), 10(1), 11(1), 15(1), 17(1), 18(1). Art. 16 is used to name what stays outside the list: 16(b) name and address, 16(j) corrective measures, 16(k) proof to the authorities, 16(l) accessibility.
- AI Act, same date question as Art. 49: 43(1), 43(2), 47(1), 48(3) sit in Chapter III section 5, and 72(1) in Chapter IX section 1. Art. 113(c) as amended moves only sections 1, 2 and 3 of Chapter III. They are questions for the lawyer, not dated points. Art. 73(1) (Chapter IX section 2) is named as left out.
- GDPR: 13(1) and 14(1), the general information duties. The paraphrase of 35(3) now says "zone accessible au public".
- Not read: CJEU C-634/21 (SCHUFA). EUR-Lex answered with an empty page, so nothing cites it.
