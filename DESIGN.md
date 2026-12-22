# Conforme: design

Worker name: `conforme`. Dev port 5185.

## Claim it proves
The EU AI Act classifies a system by what it is used for, not by the technology. So a scanner can find the AI in a repository, with the line as evidence, but it cannot conclude alone: it must ask the right questions. Conforme does the reading, drafts the file and hands the questions to a lawyer.

## The first 10 seconds
Left: twelve lines of code, a call to a language model that gives a score to a text. Right: the compliance file, one thin sheet. Between them one control, the sentence « Ce code sert à … » with a wheel of uses: *corriger l'orthographe*, *répondre aux clients*, *noter des copies*, *trier des CV*, *reconnaître une émotion au travail*.

The visitor turns the wheel. The code does not move by one character. The file grows from one sheet to a thick stack, pages slide in with their article numbers, threads go from the articles to the exact lines, and the dates that apply appear. On the last use it is replaced by one page: prohibited practice, Article 5(1)(f), with its exceptions. Line under it: « Le code n'a pas changé. »

This is computed live by the same rule engine as the scanner, on the same evidence, with only the declared purpose changing.

## After the reveal
1. **Votre dépôt**: a public GitHub address (files read directly by the browser from GitHub, nothing goes through a server of ours) or a local folder (never uploaded). Three prepared examples scanned from pinned commits of permissively licensed projects, results stored and re-runnable. Then one question on purpose and role (provider or deployer), and the draft file.
2. **Le dossier**: French (English switch): inventory of AI uses with file and line links to the commit, data that seems to go in, vendors and probable region, draft of the record of processing entry, transparency duties, obligations by role with their date of application, and above all « Questions pour l'avocat », each linked to the evidence that raises it. Markdown and print.
3. **Le garde-fou**: the CI action. `conforme.yml` declares the AI uses of the repository. A pull request that adds an undeclared model call fails with the line and the question to answer. Show a real run on a fixture, output copied from the tool.
4. **Ce que Conforme ne fait pas.** Always visible: « Brouillon à faire vérifier par un avocat. Ce n'est pas un avis juridique. » Also at the top of every exported file.

## Tone towards the scanned projects
Libraries are not deployments. Every sentence is conditional (« si ce code sert à … »). The words « violation », « infraction » and « non conforme » never appear about a repository. Test this on the generated text.

## Architecture
- `packages`-free single repository, one core used everywhere: `src/core/` (pure TypeScript, no DOM, no Node API).
  - `detect/`: syntax trees with `web-tree-sitter` for Python, TypeScript and JavaScript (wasm grammars self-hosted, MIT), JSON for notebooks, manifests (requirements, pyproject, package.json), Dockerfile and env names. Detectors are data: vendor, SDK symbol, model id, endpoint, local inference, embedding or vector store, agent tool, prompt containing personal attributes, output used in a comparison or sort (score to decision), logging near the call. Each finding: rule id, file, line range, excerpt, confidence, reason. A name in a comment or a string that is not a call must not count.
  - `law/`: rules as typed data: article, short paraphrase, role, condition on purpose and evidence, applicable from, source URL on EUR-Lex, date checked. Include Regulation (EU) 2026/1744 (Digital Omnibus): Annex III from 2 December 2027, Annex I from 2 August 2028, Article 4 as replaced, Article 50(2) grace ended 2 December 2026. GDPR: 5, 6, 9, 13, 22, 28, 30, 35, Chapter V. **The research notes mark several texts as unread: read each article cited on EUR-Lex before writing its rule** and record it. A rule whose text could not be read is not shipped.
  - `dossier/`: evidence plus purpose plus role to a structured document, then Markdown FR and EN.
- `src/cli/`: `conforme scan <path>`, `--purpose`, `--role`, `--format md|json|sarif`, `conforme check` for CI against `conforme.yml`. Node only at the edges.
- `action.yml` composite action, tested through the same CLI in CI on fixtures.
- `src/web/`: the page.

## Evaluation (published)
- `eval/snippets/`: at least 60 short labelled files (real calls, look-alikes, comments, wrappers, dynamic imports), precision and recall by detector. Written for this project, so say « nos cas de test ».
- `eval/repos.json`: 6 public projects at pinned commits. Every finding on a sample of up to 40 per project is read and labelled right or wrong; publish precision, and say that labels were made by an AI model. Fetch by script, never store their code in our repository beyond the short excerpts needed.

## Art direction
World: a paper file, the physical thickness of obligations. Ground the deep green card of an open French legal folder (`#14523B`), sheets white, pale threads that tie each rule to its line of code, the same green in lighter steps for selected lines; red belongs to the prohibited use alone. The file is the largest object of the opening, and each tab prints the article with its short title. The reserve about the lawyer is a stamp on the draft. Type: a sturdy slab or old-style face for article numbers (`Zilla Slab` or `Bitter`, OFL), a neutral sans for text, mono for code only. Thickness of the stack is proportional to the number of applicable items and the number is printed. No shield, no scales of justice, no check marks everywhere.
375 px: code on top (scrolls inside its box), wheel in the middle under the thumb, stack below.

## Tests
Each detector, each law rule by purpose and role with dates before and after application, dossier snapshots FR and EN, forbidden words, CLI exit codes, SARIF schema, end to end for the wheel, the stored example and a folder drop, no request to any host except GitHub when a repository is typed.

## Order of work
1. Core detection, law data (texts read), dossier, CLI, tests. Commit.
2. The reveal. Commit.
3. Own repository, examples, evaluation, CI action. Commit.
4. Docs. Commit. Report.
