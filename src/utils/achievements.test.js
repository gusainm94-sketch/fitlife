import assert from 'node:assert/strict'
import test from 'node:test'
import { WEEKDAYS, WEEKLY_WORKOUTS } from '../data/workouts.js'
import {
  ACHIEVEMENTS,
  ACHIEVEMENTS_STORAGE_KEY,
  getAchievementMetrics,
  getAchievementProgress,
  getAchievementRewardTotal,
  loadAchievementRecords,
  syncAchievementState,
} from './achievements.js'

function completedHomeWorkout(weekId, dayIndex = 0) {
  const dayId = WEEKDAYS[dayIndex].id
  return { home: { [weekId]: { [dayId]: Object.fromEntries(WEEKLY_WORKOUTS.home[dayIndex].exercises.map(({ id }) => [id, true])) } } }
}

function run(id, distanceKm, finishedAt) {
  return { id, startedAt: finishedAt, finishedAt, distanceKm, durationSeconds: 300, caloriesKcal: null, trackingMethod: 'manual', acceptedPoints: null }
}

test('achievement metrics use saved workout, tracker, water, meal, and running records', () => {
  const runningSessions = [run('run-1', 5, '2026-11-01T08:00:00.000Z'), run('run-2', 2, '2026-11-02T08:00:00.000Z')]
  const metrics = getAchievementMetrics({
    workoutProgress: completedHomeWorkout('2026-11-02'),
    workoutCompletions: [{ exercise: { duration: '30 minutes' } }],
    fitnessTrackerRecords: [{ id: 'tracker-1', date: '2026-11-02', workoutMinutes: 40 }],
    waterHistory: { first: { date: '2026-11-02', data: { totalMl: 2000 } } },
    foodIntake: [],
    runningSessions,
  })

  assert.equal(metrics.completedWorkouts, 1)
  assert.equal(metrics.workoutMinutes, 80)
  assert.equal(metrics.hydrationDays, 1)
  assert.equal(metrics.totalDistanceKm, 7)
  assert.equal(metrics.longestRunKm, 5)
  assert.equal(metrics.personalBests, 1)
})

test('achievement progress is capped and maps real metrics to requested thresholds', () => {
  const progress = getAchievementProgress({ runningSessions: [run('run-1', 2, '2026-11-01T08:00:00.000Z'), run('run-2', 8, '2026-11-02T08:00:00.000Z')] })
  assert.equal(progress['running-total-5'].current, 10)
  assert.equal(progress['running-total-5'].percent, 100)
  assert.equal(progress['running-total-10'].percent, 100)
  assert.equal(progress['running-single-5'].percent, 100)
  assert.equal(progress['running-single-20'].percent, 40)
  assert.equal(ACHIEVEMENTS.length, 46)
})

test('achievement sync persists completion dates and awards XP only once per account', () => {
  const storage = {}
  globalThis.window = {
    localStorage: {
      getItem(key) { return storage[key] ?? null },
      setItem(key, value) { storage[key] = value },
    },
    dispatchEvent() {},
  }
  try {
    const context = { runningSessions: [run('run-1', 1, '2026-11-01T08:00:00.000Z')] }
    const first = syncAchievementState(context)
    const second = syncAchievementState(context)
    assert.deepEqual(first.newlyUnlocked.map(({ id }) => id), ['pb-1', 'running-total-1'])
    assert.deepEqual(second.newlyUnlocked, [])
    assert.equal(loadAchievementRecords().length, 2)
    assert.deepEqual(JSON.parse(storage[ACHIEVEMENTS_STORAGE_KEY]).unlocked.map(({ id }) => id), ['pb-1', 'running-total-1'])
    assert.equal(getAchievementRewardTotal(first.records), 20)
  } finally {
    delete globalThis.window
  }
})
