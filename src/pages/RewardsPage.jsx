import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { Award, ChartNoAxesCombined, Check, Clock3, Dumbbell, Droplets, Flame, Footprints, LockKeyhole, Medal, Sparkles, Trophy, Utensils } from 'lucide-react'
import { useAppData } from '../hooks/useAppData.js'
import { useDailyRecord } from '../hooks/useDailyRecord.js'
import { HABITS_STORAGE_KEY, WATER_STORAGE_KEY, createHabitCompletions, createWaterIntake, isHabitCompletions, isWaterIntake } from '../data/dailyTrackers.js'
import { FOOD_INTAKE_STORAGE_KEY, normalizeFoodIntake } from '../data/foodIntake.js'
import { RUNNING_UPDATE_EVENT } from '../data/running.js'
import { formatToday } from '../utils/date.js'
import { getAccountStorageKey, readLocalJson } from '../utils/localStorage.js'
import {
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_UPDATE_EVENT,
  ACHIEVEMENTS,
  DIFFICULTY_REWARDS,
  getAchievementProgress,
  getAchievementRewardTotal,
  loadAchievementRecords,
  syncAchievementState,
} from '../utils/achievements.js'

const DIFFICULTIES = Object.keys(DIFFICULTY_REWARDS)
const badgeIcons = { chart: ChartNoAxesCombined, clock: Clock3, dumbbell: Dumbbell, droplets: Droplets, flame: Flame, footprints: Footprints, trophy: Trophy, utensils: Utensils }
const runningBadgeIcons = { Common: Footprints, Bronze: Medal, Silver: Award, Gold: Trophy, Diamond: Sparkles, Platinum: Medal, Legendary: Trophy }
const badgeClasses = { Common: 'common', Bronze: 'bronze', Silver: 'silver', Gold: 'gold', Diamond: 'diamond', Platinum: 'platinum', Legendary: 'legendary' }

function subscribeToAchievements(onChange) {
  window.addEventListener(ACHIEVEMENT_UPDATE_EVENT, onChange)
  window.addEventListener(RUNNING_UPDATE_EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(ACHIEVEMENT_UPDATE_EVENT, onChange)
    window.removeEventListener(RUNNING_UPDATE_EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

function getAchievementSnapshot() {
  try { return window.localStorage.getItem(getAccountStorageKey('fitlife.achievements.v2')) ?? '{"unlocked":[]}' } catch { return '{"unlocked":[]}' }
}

function getRunningSnapshot() {
  try { return window.localStorage.getItem(getAccountStorageKey('fitlife.running-sessions.v1')) ?? '[]' } catch { return '[]' }
}

function parseSnapshot(snapshot, fallback) {
  try { return JSON.parse(snapshot) } catch { return fallback }
}

function displayCurrent(value, achievement) {
  if (achievement.label.includes('km')) return Number(value).toFixed(2)
  return Number.isInteger(value) ? value.toLocaleString() : Number(value).toFixed(1)
}

function formatUnlockDate(value) {
  return value ? new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(value)) : 'Completion date saved'
}

function FilterButton({ active, label, onClick }) {
  return <button className={`achievement-filter-button${active ? ' active' : ''}`} type="button" aria-pressed={active} onClick={onClick}>{label}</button>
}

function AchievementCard({ achievement, progress, record }) {
  const isComplete = Boolean(record)
  const percent = Math.min(100, progress?.percent ?? 0)
  const Icon = achievement.badge ? runningBadgeIcons[achievement.badge] : badgeIcons[achievement.icon] ?? Award
  const badgeClass = achievement.badge ? ` badge-${badgeClasses[achievement.badge] ?? 'common'}` : ''
  return (
    <article className={`panel achievement-card-v2${isComplete ? ' is-complete' : ''}${achievement.badge ? badgeClass : ''}`}>
      <div className="achievement-card-v2-top">
        <span className={`achievement-emblem${achievement.badge ? badgeClass : ''}`}><Icon size={19} /></span>
        <span className={`achievement-difficulty difficulty-${achievement.difficulty.toLowerCase()}`}>{achievement.difficulty}</span>
        <span className={`achievement-card-state${isComplete ? ' complete' : ''}`}>{isComplete ? <><Check size={12} /> Completed</> : <><LockKeyhole size={11} /> Locked</>}</span>
      </div>
      <div className="achievement-card-v2-heading"><div><span className="achievement-card-category">{achievement.category}</span><h3>{achievement.name}</h3><p>{achievement.description}</p>{achievement.runningType && <span className="achievement-scope-label">{achievement.runningType === 'individual' ? 'Individual run record' : 'Cumulative running distance'}</span>}</div>{achievement.badge && <span className={`running-badge-label${badgeClass}`}>{achievement.badge}</span>}</div>
      <div className="achievement-progress-copy"><span>{displayCurrent(Math.min(progress?.current ?? 0, achievement.target), achievement)} / {achievement.target} {achievement.label}</span><strong>{percent}%</strong></div>
      <div className="achievement-progress-bar" role="progressbar" aria-label={`${achievement.name} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}><span style={{ width: `${percent}%` }} /></div>
      <div className="achievement-card-footer"><span className="achievement-reward"><Sparkles size={13} /> {isComplete ? `+${achievement.reward.xp} XP · ${achievement.reward.title}` : `Reward: ${achievement.reward.xp} XP`}</span>{isComplete && <span className="achievement-unlocked-date">Unlocked {formatUnlockDate(record.unlockedAt)}</span>}</div>
    </article>
  )
}

export default function RewardsPage() {
  const { workoutProgress, workoutCompletions, fitnessTrackerRecords } = useAppData()
  const { data: water, history: waterHistory } = useDailyRecord(WATER_STORAGE_KEY, createWaterIntake, isWaterIntake)
  useDailyRecord(HABITS_STORAGE_KEY, createHabitCompletions, isHabitCompletions)
  const achievementSnapshot = useSyncExternalStore(subscribeToAchievements, getAchievementSnapshot, () => '{"unlocked":[]}')
  const runningSnapshot = useSyncExternalStore(subscribeToAchievements, getRunningSnapshot, () => '[]')
  const [statusFilter, setStatusFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [difficultyFilter, setDifficultyFilter] = useState('all')
  const [newlyUnlocked, setNewlyUnlocked] = useState([])

  const runningSessions = useMemo(() => parseSnapshot(runningSnapshot, []), [runningSnapshot])
  const foodIntake = useMemo(() => normalizeFoodIntake(readLocalJson(FOOD_INTAKE_STORAGE_KEY, [])), [])
  const context = useMemo(() => ({ workoutProgress, workoutCompletions, fitnessTrackerRecords, waterRecord: { data: water }, waterHistory, foodIntake, runningSessions }), [workoutProgress, workoutCompletions, fitnessTrackerRecords, water, waterHistory, foodIntake, runningSessions])
  const progressById = useMemo(() => getAchievementProgress(context), [context])
  const achievementRecords = useMemo(() => {
    if (!achievementSnapshot) return []
    return loadAchievementRecords()
  }, [achievementSnapshot])
  const recordById = useMemo(() => new Map(achievementRecords.map((record) => [record.id, record])), [achievementRecords])

  useEffect(() => {
    const result = syncAchievementState(context)
    if (!result.newlyUnlocked.length) return undefined
    const showTimer = window.setTimeout(() => setNewlyUnlocked(result.newlyUnlocked.map(({ id }) => ACHIEVEMENTS.find((achievement) => achievement.id === id)).filter(Boolean)), 0)
    const clearTimer = window.setTimeout(() => setNewlyUnlocked([]), 7000)
    return () => { window.clearTimeout(showTimer); window.clearTimeout(clearTimer) }
  }, [context])

  const filteredAchievements = useMemo(() => ACHIEVEMENTS.filter((achievement) => {
    const record = recordById.get(achievement.id)
    const current = progressById[achievement.id]?.current ?? 0
    const statusMatches = statusFilter === 'all' || (statusFilter === 'completed' && record) || (statusFilter === 'in-progress' && !record && current > 0 && current < achievement.target) || (statusFilter === 'locked' && !record && current === 0)
    return statusMatches && (categoryFilter === 'all' || achievement.category === categoryFilter) && (difficultyFilter === 'all' || achievement.difficulty === difficultyFilter)
  }), [categoryFilter, difficultyFilter, progressById, recordById, statusFilter])

  const completedCount = achievementRecords.length
  const totalXp = getAchievementRewardTotal(achievementRecords)
  const highestDifficulty = DIFFICULTIES.slice().reverse().find((difficulty) => achievementRecords.some(({ id }) => ACHIEVEMENTS.find((achievement) => achievement.id === id)?.difficulty === difficulty)) ?? 'None yet'
  const recentRewards = achievementRecords.slice().sort((a, b) => Date.parse(b.unlockedAt) - Date.parse(a.unlockedAt)).slice(0, 4)
  const inProgressCount = ACHIEVEMENTS.filter(({ id, target }) => !recordById.has(id) && (progressById[id]?.current ?? 0) > 0 && (progressById[id]?.current ?? 0) < target).length

  return (
    <div className="page-content rewards-page rewards-page-v2">
      <header className="progress-page-heading"><div><p className="eyebrow">{formatToday({ year: 'numeric' })}</p><h1>Achievements &amp; Rewards</h1><p className="workout-page-subtitle">Build momentum from every saved workout, tracker entry, and run.</p></div><span className="date-pill"><Trophy size={14} /> {completedCount} of {ACHIEVEMENTS.length} completed</span></header>
      {newlyUnlocked.length > 0 && <aside className="achievement-toast" role="status" aria-live="polite"><span className="achievement-toast-icon"><Award size={18} /></span><div><strong>Achievement unlocked!</strong><p>{newlyUnlocked.map(({ name }) => name).join(' · ')}</p></div><span>+{newlyUnlocked.reduce((total, achievement) => total + achievement.reward.xp, 0)} XP</span></aside>}
      <section className="achievement-summary-grid" aria-label="Achievement summary"><article className="panel achievement-summary-card"><span className="achievement-summary-icon"><Sparkles size={17} /></span><div><small>Total XP earned</small><strong>{totalXp.toLocaleString()} <em>XP</em></strong><span>From completed achievements</span></div></article><article className="panel achievement-summary-card"><span className="achievement-summary-icon"><Trophy size={17} /></span><div><small>Achievements unlocked</small><strong>{completedCount} <em>/ {ACHIEVEMENTS.length}</em></strong><span>{ACHIEVEMENTS.length - completedCount} remaining</span></div></article><article className="panel achievement-summary-card"><span className="achievement-summary-icon"><Medal size={17} /></span><div><small>Highest difficulty</small><strong>{highestDifficulty}</strong><span>{inProgressCount} milestones in progress</span></div></article></section>
      <section className="panel rewards-intro rewards-intro-v2"><span className="rewards-intro-icon"><Award size={21} /></span><div><strong>Progress from real activity</strong><p>Only saved FitLife records count. Progress is capped at 100%, rewards are awarded once, and lifetime milestones survive daily resets.</p></div></section>
      <section className="achievement-rewards-area" aria-labelledby="recent-rewards-title"><div className="achievement-section-heading"><div><p className="eyebrow">Your reward cabinet</p><h2 id="recent-rewards-title">Recently unlocked rewards</h2></div><span>{recentRewards.length ? `${recentRewards.length} latest` : 'No rewards yet'}</span></div>{recentRewards.length ? <div className="recent-rewards-list">{recentRewards.map((record) => { const achievement = ACHIEVEMENTS.find(({ id }) => id === record.id); return achievement ? <div className="recent-reward" key={record.id}><span className="recent-reward-icon"><Check size={15} /></span><div><strong>{achievement.name}</strong><span>{achievement.reward.title} · {formatUnlockDate(record.unlockedAt)}</span></div><b>+{achievement.reward.xp} XP</b></div> : null })}</div> : <p className="achievement-empty">Complete a saved milestone to start your reward history.</p>}</section>
      <section className="achievement-filter-panel panel" aria-label="Achievement filters"><div className="achievement-filter-row"><div className="achievement-filter-group"><span>View</span>{[['all', 'All'], ['in-progress', 'In Progress'], ['completed', 'Completed'], ['locked', 'Locked']].map(([value, label]) => <FilterButton key={value} active={statusFilter === value} onClick={() => setStatusFilter(value)} label={label} />)}</div><label>Category<select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="all">All categories</option>{ACHIEVEMENT_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label><label>Difficulty<select value={difficultyFilter} onChange={(event) => setDifficultyFilter(event.target.value)}><option value="all">All difficulties</option>{DIFFICULTIES.map((difficulty) => <option key={difficulty}>{difficulty}</option>)}</select></label></div></section>
      <section className="achievement-list-section" aria-labelledby="achievement-list-title"><div className="achievement-section-heading"><div><p className="eyebrow">Milestone roadmap</p><h2 id="achievement-list-title">{filteredAchievements.length} achievement{filteredAchievements.length === 1 ? '' : 's'}</h2></div><span>Easy → Legendary</span></div>{filteredAchievements.length ? <div className="achievement-grid-v2">{filteredAchievements.map((achievement) => <AchievementCard key={achievement.id} achievement={achievement} progress={progressById[achievement.id]} record={recordById.get(achievement.id)} />)}</div> : <div className="panel achievement-empty"><strong>No achievements match these filters.</strong><span>Try All or choose another category.</span></div>}</section>
    </div>
  )
}
