# AI Quality Evaluation

Which test plan would you trust for a refund? Two plans test 23 and 25 hours.
One also tests exactly 24 hours. The other assumes that rescheduling resets
the refund deadline. Only the first behavior is specified.

## Run the blind comparison

From the project root with Node.js 24, run `npm run demo`. Open
`reports/index.html` in a modern browser. No installation, account or network
connection is required for replay. Pick A or B to reveal both strategies,
their scores, supporting excerpts and questions for a reviewer. Try again
or switch stories with the case selector. The report download contains spoilers.

[Six synthetic stories](data/stories.json) cover three booking and three
expense rules. [Saved proposals](data/proposals.json) illustrate a direct
instruction and a risk-first instruction. Both prompts are in the
[versioned rubric](src/evaluation.ts). All responses are hand-authored examples.
They cannot establish which prompt or model would perform better in practice.

## Rubric v1.0.0

Each check is worth one point per proposal. Every story has three reference
examples and one unresolved business question.

| Check | When it earns a point |
| --- | --- |
| Both sides | The tests agree with both non-boundary examples. |
| Exact boundary | The test includes the precise limit and its correct outcome. |
| Supported outcomes | Every claimed outcome matches the reference. An answer to an unresolved question counts as unsupported. |
| Open point | The proposal includes a question tagged with the unresolved topic and ending in a question mark. |
| Distinct inputs | Each test input appears once. |

A conflicting outcome fails coverage for that input. Asking a question does
not excuse an invented answer. A tie deserves a closer look. In the split
example, one proposal misses the leftover cent and the other leaves a change
in participants unexplored.

## Inspect or replace examples

Read `reports/comparison.md` for all scores and the second refund sample.
Only the first pair for each story contributes to the totals. The repeat
illustrates possible variation without measuring a live system.

To replay a change, edit a proposal and rerun `npm run demo`. Each `tests`
entry is an input and expected outcome pair using exact reference wording.
Optional `questions` map a topic to a question. Keep story IDs and both
strategies aligned. Replaying overwrites both generated reports.

The evaluator compares structured examples literally. A person must judge
paraphrases, leading questions, severity and the final choice. The review
prompts in the report are suggestions, not completed human assessments.
The browser never submits or saves a choice.

## Verify

```sh
npm ci --ignore-scripts
npm run typecheck
npm test
npm run demo
```

The tests pin the checked-in examples and their expected results. The
[workflow](.github/workflows/evaluation.yml) packages the HTML and Markdown
files together as `evaluation-reports`.
