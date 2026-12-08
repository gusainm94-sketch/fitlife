import { INGREDIENTS, NUTRIENT_KEYS } from './ingredients.js'

export const NUTRITION_DAILY_STORAGE_KEY = 'fitlife.nutrition-daily.v1'
export const NUTRITION_TARGETS_STORAGE_KEY = 'fitlife.nutrition-targets.v1'
export const NUTRITION_PLANS_STORAGE_KEY = 'fitlife.nutrition-plans.v1'

export const NUTRITION_MEAL_SLOTS = [
  { id: 'breakfast', label: 'Breakfast' },
  { id: 'morning-snack', label: 'Morning Snack' },
  { id: 'lunch', label: 'Lunch' },
  { id: 'evening-snack', label: 'Evening Snack' },
  { id: 'dinner', label: 'Dinner' },
]

export const NUTRITION_TARGET_FIELDS = [
  { key: 'caloriesKcal', label: 'Calories', unit: 'kcal', defaultValue: 2200, max: 10000 },
  { key: 'proteinG', label: 'Protein', unit: 'g', defaultValue: 120, max: 1000 },
  { key: 'carbsG', label: 'Carbohydrates', unit: 'g', defaultValue: 250, max: 2000 },
  { key: 'fatG', label: 'Fat', unit: 'g', defaultValue: 70, max: 1000 },
  { key: 'fiberG', label: 'Fibre', unit: 'g', defaultValue: 30, max: 500 },
  { key: 'sugarG', label: 'Sugar', unit: 'g', defaultValue: 50, max: 500 },
]

export const NUTRITION_DASHBOARD_KEYS = NUTRITION_TARGET_FIELDS.map(({ key }) => key)

export function emptyNutritionMeals() {
  return Object.fromEntries(NUTRITION_MEAL_SLOTS.map(({ id }) => [id, []]))
}

export function defaultNutritionTargets() {
  return Object.fromEntries(NUTRITION_TARGET_FIELDS.map(({ key, defaultValue }) => [key, defaultValue]))
}

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function round(value) {
  return Number(value.toFixed(1))
}

function validNutrients(nutrients) {
  return isObject(nutrients) && NUTRIENT_KEYS.every((key) => (
    nutrients[key] === null || nutrients[key] === undefined
      || (Number.isFinite(nutrients[key]) && nutrients[key] >= 0)
  ))
}

export function normalizeNutritionTargets(saved) {
  const value = isObject(saved) ? saved : {}
  return Object.fromEntries(NUTRITION_TARGET_FIELDS.map(({ key, defaultValue, max }) => {
    const number = Number(value[key])
    return [key, Number.isFinite(number) && number > 0 && number <= max ? number : defaultValue]
  }))
}

export function calculateFoodNutrition(food, grams) {
  const quantity = Number(grams)
  const nutrients = food?.nutrientsPer100g
  return Object.fromEntries(NUTRIENT_KEYS.map((key) => {
    const per100g = nutrients?.[key]
    return [key, Number.isFinite(quantity) && quantity >= 0 && Number.isFinite(per100g)
      ? round(per100g * quantity / 100)
      : null]
  }))
}

export function makeNutritionItem(food, grams, id = `nutrition-item:${window.crypto.randomUUID()}`) {
  const quantity = Number(grams)
  return {
    id,
    foodId: food.id,
    name: food.name,
    grams: quantity,
    category: food.category,
    preparation: food.preparation,
    custom: food.id.startsWith('custom:'),
    nutrientsPer100g: { ...(food.nutrientsPer100g ?? {}) },
    source: food.source ?? null,
  }
}

export function normalizeNutritionItems(saved) {
  if (!Array.isArray(saved)) return []
  const ids = new Set()
  return saved.filter((item) => {
    if (!isObject(item)
      || typeof item.id !== 'string'
      || ids.has(item.id)
      || typeof item.foodId !== 'string'
      || typeof item.name !== 'string'
      || !item.name.trim()
      || !Number.isFinite(item.grams)
      || item.grams <= 0
      || item.grams > 100000
      || !validNutrients(item.nutrientsPer100g)) return false
    ids.add(item.id)
    return true
  }).map((item) => ({
    ...item,
    grams: Number(item.grams),
    nutrientsPer100g: { ...item.nutrientsPer100g },
    source: item.source && typeof item.source === 'object' ? item.source : null,
  }))
}

export function calculateItemsTotals(items = []) {
  const rows = normalizeNutritionItems(items).map((item) => ({
    ...item,
    nutrition: calculateFoodNutrition({ nutrientsPer100g: item.nutrientsPer100g }, item.grams),
  }))
  return Object.fromEntries(NUTRIENT_KEYS.map((key) => [
    key,
    rows.length && rows.every(({ nutrition }) => Number.isFinite(nutrition[key]))
      ? round(rows.reduce((total, row) => total + row.nutrition[key], 0))
      : null,
  ]))
}

export function calculateDailyTotals(meals = {}) {
  const items = NUTRITION_MEAL_SLOTS.flatMap(({ id }) => Array.isArray(meals[id]) ? meals[id] : [])
  return calculateItemsTotals(items)
}

export function normalizeNutritionMeals(saved) {
  const value = isObject(saved) ? saved : {}
  return Object.fromEntries(NUTRITION_MEAL_SLOTS.map(({ id }) => [id, normalizeNutritionItems(value[id])]))
}

export function normalizeNutritionDailyRecord(saved, date) {
  const value = isObject(saved) ? saved : {}
  return {
    date,
    meals: normalizeNutritionMeals(value.meals),
    targets: normalizeNutritionTargets(value.targets),
  }
}

export function normalizeNutritionPlans(saved) {
  if (!Array.isArray(saved)) return []
  const ids = new Set()
  return saved.filter((plan) => {
    if (!isObject(plan)
      || typeof plan.id !== 'string'
      || ids.has(plan.id)
      || typeof plan.name !== 'string'
      || !plan.name.trim()
      || typeof plan.savedAt !== 'string'
      || !Number.isFinite(Date.parse(plan.savedAt))
      || !isObject(plan.meals)) return false
    ids.add(plan.id)
    return true
  }).map((plan) => ({
    ...plan,
    meals: normalizeNutritionMeals(plan.meals),
  }))
}

export function getNutritionFoodCatalog(customFoods = []) {
  return [
    ...INGREDIENTS.map((food) => ({ ...food, custom: false })),
    ...customFoods.map((food) => ({ ...food, custom: true })),
  ]
}

export function getFoodById(foodId, customFoods = []) {
  return getNutritionFoodCatalog(customFoods).find(({ id }) => id === foodId) ?? null
}

