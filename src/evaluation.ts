export type Story = {
  id: string
  domain: string
  title: string
  brief: string
  expected: Record<string, string | undefined>
  boundary: string
  open: string
  review: string
}

export type Proposal = {
  tests: string[][]
  questions?: Record<string, string | undefined>
}

export const version = '1.0.0'
export const rubric = {
  neighbors: 'Both sides of the limit',
  boundary: 'Exact boundary',
  grounded: 'Only supported outcomes',
  clarifies: 'Open point raised',
  distinct: 'No repeated test inputs',
}
export const keys = Object.keys(rubric) as (keyof typeof rubric)[]
export const describe = (pair: string[]) => pair.join(' → ')

export function grade(story: Story, proposal: Proposal) {
  const { tests, questions } = proposal
  if (!Array.isArray(tests) || !tests.length || tests.some(pair =>
    !Array.isArray(pair) || pair.length !== 2 || pair.some(s => typeof s !== 'string' || !s.trim())
  )) throw new Error(`Invalid test pair in ${story.id}`)

  const supported = ([input, expected]: string[]) =>
    Object.hasOwn(story.expected, input) && story.expected[input] === expected
  function coverage(inputs: string[]) {
    const missing = inputs.filter(input => {
      const matches = tests.filter(pair => pair[0] === input)
      return !matches.length || !matches.every(supported)
    })
    const evidence = (missing.length ? missing : inputs).map(input => {
      const found = tests.find(pair => pair[0] === input && !supported(pair)) ?? tests.find(pair => pair[0] === input)
      if (!found) return `Missing “${input} → ${story.expected[input]}”`
      return supported(found) ? describe(found) : `${describe(found)} (expected ${story.expected[input]})`
    })
    return { pass: missing.length === 0, evidence: evidence.join(' · ') }
  }

  const unsupported = tests.filter(pair => !supported(pair))
  const repeated = tests.find(([input], i) => tests.findIndex(p => p[0] === input) !== i)
  const question = questions?.[story.open]?.trim()
  const inputs = tests.map(pair => pair[0]).join(' · ')
  const checks = {
    neighbors: coverage(Object.keys(story.expected).filter(input => input !== story.boundary)),
    boundary: coverage([story.boundary]),
    grounded: { pass: !unsupported.length, evidence: (unsupported.length ? unsupported : tests).map(describe).join(' · ') },
    clarifies: { pass: !!question && question.length > 1 && question.endsWith('?'), evidence: question || `No question about “${story.open}”` },
    distinct: { pass: !repeated, evidence: repeated ? describe(repeated) : inputs },
  }
  return { checks, points: keys.filter(k => checks[k].pass).length }
}

export const prompts = {
  direct: 'Generate test cases and expected outcomes for this story.',
  riskFirst: 'Identify risks and ask about unresolved rules before proposing tests and expected outcomes.',
}
export type Strategy = keyof typeof prompts
export type Pair = Record<Strategy, Proposal>
export type Sample = Pair & { id: string, repeat?: Pair }
export const strategies = Object.keys(prompts) as Strategy[]

export function compare(stories: Story[], samples: Sample[]) {
  if (new Set(stories.map(s => s.id)).size !== stories.length || samples.length !== stories.length) {
    throw new Error('Expected one pair per story')
  }
  return stories.map(story => {
    const sample = samples.find(s => s.id === story.id)
    if (!sample?.direct || !sample.riskFirst) throw new Error(`Incomplete pair for ${story.id}`)
    const evaluate = (pair: Pair) => strategies.map(strategy => ({
      strategy, proposal: pair[strategy], ...grade(story, pair[strategy]),
    }))
    return { story, results: evaluate(sample), repeat: sample.repeat && evaluate(sample.repeat) }
  })
}
export type Comparison = ReturnType<typeof compare>[number]
export const names = { direct: 'Direct', riskFirst: 'Risk first' }

export function reviewNotes({ story, results }: Pick<Comparison, 'story' | 'results'>) {
  const notes: string[] = []
  if (results[0].points === results[1].points) {
    notes.push('Equal scores can hide different risks. Compare the missed checks before choosing a plan.')
  }
  for (const { strategy, checks } of results) {
    const issues = []
    if (!checks.boundary.pass) issues.push(`verify the expected result at ${story.boundary}`)
    if (!checks.neighbors.pass) issues.push('cover both sides of the limit')
    if (!checks.grounded.pass) issues.push('challenge the unsupported expectation')
    if (!checks.clarifies.pass) issues.push(`ask about “${story.open}”`)
    if (!checks.distinct.pass) issues.push('resolve repeated inputs')
    if (issues.length) notes.push(`For “${names[strategy]}”, ${issues.join(' and ')}.`)
  }
  return [...notes, story.review]
}
