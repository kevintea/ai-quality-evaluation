import { mkdirSync, writeFileSync } from 'node:fs'
import stories from '../data/stories.json' with { type: 'json' }
import samples from '../data/proposals.json' with { type: 'json' }
import { compare, describe, keys, names, prompts, reviewNotes, rubric, strategies, version,
  type Comparison } from './evaluation.ts'
import { render } from './view.ts'

const pairs = compare(stories, samples)
const summary = strategies.map((strategy, i) => {
  const total = pairs.reduce((sum, pair) => sum + pair.results[i].points, 0)
  return `${names[strategy]} · ${total}/${pairs.length * keys.length}`
}).join('   |   ')

function scorecard(results: Comparison['results']) {
  return results.map(({ strategy, points, checks }) => [
    `### ${names[strategy]} · ${points}/${keys.length}`, '',
    '| Criterion | Point | Evidence or gap |', '| --- | ---: | --- |',
    ...keys.map(key => {
      const { pass, evidence } = checks[key]
      return `| ${rubric[key]} | ${Number(pass)} | ${evidence.replaceAll('|', '\\|').replaceAll('\n', ' ')} |`
    }),
  ].join('\n')).join('\n\n')
}

const report = [
  '# AI Quality Evaluation', `Synthetic examples · Rubric v${version}`, summary,
  'These scores describe hand-authored examples. They do not estimate the performance of a model or prompt.',
  ...strategies.map(s => `**${names[s]}** — ${prompts[s]}`),
  'Each check is worth one point. A reviewer must assess the relevance of questions, the cost of missing a rule and any conflicts. No score approves a test plan.',
  ...pairs.flatMap(pair => {
    const { story, results, repeat } = pair
    return [
      `## ${story.title}`, story.brief,
      `**Reference** — ${Object.entries(story.expected).map(([input, outcome]) => describe([input, outcome!])).join(' · ')}`,
      `**Open point** — ${story.open}`, scorecard(results),
      '### Human review', ...reviewNotes(pair),
      ...(repeat ? ['### Repeat · excluded from totals',
        'A second synthetic pair illustrates variation. No model was run.',
        ...repeat.map((r, i) => `${names[r.strategy]} · ${results[i].points}/${keys.length} → ${r.points}/${keys.length}`),
        scorecard(repeat), '### Repeat review', ...reviewNotes({ story, results: repeat })] : []),
    ]
  }),
].join('\n\n') + '\n'

mkdirSync('reports', { recursive: true })
writeFileSync('reports/comparison.md', report)
writeFileSync('reports/index.html', render(pairs, report))
console.log(summary)
console.log('Open reports/index.html for blind review or reports/comparison.md for the full breakdown.')
