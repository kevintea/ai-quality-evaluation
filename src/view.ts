import { readFileSync } from 'node:fs'
import { describe, keys, names, reviewNotes, rubric, version, type Comparison } from './evaluation.ts'

const esc = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const asset = (name: string) => readFileSync(new URL(name, import.meta.url), 'utf8')

function storyPanel(pair: Comparison, index: number) {
  const { story, results } = pair
  const order = index % 2 === 0 ? results : results.toReversed()
  const labels = ['A', 'B']
  const cards = order.map(({ proposal }, i) => `
    <section class="card">
      <h3>Proposal ${labels[i]}</h3>
      <ul>${proposal.tests.map(t => `<li>${esc(describe(t))}</li>`).join('')}
      ${Object.values(proposal.questions ?? {}).map(q => `<li>${esc(q ?? '')}</li>`).join('')}</ul>
      <button type="button" data-pick="${i}">Choose ${labels[i]}</button>
    </section>`).join('')
  const breakdown = order.map(({ strategy, checks, points }, i) => `
    <section><h3>${labels[i]} · ${names[strategy]} <b>${points}/${keys.length}</b></h3>
    ${keys.map(k => `<div class="criterion">
      <strong>${rubric[k]}</strong><span class="${checks[k].pass ? 'pass' : 'gap'}">${Number(checks[k].pass)}/1</span>
      <p>${esc(checks[k].evidence)}</p></div>`).join('')}</section>`).join('')
  return `<article ${index ? 'hidden' : ''}>
    <div class="brief"><small>${esc(story.domain)} / Case ${index + 1}</small>
    <h2>${esc(story.title)}</h2><p>${esc(story.brief)}</p></div>
    <div class="grid">${cards}</div>
    <section class="answer" hidden>
      <h2 tabindex="-1" data-a="${order[0].points}" data-b="${order[1].points}"></h2>
      <div class="grid">${breakdown}</div>
      <div class="review"><h3>For human review</h3>
        ${reviewNotes(pair).map(note => `<p>${esc(note)}</p>`).join('')}</div>
      <div class="actions"><button type="button" class="next">Next case →</button>
      <button type="button" class="retry">Try again</button></div>
    </section>
  </article>`
}

export function render(pairs: Comparison[], markdown: string) {
  return `<!DOCTYPE html><html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>AI Quality Evaluation · Blind review</title>
<style>${asset('view.css')}</style></head>
<body><main>
<header><b><i aria-hidden="true">A/B</i> AI Quality Evaluation</b><small>Rubric v${version}</small></header>
<h1 tabindex="-1">Which test plan would you trust?</h1>
<p class="lede">Pick one proposal to reveal the strategies, scores and open questions.</p>
<label>Case <select>${pairs.map(({ story }, i) =>
    `<option value="${i}">${i + 1}. ${esc(story.title)}</option>`).join('')}</select></label>
${pairs.map(storyPanel).join('')}
<footer><span>Synthetic examples · No live model calls</span>
<a href="data:text/markdown;charset=utf-8,${encodeURIComponent(markdown)}" download="comparison.md">Full report with spoilers ↓</a></footer>
</main><script>${asset('browser.js')}</script></body></html>`
}
