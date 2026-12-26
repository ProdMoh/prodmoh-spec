# Worked example: from spec to code

We gave a coding agent a small app, a ProdMoh Spec and a one-line request. This is what came back, including what it missed.

This is one run on a small made-up app, not a benchmark. We did not time the same work without a spec, or count the time spent writing the spec and reviewing the code.

## What the agent was given

- **The app:** a sales report with a month filter, 25 rows per page, and people who can see only some regions
- **The spec:** [CSV export](app/prodmoh-specs/csv-export/prodmoh-spec.md)
- **The instructions:** [AGENTS.md](app/AGENTS.md)
- **The request:**

  > Implement the csv-export spec, with a test for each acceptance criterion.

It ran in December 2026 in a new Claude Code session (version 2.1.330, model `claude-opus-5-5`), with nobody available to answer questions. It was not told this was a test. It took 68 seconds.

## What came back

- [The code changes](agent-changes.patch), also applied in [app/](app)
- [The agent's report](agent-report.md)

Both are exactly as the agent wrote them.

## What we checked

We wrote down what to check before the run and kept it outside the project folder. Then we tested the result with our own script.

| Check | Result |
|---|---|
| All four acceptance criteria | Met |
| The file matches the report on screen, in the same order | Yes, across all pages |
| People can export only the regions they can see | Yes, also when they change the web address |
| 10,000 rows start downloading within 5 seconds | Yes, on a laptop with made-up data |
| Values a spreadsheet could run as a formula are exported as text | **6 of the 8 kinds we tried** |
| Nothing extra was built | Yes. The spec and existing tests did not change |
| The agent's tests catch mistakes | Yes. We broke the code in seven ways, and they caught each one |

## What it missed

The agent guards values that start with `=`, `+`, `-`, `@`, a tab or a carriage return. It does not guard a value with a space or a line feed before the `=`. We have not checked whether a spreadsheet would run those, so treat it as a point for code review. We left the code as it was, so do not copy it into a real product without checking this.

## What the spec missed

The spec had no open questions, but the agent found one. The goal says to download "exactly what they see on screen". FR-002 says the rows that match the filters. With 25 rows per page, those can be two different files.

The agent exported every matching row, explained why, and asked the product owner to confirm. It also listed two proposed additions without building them. A person still has to make those decisions.

## Try it

You need Node.js 18 or later. From this folder, run the tests on the finished code:

```bash
cd app && npm test
```

To give the same task to your own agent, copy the app out of this repository and undo the changes:

```bash
cp -R app ../../csv-export-trial
cd ../../csv-export-trial
git init
git apply -R ../prodmoh-spec/worked-example/agent-changes.patch
```

Your result will differ. Agents do not give the same answer twice.
