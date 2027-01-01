import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, test } from 'vitest'
import stories from '../data/stories.json' with { type: 'json' }
import samples from '../data/proposals.json' with { type: 'json' }
import { compare, keys, rubric, version } from '../src/evaluation.ts'

test('both strategies get the same six references and criteria, independent of file order', () => {
  const pairs = compare(stories, samples.toReversed())
  expect(pairs.map(p => p.results.map(r => r.points))).toEqual([[2,5],[4,3],[2,5],[5,4],[4,4],[2,5]])
  expect(pairs[0].repeat?.map(r => r.points)).toEqual([4,4])
  for (const pair of pairs) {
    expect(pair.results.map(r => r.strategy)).toEqual(['direct','riskFirst'])
    for (const result of pair.results) expect(Object.keys(result.checks)).toEqual(keys)
  }
  expect(() => compare(stories, samples.slice(1))).toThrow('one pair per story')
  const revised = structuredClone(samples)
  Object.assign(revised[0].direct, revised[0].riskFirst)
  const replayed = compare(stories, revised)
  expect(replayed.reduce((total, p) => total + p.results[0].points, 0)).toBe(22)
  expect(replayed.slice(1)).toEqual(pairs.slice(1))
})

test('offline replay preserves evidence, review prompts and totals without counting the repeat twice', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'ai-evaluation-'))
  const replay = () => {
    const output = execFileSync(process.execPath, [resolve('src/report.ts')], { cwd, encoding: 'utf8' })
    const read = (name: string) => readFileSync(join(cwd, 'reports', name), 'utf8')
    return { output, md: read('comparison.md'), html: read('index.html') }
  }
  try {
    const run = replay()
    expect(replay()).toEqual(run)
    expect(run.output).toContain('19/30')
    expect(run.output).toContain('26/30')
    expect(run.md).toContain(version)
    expect(run.md).toContain('Use the new departure')
    expect(run.md).toContain('Which departure sets the refund deadline')
    for (const key of keys) expect(run.md).toContain(rubric[key])
    for (const story of stories) {
      expect(run.md).toContain(story.review)
      expect(run.html).toContain(story.title)
    }
    expect(run.md).toContain('Repeat')
    expect(run.md).toContain('Direct · 2/5 → 4/5')
    expect(run.md).toContain('Risk first · 5/5 → 4/5')
    expect(run.md).toContain('verify the expected result at 1000 cents')
    expect(run.md).toContain('ask about “Participant leaves”')
    expect(run.md).toContain('Synthetic')
    expect(run.html).toContain('Choose A')
    expect(run.html).toContain('Choose B')
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
})
