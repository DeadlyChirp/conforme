# Conforme

**The same twelve lines of code, five uses, five legal files.** The EU AI Act classifies a system by what it is used for, not by the technology inside. So a scanner can find the AI in a repository, line by line, but it cannot conclude alone. Conforme does the reading, drafts the AI Act and GDPR file in French or English, and hands the open questions to a lawyer.

> Draft to be checked by a lawyer. This is not legal advice.

Personal project by Thanh Long Tang, built with AI assistance in December 2026. No lawyer has reviewed the rules.

Live demo: https://conforme.longtang.workers.dev (address planned, see `the work log` for its state).

![The wheel on « trier des CV »: twelve lines of code, threads through the wheel, and a stack of thirty sheets](docs/reveal.png)

## What it does

1. **The wheel.** Twelve lines call a language model and test a score. The visitor turns the wheel of uses. The code does not change. The file goes from 1 point (fix spelling) to 14 (answer customers), 29 (grade papers), 30 (sort CVs), and ends on one red page for a practice listed in Article 5 (read a worker's emotion on their face or in their voice). These numbers are computed in the page by the rule engine, for someone who both wrote and uses the code, at today's date.
2. **A repository.** A public GitHub address, a local folder, or three stored examples. The browser reads the files, asks for the use and the role, and writes the draft: where AI is called, what seems to go in, who receives it, the points that would apply with their condition and date, the draft entry for the record of processing, and the questions for the lawyer. Each item links to the line and the commit. Uses seen only in tests, examples and scripts are counted and set aside.
3. **The guard.** `conforme.yml` lists the declared uses. `conforme check` exits with 1 when a call is not declared, and prints the line and the question.

## How it works

```
source files ──> syntax trees ──> findings (rule, file, line, reason, confidence)
                 web-tree-sitter          │
                                          ├──> rule engine ──> points + questions ──> draft (Markdown FR/EN)
declared use and role ────────────────────┘        ▲
                                             texts.json (76 entries read in the official texts)
```

- `src/core/` is pure TypeScript with no DOM and no Node API. The page, the command line and the CI action run the same code.
- `src/core/detect/analyse.ts` binds names to what they hold, then follows each call back to the module it comes from: aliases, `self.client`, typed parameters, wrappers, `getattr`, dynamic imports, `prompt | model` chains. `client.responses.create` becomes `openai.OpenAI().responses.create`, which a detector recognises. A comment or a loose string is never a call.
- `src/core/detect/detectors.ts` holds the detectors as data. `src/core/law/rules.ts` holds the rules as data: an entry of `texts.json`, the traits and signs it needs, the role, and the condition under which it would apply.
- Article numbers, wordings and dates are never typed in a rule. They come from `texts.json`. An entry that was not read makes the program stop.

## Decisions

| Decision | Gain | Cost |
|---|---|---|
| Syntax trees, not text search | Comments and strings do not count, names are followed | Three languages only, no tracking of values between files |
| No language model in the analysis | Same input, same output; free; the code goes nowhere | No understanding of context, unknown libraries are missed |
| The use is declared by a person | Follows how the regulation works | A wrong declaration gives a wrong file |
| Conditional sentences only, with a test on forbidden words | A library is not judged as if it were in service | No yes or no answer |
| GitHub read from the browser | No server, nothing kept | 60 requests an hour without an account, 300 files per repository |
| Articles 49 and 86 kept as questions | Article 113 as amended does not settle their date | The file shows no date for them |

## Results

| What | Command | Result |
|---|---|---|
| 30 test cases written after the detectors were tuned, never used to correct them | `pnpm run eval` | 26 found, 4 extra, 10 missed: precision 87 %, recall 72 % |
| 78 test cases used to tune the detectors | `pnpm run eval` | 89 found, 0 extra, 0 missed. The first run, before the fixes, gave 84, 5 and 5 |
| Points for the twelve lines | `pnpm test` (`tests/law.test.ts`) | 1, 14, 29, 30, 1 |

All labels were written by the same AI-assisted author as the detectors, so they favour the tool. **Precision on real repositories was not measured.** The three stored examples (`pnpm examples`) are demonstrations, not an evaluation.

Known misses in the held-out set: a client passed as an untyped parameter, `client.beta.threads`, an `axios` instance with a `baseURL`, a client wrapped by `instructor`, Whisper run locally, `boto3` with a named `service_name`.

## Limits

- Python, JavaScript and TypeScript only. No notebooks, no SARIF output, no Dockerfile or environment names. Dropping a folder on the page is not supported; the folder button is.
- One use and one role per repository, while a real one often holds several.
- Data about people is guessed from names and prompt text. These are clues.
- The publisher's country is shown, not the place of processing, which depends on the contract.
- Rules cover the articles listed in `texts.json`. General-purpose model duties, national law and sector rules are not covered. Whether an act of 2026 amended the GDPR was not checked.
- The CI workflow and the action were never run on GitHub, since the repository is not published. The same command is covered by local tests.

## Run it

```
pnpm install
pnpm dev                                   # http://localhost:5185
pnpm test
pnpm build && pnpm e2e

pnpm conforme scan path/to/repo --purpose cv --role deployer --lang en --out draft.md
pnpm conforme check path/to/repo           # reads conforme.yml, exit 1 when a call is not declared
```

Node 24 or later runs the TypeScript files directly. `pnpm grammars` copies the tree-sitter files again from the packages.

## Licences

Code under MIT. Legal texts, grammars, example repositories and typefaces: see `NOTICE.md`.
