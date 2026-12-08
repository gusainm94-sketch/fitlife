import { DAILY_WATER_GOAL_ML } from '../data/dailyTrackers.js'
import { normalizeFoodIntake } from '../data/foodIntake.js'
import { RUNNING_SESSIONS_STORAGE_KEY, normalizeRunningSessions } from '../data/running.js'
import { getCompletedWorkoutSessions, getWeekDateKeys } from './progress.js'
import { readLocalJson, writeLocalJson } from './localStorage.js'
import { WEEKDAYS } from '../data/workouts.js'
import { parseExerciseDuration } from '../data/calories.js'

export const ACHIEVEMENTS_STORAGE_KEY = 'fitlife.achievements.v2'
export const ACHIEVEMENT_UPDATE_EVENT = 'fitlife:achievements-updated'

export const DIFFICULTY_REWARDS = {
  Easy: { xp: 10, title: 'Rising Star' },
  Beginner: { xp: 25, title: 'Momentum Maker' },
  Intermediate: { xp: 50, title: 'Steady Striver' },
  Advanced: { xp: 100, title: 'Peak Chaser' },
  Expert: { xp: 200, title: 'Elite Performer' },
  Legendary: { xp: 500, title: 'Legendary Athlete' },
}

const definition = (id, category, name, description, icon, difficulty, target, label, metric, extra = {}) => ({
  id, category, name, description, icon, difficulty, target, label, metric,
  reward: DIFFICULTY_REWARDS[difficulty],
  ...extra,
})

export const ACHIEVEMENT_CATEGORIES = [
  'Workout Achievements',
  'Workout Streaks',
  'Workout Duration',
  'Fitness Tracker Achievements',
  'Personal Best Achievements',
  'Running Achievements',
]

export const ACHIEVEMENTS = [
  ...[
    ['First Workout', 1, 'Complete your first workout.', 'Easy'],
    ['Getting Started', 3, 'Complete 3 workouts.', 'Beginner'],
    ['Consistency Begins', 7, 'Complete 7 workouts.', 'Beginner'],
    ['Fitness Enthusiast', 15, 'Complete 15 workouts.', 'Intermediate'],
    ['Dedicated Athlete', 30, 'Complete 30 workouts.', 'Advanced'],
    ['Workout Warrior', 50, 'Complete 50 workouts.', 'Advanced'],
    ['Fitness Champion', 100, 'Complete 100 workouts.', 'Expert'],
    ['Elite Performer', 200, 'Complete 200 workouts.', 'Legendary'],
  ].map(([name, target, description, difficulty]) => definition(`workouts-${target}`, 'Workout Achievements', name, description, 'dumbbell', difficulty, target, 'workouts', 'completedWorkouts')),
  ...[
    ['First Step', 2, 'Exercise for 2 consecutive days.', 'Easy'],
    ['Building Habits', 3, 'Maintain a 3-day streak.', 'Beginner'],
    ['Consistent', 7, 'Maintain a 7-day streak.', 'Intermediate'],
    ['Unstoppable', 14, 'Maintain a 14-day streak.', 'Advanced'],
    ['Discipline Master', 30, 'Maintain a 30-day streak.', 'Expert'],
    ['Legendary Consistency', 60, 'Maintain a 60-day streak.', 'Legendary'],
    ['Ultimate Dedication', 100, 'Maintain a 100-day streak.', 'Legendary'],
  ].map(([name, target, description, difficulty]) => definition(`streak-${target}`, 'Workout Streaks', name, description, 'flame', difficulty, target, 'day streak', 'workoutStreak')),
  ...[
    ['Warm Up', 30, 'Complete 30 total workout minutes.', 'Easy'],
    ['Getting Stronger', 300, 'Complete 5 total workout hours.', 'Beginner'],
    ['Time Invested', 900, 'Complete 15 total workout hours.', 'Intermediate'],
    ['Fitness Machine', 1800, 'Complete 30 total workout hours.', 'Advanced'],
    ['Endurance Master', 3000, 'Complete 50 total workout hours.', 'Expert'],
    ['Legendary Athlete', 6000, 'Complete 100 total workout hours.', 'Legendary'],
  ].map(([name, target, description, difficulty]) => definition(`duration-${target}`, 'Workout Duration', name, description, 'clock', difficulty, target, 'minutes', 'workoutMinutes')),
  ...[
    ['Hydration Starter', 1, 'Reach your daily water goal once.', 'Easy', 'hydrationDays'],
    ['Hydration Habit', 7, 'Reach your water goal for 7 days.', 'Intermediate', 'hydrationDays'],
    ['Hydration Champion', 30, 'Reach your water goal for 30 days.', 'Advanced', 'hydrationDays'],
    ['Nutrition Beginner', 1, 'Log your first meal.', 'Easy', 'nutritionDays'],
    ['Nutrition Tracker', 7, 'Log meals for 7 days.', 'Intermediate', 'nutritionDays'],
    ['Nutrition Expert', 30, 'Log meals for 30 days.', 'Advanced', 'nutritionDays'],
    ['Progress Begins', 1, 'Record your first progress entry.', 'Easy', 'progressDays'],
    ['Tracking Consistency', 7, 'Record progress for 7 days.', 'Intermediate', 'progressDays'],
    ['Progress Master', 30, 'Maintain progress records for 30 days.', 'Advanced', 'progressDays'],
  ].map(([name, target, description, difficulty, metric]) => definition(`tracker-${metric}-${target}`, 'Fitness Tracker Achievements', name, description, metric === 'hydrationDays' ? 'droplets' : metric === 'nutritionDays' ? 'utensils' : 'chart', difficulty, target, 'days', metric)),
  ...[
    ['First Milestone', 1, 'Complete your first personal best.', 'Easy'],
    ['Improving', 2, 'Beat a previous workout record.', 'Beginner'],
    ['Stronger Every Day', 5, 'Achieve 5 personal bests.', 'Intermediate'],
    ['Peak Performance', 10, 'Achieve 10 personal bests.', 'Advanced'],
    ['Record Breaker', 25, 'Achieve 25 personal bests.', 'Expert'],
  ].map(([name, target, description, difficulty]) => definition(`pb-${target}`, 'Personal Best Achievements', name, description, 'trophy', difficulty, target, 'personal bests', 'personalBests', { note: 'Based on progressive bests in saved running records.' })),
  ...[
    ['First Run', 1, 'Reach 1 km across saved running sessions.', 'Easy', 'Common', 'totalDistanceKm'],
    ['First Milestone', 5, 'Reach 5 km across saved running sessions.', 'Beginner', 'Bronze', 'totalDistanceKm'],
    ['Distance Runner', 10, 'Reach 10 km across saved running sessions.', 'Intermediate', 'Silver', 'totalDistanceKm'],
    ['Endurance Runner', 20, 'Reach 20 km across saved running sessions.', 'Advanced', 'Gold', 'totalDistanceKm'],
    ['Distance Champion', 30, 'Reach 30 km across saved running sessions.', 'Expert', 'Diamond', 'totalDistanceKm'],
    ['Elite Runner', 50, 'Reach 50 km across saved running sessions.', 'Expert', 'Platinum', 'totalDistanceKm'],
    ['Legendary Runner', 100, 'Reach 100 km across saved running sessions.', 'Legendary', 'Legendary', 'totalDistanceKm'],
  ].map(([name, target, description, difficulty, badge, metric]) => definition(`running-total-${target}`, 'Running Achievements', name, description, 'footprints', difficulty, target, 'km cumulative', metric, { badge, runningType: 'cumulative' })),
  ...[
    ['Single Run · 5 km', 5, 'Complete a single 5 km run.', 'Beginner'],
    ['Single Run · 10 km', 10, 'Complete a single 10 km run.', 'Intermediate'],
    ['Single Run · 20 km', 20, 'Complete a single 20 km run.', 'Advanced'],
    ['Single Run · 30 km', 30, 'Complete a single 30 km run.', 'Expert'],
  ].map(([name, target, description, difficulty]) => definition(`running-single-${target}`, 'Running Achievements', name, description, 'footprints', difficulty, target, 'km single run', 'longestRunKm', { runningType: 'individual' })),
]

function isDateKey(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function dateKeyForWorkoutSession(session) {
  if (!session || !isDateKey(session.weekId)) return null
  const dayIndex = WEEKDAYS.findIndex(({ id }) => id === session.dayId)
  return dayIndex < 0 ? null : getWeekDateKeys(session.weekId)[dayIndex]
}

function longestStreak(dateKeys) {
  const sorted = [...new Set(dateKeys.filter(isDateKey))].sort()
  let longest = 0
  let current = 0
  let previous = null
  for (const dateKey of sorted) {
    const date = new Date(`${dateKey}T00:00:00`)
    const previousDate = previous ? new Date(`${previous}T00:00:00`) : null
    current = previousDate && Math.round((date - previousDate) / 86400000) === 1 ? current + 1 : 1
    longest = Math.max(longest, current)
    previous = dateKey
  }
  return longest
}

function uniqueDates(records) {
  return [...new Set(records.filter((record) => isDateKey(record?.date)).map((record) => record.date))]
}

function getHydrationDates(waterHistory, waterRecord) {
  const records = Object.values(waterHistory ?? {}).filter((record) => isDateKey(record?.date))
  if (waterRecord?.date && waterRecord?.data) records.push(waterRecord)
  return [...new Set(records.filter(({ data }) => Number(data?.totalMl) >= DAILY_WATER_GOAL_ML).map(({ date }) => date))]
}

function getWorkoutMinutes(workoutCompletions, fitnessTrackerRecords, runningSessions) {
  const planMinutes = (Array.isArray(workoutCompletions) ? workoutCompletions : []).reduce((total, record) => {
    const duration = parseExerciseDuration(record?.exercise?.duration)
    return total + (duration ?? 0)
  }, 0)
  const trackerMinutes = (Array.isArray(fitnessTrackerRecords) ? fitnessTrackerRecords : []).reduce((total, record) => (
    total + (Number.isFinite(record?.workoutMinutes) ? record.workoutMinutes : 0)
  ), 0)
  const runningMinutes = (Array.isArray(runningSessions) ? runningSessions : []).reduce((total, session) => (
    total + (Number.isFinite(session?.durationSeconds) ? session.durationSeconds / 60 : 0)
  ), 0)
  return Math.round((planMinutes + trackerMinutes + runningMinutes) * 10) / 10
}

function getPersonalBestCount(runningSessions) {
  let best = 0
  let count = 0
  const ordered = [...runningSessions].sort((a, b) => Date.parse(a.finishedAt) - Date.parse(b.finishedAt))
  for (const session of ordered) {
    if (session.distanceKm > best) {
      count += 1
      best = session.distanceKm
    }
  }
  return count
}

export function getAchievementMetrics({
  workoutProgress = {},
  workoutCompletions = [],
  fitnessTrackerRecords = [],
  waterRecord,
  waterHistory = {},
  foodIntake = [],
  runningSessions = [],
} = {}) {
  const sessions = getCompletedWorkoutSessions(workoutProgress)
  const workoutDates = sessions.map(dateKeyForWorkoutSession).filter(Boolean)
  const safeRuns = normalizeRunningSessions(runningSessions)
  const safeFood = normalizeFoodIntake(foodIntake)
  const mealDates = [...new Set(safeFood.map(({ date }) => date).filter(isDateKey))]
  const progressDates = uniqueDates(fitnessTrackerRecords)
  const totalDistanceKm = Number(safeRuns.reduce((total, run) => total + run.distanceKm, 0).toFixed(3))
  const longestRunKm = safeRuns.reduce((max, run) => Math.max(max, run.distanceKm), 0)

  return {
    completedWorkouts: sessions.length,
    workoutStreak: longestStreak(workoutDates),
    workoutMinutes: getWorkoutMinutes(workoutCompletions, fitnessTrackerRecords, safeRuns),
    hydrationDays: getHydrationDates(waterHistory, waterRecord).length,
    nutritionDays: mealDates.length,
    progressDays: progressDates.length,
    personalBests: getPersonalBestCount(safeRuns),
    totalDistanceKm,
    longestRunKm,
  }
}

export function getAchievementProgress(context = {}) {
  const metrics = getAchievementMetrics(context)
  return Object.fromEntries(ACHIEVEMENTS.map((achievement) => ({
    id: achievement.id,
    progress: {
      current: Number(metrics[achievement.metric] ?? 0),
      target: achievement.target,
      label: achievement.label,
      percent: Math.min(100, Math.round((Number(metrics[achievement.metric] ?? 0) / achievement.target) * 100)),
    },
  })).map(({ id, progress }) => [id, progress]))
}

export function getEligibleAchievementIds(context = {}) {
  const progress = getAchievementProgress(context)
  return ACHIEVEMENTS.filter(({ id }) => progress[id].current >= progress[id].target).map(({ id }) => id)
}

function normalizeAchievementState(saved) {
  const records = Array.isArray(saved) ? saved.map((id) => ({ id, unlockedAt: new Date().toISOString() })) : saved?.unlocked
  if (!Array.isArray(records)) return []
  const seen = new Set()
  return records.filter((record) => {
    if (!record || typeof record.id !== 'string' || !ACHIEVEMENTS.some(({ id }) => id === record.id) || seen.has(record.id)) return false
    if (typeof record.unlockedAt !== 'string' || !Number.isFinite(Date.parse(record.unlockedAt))) return false
    seen.add(record.id)
    return true
  })
}

export function loadAchievementRecords() {
  return normalizeAchievementState(readLocalJson(ACHIEVEMENTS_STORAGE_KEY, { unlocked: [] }))
}

export function getAchievementRecordMap() {
  return new Map(loadAchievementRecords().map((record) => [record.id, record]))
}

export function syncAchievementState(context = {}) {
  const existing = loadAchievementRecords()
  const existingIds = new Set(existing.map(({ id }) => id))
  const newlyUnlocked = getEligibleAchievementIds(context)
    .filter((id) => !existingIds.has(id))
    .map((id) => ({ id, unlockedAt: new Date().toISOString() }))
  if (!newlyUnlocked.length) return { records: existing, newlyUnlocked: [] }

  const records = [...existing, ...newlyUnlocked]
  if (!writeLocalJson(ACHIEVEMENTS_STORAGE_KEY, { unlocked: records })) return { records: existing, newlyUnlocked: [] }
  window.dispatchEvent(new Event(ACHIEVEMENT_UPDATE_EVENT))
  return { records, newlyUnlocked }
}

export function getAchievementRewardTotal(records = loadAchievementRecords()) {
  const recordsById = new Set(records.map(({ id }) => id))
  return ACHIEVEMENTS.reduce((total, achievement) => total + (recordsById.has(achievement.id) ? achievement.reward.xp : 0), 0)
}

export function loadRunningSessions() {
  return normalizeRunningSessions(readLocalJson(RUNNING_SESSIONS_STORAGE_KEY, []))
}
