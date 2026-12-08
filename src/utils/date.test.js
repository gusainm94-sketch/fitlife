import assert from 'node:assert/strict'
import test from 'node:test'
import { getGreeting } from './date.js'

function localDate(hour, minute = 0) {
  return new Date(2026, 0, 15, hour, minute)
}

test('getGreeting uses local time across all greeting windows', () => {
  const cases = [
    [localDate(4, 59), 'Good night'],
    [localDate(5), 'Good morning'],
    [localDate(11, 59), 'Good morning'],
    [localDate(12), 'Good afternoon'],
    [localDate(16, 59), 'Good afternoon'],
    [localDate(17), 'Good evening'],
    [localDate(20, 59), 'Good evening'],
    [localDate(21), 'Good night'],
    [localDate(23, 59), 'Good night'],
  ]

  for (const [date, expected] of cases) {
    assert.equal(getGreeting(date), expected)
  }
})
