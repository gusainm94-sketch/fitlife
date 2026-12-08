import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, Calculator, Check, ChevronDown, Info, Minus, Plus, Save, Search, Target, Trash2, Utensils } from 'lucide-react'
import { CUSTOM_INGREDIENTS_STORAGE_KEY, FOOD_CATEGORIES, NUTRIENT_KEYS, NUTRIENT_LABELS, normalizeCustomIngredients, validateCustomIngredient } from '../data/ingredients.js'
import { NUTRITION_DAILY_STORAGE_KEY, NUTRITION_MEAL_SLOTS, NUTRITION_PLANS_STORAGE_KEY, NUTRITION_TARGET_FIELDS, NUTRITION_TARGETS_STORAGE_KEY, calculateDailyTotals, calculateFoodNutrition, calculateItemsTotals, defaultNutritionTargets, emptyNutritionMeals, getNutritionFoodCatalog, makeNutritionItem, normalizeNutritionDailyRecord, normalizeNutritionPlans, normalizeNutritionTargets } from '../data/nutrition.js'
import { loadDailyRecord, saveDailyRecord } from '../utils/dailyRecords.js'
import { getTodayKey } from '../utils/date.js'
import { readLocalJson, writeLocalJson } from '../utils/localStorage.js'
import { useAppData } from '../hooks/useAppData.js'

const ACTIVITY_LEVELS = [
  { id: 'sedentary', label: 'Sedentary', factor: 1.2 },
  { id: 'light', label: 'Lightly active', factor: 1.375 },
  { id: 'moderate', label: 'Moderately active', factor: 1.55 },
  { id: 'high', label: 'Very active', factor: 1.725 },
  { id: 'athlete', label: 'Extra active', factor: 1.9 },
]
const GOAL_ADJUSTMENTS = { 'Weight Loss': -300, 'Muscle Gain': 250, 'Maintain Fitness': 0, 'General Fitness': 0 }
const customNutrientFields = [['caloriesKcal', 'Calories', 'kcal'], ['proteinG', 'Protein', 'g'], ['carbsG', 'Carbohydrates', 'g'], ['fatG', 'Total fat', 'g'], ['fiberG', 'Fibre', 'g'], ['sugarG', 'Sugar', 'g'], ['saturatedFatG', 'Saturated fat', 'g'], ['sodiumMg', 'Sodium', 'mg']]

function numberOrNull(value) {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : null
}

function format(value, suffix = '') {
  return value === null ? 'Not set' : `${Math.round(value).toLocaleString()}${suffix}`
}

function formatNutrient(value, key) {
  if (!Number.isFinite(value)) return '—'
  const digits = key === 'sodiumMg' || key === 'caloriesKcal' ? 0 : 1
  return `${value.toLocaleString(undefined, { maximumFractionDigits: digits })} ${key === 'caloriesKcal' ? 'kcal' : key === 'sodiumMg' ? 'mg' : 'g'}`
}

function NutrientGrid({ totals, className = '' }) {
  return <dl className={`nutrition-feature-grid ${className}`}>{NUTRIENT_KEYS.map((key) => <div key={key}><dt>{NUTRIENT_LABELS[key]}</dt><dd>{formatNutrient(totals[key], key)}</dd></div>)}</dl>
}

function SummaryCard({ field, consumed, target }) {
  const known = Number.isFinite(consumed) && Number.isFinite(target)
  const percent = known ? Math.round((consumed / target) * 100) : 0
  const exceeded = known && consumed > target
  const remaining = known ? target - consumed : null
  return <article className={`nutrition-summary-card${exceeded ? ' exceeded' : ''}`}><div className="nutrition-summary-card-top"><span>{field.label}</span><Target size={14} /></div><strong>{known ? formatNutrient(consumed, field.key) : '—'}</strong><p>{known ? `${formatNutrient(target, field.key)} target` : 'Target not set'}</p><div className="nutrition-progress-track" aria-label={`${field.label} progress`}><span style={{ width: `${Math.min(percent, 100)}%` }} /></div><small>{exceeded ? `${formatNutrient(Math.abs(remaining), field.key)} over target` : `${formatNutrient(Math.max(remaining ?? 0, 0), field.key)} remaining`} · {percent}%</small></article>
}

function PersonalEstimate({ profile }) {
  const [form, setForm] = useState(() => ({ height: profile.height == null ? '' : String(profile.height), weight: profile.weight == null ? '' : String(profile.weight), age: profile.age == null ? '' : String(profile.age), gender: profile.gender || '', activity: profile.fitnessLevel === 'Advanced' ? 'high' : profile.fitnessLevel === 'Intermediate' ? 'moderate' : 'light', goal: profile.goal || 'General Fitness' }))
  const values = useMemo(() => {
    const height = numberOrNull(form.height); const weight = numberOrNull(form.weight); const age = numberOrNull(form.age)
    if (!height || !weight || !age) return { bmi: null, bmr: null, maintenance: null, target: null }
    const bmr = 10 * weight + 6.25 * height - 5 * age + (form.gender === 'Male' ? 5 : form.gender === 'Female' ? -161 : -78)
    const activity = ACTIVITY_LEVELS.find(({ id }) => id === form.activity) ?? ACTIVITY_LEVELS[1]
    const maintenance = bmr * activity.factor
    return { bmi: weight / ((height / 100) ** 2), bmr, maintenance, target: maintenance + (GOAL_ADJUSTMENTS[form.goal] ?? 0) }
  }, [form])
  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
  return <details className="panel nutrition-estimates-panel"><summary><span><Calculator size={15} /> Personal estimates</span><ChevronDown size={15} /></summary><div className="nutrition-estimates-content"><p className="nutrition-section-copy">BMI, BMR and maintenance estimates remain available here. Editing these fields does not change your saved profile.</p><div className="nutrition-calculator-form"><label>Height<input name="height" type="number" min="100" max="250" step="0.1" value={form.height} onChange={update} placeholder="cm" /><small>cm</small></label><label>Weight<input name="weight" type="number" min="30" max="350" step="0.1" value={form.weight} onChange={update} placeholder="kg" /><small>kg</small></label><label>Age<input name="age" type="number" min="13" max="120" step="1" value={form.age} onChange={update} placeholder="years" /><small>years</small></label><label>Gender<select name="gender" value={form.gender} onChange={update}><option value="">Not specified</option><option>Male</option><option>Female</option><option>Other</option><option>Prefer not to say</option></select></label><label>Activity level<select name="activity" value={form.activity} onChange={update}>{ACTIVITY_LEVELS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select></label><label>Fitness goal<select name="goal" value={form.goal} onChange={update}>{Object.keys(GOAL_ADJUSTMENTS).map((goal) => <option key={goal}>{goal}</option>)}</select></label></div><dl className="nutrition-result-list"><div><dt>BMI</dt><dd>{values.bmi === null ? 'Not set' : values.bmi.toFixed(1)}</dd></div><div><dt>BMR</dt><dd>{format(values.bmr, ' kcal/day')}</dd></div><div><dt>Estimated maintenance calories</dt><dd>{format(values.maintenance, ' kcal/day')}</dd></div><div className="highlight"><dt>Goal calorie target</dt><dd>{format(values.target, ' kcal/day')}</dd></div></dl></div></details>
}

export default function NutritionCalculatorPage() {
  const { profile } = useAppData()
  const [today, setToday] = useState(getTodayKey)
  const [customFoods, setCustomFoods] = useState(() => normalizeCustomIngredients(readLocalJson(CUSTOM_INGREDIENTS_STORAGE_KEY, [])))
  const [plans, setPlans] = useState(() => normalizeNutritionPlans(readLocalJson(NUTRITION_PLANS_STORAGE_KEY, [])))
  const [daily, setDaily] = useState(() => {
    const targets = normalizeNutritionTargets(readLocalJson(NUTRITION_TARGETS_STORAGE_KEY, defaultNutritionTargets()))
    const loaded = loadDailyRecord(NUTRITION_DAILY_STORAGE_KEY, () => ({ meals: emptyNutritionMeals(), targets }), (data) => Boolean(data?.meals && data?.targets), getTodayKey()).record
    return normalizeNutritionDailyRecord(loaded.data, loaded.date)
  })
  const [search, setSearch] = useState(''); const [selectedFoodId, setSelectedFoodId] = useState(''); const [calculatorGrams, setCalculatorGrams] = useState('100'); const [activeMeal, setActiveMeal] = useState('breakfast'); const [targetDraft, setTargetDraft] = useState(() => daily.targets); const [customOpen, setCustomOpen] = useState(false); const [planName, setPlanName] = useState(''); const [editingPlanId, setEditingPlanId] = useState(''); const [message, setMessage] = useState(''); const [error, setError] = useState('')
  const [customForm, setCustomForm] = useState(() => ({ name: '', category: FOOD_CATEGORIES[0], ...Object.fromEntries(customNutrientFields.map(([key]) => [key, ''])) }))
  const foods = useMemo(() => getNutritionFoodCatalog(customFoods), [customFoods])
  const selectedFood = foods.find(({ id }) => id === selectedFoodId) ?? foods[0]
  const calculatorNutrition = useMemo(() => calculateFoodNutrition(selectedFood, Number(calculatorGrams)), [selectedFood, calculatorGrams])
  const dailyTotals = useMemo(() => calculateDailyTotals(daily.meals), [daily.meals])
  const searchResults = useMemo(() => { const query = search.trim().toLocaleLowerCase(); return foods.filter((food) => !query || `${food.name} ${food.category} ${food.preparation}`.toLocaleLowerCase().includes(query)).slice(0, 12) }, [foods, search])

  function commitDaily(nextMeals, nextTargets = daily.targets, date = today) {
    const next = normalizeNutritionDailyRecord({ meals: nextMeals, targets: nextTargets }, date)
    if (!saveDailyRecord(NUTRITION_DAILY_STORAGE_KEY, { date, data: next }, (data) => Boolean(data?.meals && data?.targets))) { setError('Unable to save today\'s nutrition log. Check browser storage and try again.'); return false }
    setDaily(next); setError(''); return true
  }

  useEffect(() => {
    const refreshDate = () => { const nextToday = getTodayKey(); if (nextToday === today) return; const targets = normalizeNutritionTargets(readLocalJson(NUTRITION_TARGETS_STORAGE_KEY, daily.targets)); const loaded = loadDailyRecord(NUTRITION_DAILY_STORAGE_KEY, () => ({ meals: emptyNutritionMeals(), targets }), (data) => Boolean(data?.meals && data?.targets), nextToday).record; const next = normalizeNutritionDailyRecord(loaded.data, loaded.date); setToday(nextToday); setDaily(next); setTargetDraft(next.targets) }
    window.addEventListener('focus', refreshDate); document.addEventListener('visibilitychange', refreshDate)
    return () => { window.removeEventListener('focus', refreshDate); document.removeEventListener('visibilitychange', refreshDate) }
  }, [daily.targets, today])

  function addSelectedFood() {
    const grams = Number(calculatorGrams)
    if (!selectedFood || !Number.isFinite(grams) || grams <= 0 || grams > 100000) { setError('Enter a quantity between 0.1 g and 100,000 g.'); return }
    commitDaily({ ...daily.meals, [activeMeal]: [...daily.meals[activeMeal], makeNutritionItem(selectedFood, grams)] }); setMessage(`${selectedFood.name} added to ${NUTRITION_MEAL_SLOTS.find(({ id }) => id === activeMeal)?.label}.`)
  }
  function updateItem(slot, itemId, grams) { const quantity = Number(grams); if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 100000) return; commitDaily({ ...daily.meals, [slot]: daily.meals[slot].map((item) => item.id === itemId ? { ...item, grams: quantity } : item) }) }
  function adjustItem(slot, item, amount) { updateItem(slot, item.id, Math.max(0.1, Number((item.grams + amount).toFixed(1)))) }
  function removeItem(slot, itemId) { commitDaily({ ...daily.meals, [slot]: daily.meals[slot].filter((item) => item.id !== itemId) }) }
  function saveTargets(event) { event.preventDefault(); const normalized = normalizeNutritionTargets(targetDraft); if (!writeLocalJson(NUTRITION_TARGETS_STORAGE_KEY, normalized) || !commitDaily(daily.meals, normalized)) { setError('Unable to save your nutrition targets. Check browser storage and try again.'); return } setTargetDraft(normalized); setMessage('Daily nutrition targets saved.') }
  function saveCustomFood(event) {
    event.preventDefault(); const nutrients = Object.fromEntries(customNutrientFields.map(([key]) => [key, Number(customForm[key])])); const validationMessage = validateCustomIngredient({ name: customForm.name, nutrientsPer100g: nutrients })
    if (validationMessage) { setError(validationMessage); return }
    const id = `custom:${window.crypto.randomUUID()}`; const food = { id, name: customForm.name.trim(), category: customForm.category, preparation: 'User entered values per 100 g', nutrientsPer100g: nutrients, unitGrams: { g: 1 }, unitLabels: { g: 'g' }, source: { name: 'User provided' } }; const next = [...customFoods, food]
    if (!writeLocalJson(CUSTOM_INGREDIENTS_STORAGE_KEY, next)) { setError('Unable to save this custom food. Check browser storage and try again.'); return }
    setCustomFoods(next); setSelectedFoodId(id); setCustomForm({ name: '', category: FOOD_CATEGORIES[0], ...Object.fromEntries(customNutrientFields.map(([key]) => [key, ''])) }); setCustomOpen(false); setError(''); setMessage(`${food.name} saved as a custom food.`)
  }
  function savePlan(event) {
    event.preventDefault(); const name = planName.trim(); if (!name) { setError('Give your diet plan a name before saving it.'); return }
    if (!NUTRITION_MEAL_SLOTS.some(({ id }) => daily.meals[id].length)) { setError('Add at least one food to your plan before saving it.'); return }
    const plan = { id: editingPlanId || `nutrition-plan:${window.crypto.randomUUID()}`, name, savedAt: new Date().toISOString(), meals: daily.meals }; const next = editingPlanId ? plans.map((item) => item.id === editingPlanId ? plan : item) : [plan, ...plans]
    if (!writeLocalJson(NUTRITION_PLANS_STORAGE_KEY, next)) { setError('Unable to save this diet plan. Check browser storage and try again.'); return }
    setPlans(next); setEditingPlanId(plan.id); setError(''); setMessage(editingPlanId ? 'Diet plan updated.' : 'Diet plan saved for reuse.')
  }
  function loadPlan(plan, edit = false) { if (!commitDaily(plan.meals, daily.targets)) return; setPlanName(plan.name); setEditingPlanId(edit ? plan.id : ''); setMessage(edit ? 'Plan loaded for editing.' : `${plan.name} added to today's meals.`) }

  return <div className="page-content nutrition-calculator-page nutrition-planner-page">
    <header className="nutrition-page-heading nutrition-planner-heading"><div className="nutrition-heading-copy"><p className="eyebrow">Track what you eat · {today}</p><h1>Nutrition Calculator</h1><p className="workout-page-subtitle">Build meals in grams, understand every nutrient, and keep your daily plan in one place.</p></div><span className="date-pill"><Utensils size={14} /> {NUTRITION_MEAL_SLOTS.length} meals · saved daily</span></header>
    {(message || error) && <p className={`nutrition-message nutrition-planner-message${error ? ' error' : ''}`} role={error ? 'alert' : 'status'}>{error || message}</p>}
    <section className="nutrition-summary-section" aria-labelledby="nutrition-summary-title"><div className="nutrition-section-heading"><div><p className="eyebrow">Today at a glance</p><h2 id="nutrition-summary-title">Daily nutrition summary</h2></div><span className="nutrition-date-note">{today}</span></div><div className="nutrition-summary-grid">{NUTRITION_TARGET_FIELDS.map((field) => <SummaryCard key={field.key} field={field} consumed={dailyTotals[field.key]} target={daily.targets[field.key]} />)}</div></section>
    <div className="nutrition-planner-grid">
      <section className="panel nutrition-food-builder-panel" aria-labelledby="food-builder-title"><div className="nutrition-panel-heading"><div><p className="eyebrow">Custom food nutrition calculator</p><h2 id="food-builder-title">Add food by grams</h2><p>Search the reference database, choose a preparation state, and calculate the exact amount you ate.</p></div><span className="nutrition-panel-icon"><Calculator size={17} /></span></div><label className="nutrition-field nutrition-search-field"><span>Search foods</span><span className="nutrition-search-input"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Try rice, dal, banana, paneer…" /></span></label><div className="nutrition-search-results" role="listbox" aria-label="Food search results">{searchResults.map((food) => <button type="button" className={`nutrition-search-result${selectedFood?.id === food.id ? ' selected' : ''}`} key={food.id} onClick={() => setSelectedFoodId(food.id)}><span><strong>{food.name}</strong><small>{food.category} · {food.custom ? 'Custom food' : food.preparation}</small></span><Plus size={15} /></button>)}{!searchResults.length && <p>No foods match that search. Add it as a custom food below.</p>}</div>{selectedFood && <div className="nutrition-selected-food"><div className="nutrition-selected-food-heading"><div><strong>{selectedFood.name}</strong><small>{selectedFood.custom ? 'Custom food · your saved values' : selectedFood.preparation}</small></div><span className={`nutrition-source-badge${selectedFood.custom ? ' custom' : ''}`}>{selectedFood.custom ? 'Custom' : 'Database'}</span></div><div className="nutrition-food-controls"><label className="nutrition-field">Quantity<input type="number" min="0.1" max="100000" step="0.1" value={calculatorGrams} onChange={(event) => setCalculatorGrams(event.target.value)} /><small>grams</small></label><label className="nutrition-field">Add to meal<select value={activeMeal} onChange={(event) => setActiveMeal(event.target.value)}>{NUTRITION_MEAL_SLOTS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select></label><button type="button" className="nutrition-primary-button" onClick={addSelectedFood}><Plus size={14} /> Add food</button></div><NutrientGrid totals={calculatorNutrition} />{NUTRIENT_KEYS.some((key) => calculatorNutrition[key] === null) && <p className="nutrition-incomplete-note"><AlertCircle size={13} /> Some values are unavailable for this food and remain shown as —.</p>}{selectedFood.source?.url && <p className="nutrition-source-line">Source: {selectedFood.source.name} · <a href={selectedFood.source.url} target="_blank" rel="noreferrer">FoodData Central record</a></p>}{selectedFood.unavailableReason && <p className="nutrition-incomplete-note"><AlertCircle size={13} /> {selectedFood.unavailableReason}</p>}</div>}
        <details className="nutrition-custom-panel" open={customOpen} onToggle={(event) => setCustomOpen(event.currentTarget.open)}><summary><span><Plus size={15} /> Add Custom Food</span><ChevronDown size={15} /></summary><p>Enter verified label or recipe values per 100 g. Custom foods are saved only to this account.</p><form className="nutrition-custom-form" onSubmit={saveCustomFood}><label className="nutrition-field nutrition-field-wide">Food name<input required maxLength="80" value={customForm.name} onChange={(event) => setCustomForm({ ...customForm, name: event.target.value })} placeholder="e.g. Homemade paneer" /></label><label className="nutrition-field">Category<select value={customForm.category} onChange={(event) => setCustomForm({ ...customForm, category: event.target.value })}>{FOOD_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>{customNutrientFields.map(([key, label, unit]) => <label className="nutrition-field" key={key}>{label} / 100 g<input required type="number" min="0" step="0.01" value={customForm[key]} onChange={(event) => setCustomForm({ ...customForm, [key]: event.target.value })} /><small>{unit}</small></label>)}<button className="nutrition-primary-button" type="submit"><Check size={14} /> Save custom food</button></form></details>
      </section>
      <section className="panel nutrition-target-panel" aria-labelledby="nutrition-target-title"><div className="nutrition-panel-heading"><div><p className="eyebrow">Your numbers</p><h2 id="nutrition-target-title">Daily targets</h2><p>Editable targets, not recommendations. Exceeding one is information, not failure.</p></div><span className="nutrition-panel-icon"><Target size={17} /></span></div><form className="nutrition-target-form" onSubmit={saveTargets}>{NUTRITION_TARGET_FIELDS.map((field) => <label className="nutrition-field" key={field.key}>{field.label}<span className="nutrition-input-with-unit"><input type="number" min="1" max={field.max} step="0.1" value={targetDraft[field.key]} onChange={(event) => setTargetDraft({ ...targetDraft, [field.key]: event.target.value })} /><small>{field.unit}</small></span></label>)}<button className="nutrition-primary-button" type="submit"><Save size={14} /> Save targets</button></form></section>
    </div>
    <section className="panel nutrition-meal-planner-panel" aria-labelledby="meal-planner-title"><div className="nutrition-panel-heading"><div><p className="eyebrow">Daily meal planner</p><h2 id="meal-planner-title">Build today&apos;s meals</h2><p>Add multiple foods to each meal, edit grams, and see meal totals update immediately.</p></div><span className="nutrition-panel-icon"><Utensils size={17} /></span></div><div className="nutrition-meal-list">{NUTRITION_MEAL_SLOTS.map((slot, index) => { const items = daily.meals[slot.id]; const totals = calculateItemsTotals(items); return <article className="nutrition-meal-card" key={slot.id}><div className="nutrition-meal-card-heading"><div><span className="nutrition-meal-number">0{index + 1}</span><div><h3>{slot.label}</h3><p>{items.length ? `${items.length} food${items.length === 1 ? '' : 's'} logged` : 'Nothing added yet'}</p></div></div><strong>{formatNutrient(totals.caloriesKcal, 'caloriesKcal')}</strong></div>{items.length > 0 && <div className="nutrition-meal-items">{items.map((item) => <div className="nutrition-meal-item" key={item.id}><div className="nutrition-meal-item-copy"><strong>{item.name}</strong><small>{item.custom ? 'Custom food' : item.preparation || item.category}</small></div><div className="nutrition-meal-quantity"><button type="button" aria-label={`Decrease ${item.name}`} onClick={() => adjustItem(slot.id, item, -5)}><Minus size={13} /></button><label><input aria-label={`${item.name} grams`} type="number" min="0.1" max="100000" step="0.1" value={item.grams} onChange={(event) => updateItem(slot.id, item.id, event.target.value)} /> g</label><button type="button" aria-label={`Increase ${item.name}`} onClick={() => adjustItem(slot.id, item, 5)}><Plus size={13} /></button></div><button type="button" className="nutrition-icon-button remove" aria-label={`Remove ${item.name}`} onClick={() => removeItem(slot.id, item.id)}><Trash2 size={14} /></button><div className="nutrition-meal-item-values">{NUTRIENT_KEYS.map((key) => <span key={key}>{NUTRIENT_LABELS[key]} <b>{formatNutrient(calculateFoodNutrition({ nutrientsPer100g: item.nutrientsPer100g }, item.grams)[key], key)}</b></span>)}</div></div>)}</div>}<div className="nutrition-meal-footer"><button type="button" className="nutrition-secondary-button" onClick={() => { setActiveMeal(slot.id); document.getElementById('food-builder-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }}><Plus size={13} /> Add food</button><span>Meal total · {formatNutrient(totals.proteinG, 'proteinG')} protein · {formatNutrient(totals.carbsG, 'carbsG')} carbs · {formatNutrient(totals.fatG, 'fatG')} fat</span></div></article> })}</div></section>
    <section className="panel nutrition-diet-builder-panel" aria-labelledby="build-diet-title"><div className="nutrition-panel-heading"><div><p className="eyebrow">Build My Diet</p><h2 id="build-diet-title">Save a reusable plan</h2><p>Save your own food choices and portions, then reuse or edit them whenever you need.</p></div><span className="nutrition-panel-icon"><Save size={17} /></span></div><form className="nutrition-plan-save-form" onSubmit={savePlan}><label className="nutrition-field">Plan name<input required maxLength="80" value={planName} onChange={(event) => setPlanName(event.target.value)} placeholder="e.g. High Protein Diet" /></label><button className="nutrition-primary-button" type="submit"><Save size={14} /> {editingPlanId ? 'Update plan' : 'Save diet plan'}</button>{editingPlanId && <button type="button" className="nutrition-secondary-button" onClick={() => { setEditingPlanId(''); setPlanName('') }}>New plan</button>}</form><div className="nutrition-plan-list">{plans.length ? plans.map((plan) => <article className="nutrition-plan-row" key={plan.id}><div><strong>{plan.name}</strong><p>{new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date(plan.savedAt))} · {NUTRITION_MEAL_SLOTS.reduce((total, { id }) => total + plan.meals[id].length, 0)} foods</p></div><div><button type="button" className="nutrition-small-button" onClick={() => loadPlan(plan)}>Use today</button><button type="button" className="nutrition-small-button" onClick={() => loadPlan(plan, true)}>Edit</button></div></article>) : <p className="nutrition-empty-saved">No saved diet plans yet. Add foods above and save your first plan.</p>}</div></section>
    <PersonalEstimate profile={profile} />
    <p className="nutrition-disclaimer"><Info size={14} /> Nutrition values are per 100 g and scale linearly with grams. USDA FoodData Central SR Legacy is used for sourced foods where available; preparation states are kept distinct. This tracker is for personal information and is not medical advice.</p>
  </div>
}
