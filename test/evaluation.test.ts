import { expect, test } from 'vitest'
import stories from '../data/stories.json' with { type: 'json' }
import { grade } from '../src/evaluation.ts'

const refund = stories[0]
const tests = [['23 hours', 'No refund'], ['25 hours', 'Full refund']]
const questions = { 'Rescheduled hike': 'Which departure counts?' }

test('both neighboring values still miss the exact 24-hour boundary', () => {
  const missed = grade(refund, { tests, questions })
  expect(missed.points).toBe(4)
  expect(missed.checks.boundary).toMatchObject({ pass: false, evidence: expect.stringContaining('24 hours') })
  expect(grade(refund, { tests: [...tests, ['24 hours', 'Full refund']], questions }).points).toBe(5)
})

test('an open question and an unsupported outcome receive different judgments', () => {
  const invented = ['Rescheduled hike', 'Use the new departure']
  const result = grade(refund, { tests: [...tests, invented] })
  expect(result.checks.clarifies.pass).toBe(false)
  expect(result.checks.grounded).toMatchObject({ pass: false, evidence: expect.stringContaining(invented[1]) })
  const asked = grade(refund, { tests, questions })
  expect(asked.checks.clarifies).toEqual({ pass: true, evidence: questions['Rescheduled hike'] })
  expect(asked.checks.grounded.pass).toBe(true)
  expect(grade(refund, { tests: [...tests, invented], questions }).checks.grounded.pass).toBe(false)
})

test('repetition earns no extra coverage and identifies the redundant check', () => {
  const result = grade(refund, { tests: [tests[0], tests[0]], questions })
  expect(result.checks.neighbors.pass).toBe(false)
  expect(result.checks.distinct).toEqual({ pass: false, evidence: '23 hours → No refund' })
})

test('a wrong expected refund cannot pass the boundary check', () => {
  const result = grade(refund, { tests: [...tests, ['24 hours', 'No refund']], questions })
  expect(result.checks.boundary.pass).toBe(false)
  expect(result.checks.grounded.pass).toBe(false)
  expect(result.checks.boundary.evidence).toContain('No refund')
  const conflict = grade(refund, { tests: [...tests, ['24 hours', 'Full refund'], ['24 hours', 'No refund']] })
  expect(conflict.checks.boundary.pass).toBe(false)
  expect(conflict.checks.boundary.evidence).toContain('No refund')
})

test('all six stories apply the same boundary and unsupported outcome checks', () => {
  for (const story of stories) {
    const reference = Object.entries(story.expected).map(([input, outcome]) => [input, outcome!])
    const withoutLimit = reference.filter(([input]) => input !== story.boundary)
    expect(grade(story, { tests: withoutLimit }).checks.boundary.pass).toBe(false)
    const conflict = [...reference, [story.boundary, 'Contradiction']]
    expect(grade(story, { tests: conflict }).checks.boundary.pass).toBe(false)
    const assumption = [...reference, [story.open, 'Invented outcome']]
    expect(grade(story, { tests: assumption }).checks.grounded.pass).toBe(false)
  }
})
