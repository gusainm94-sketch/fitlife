export const CUSTOM_INGREDIENTS_STORAGE_KEY = 'fitlife.nutrition-custom-ingredients.v1'
export const NUTRITION_RECIPES_STORAGE_KEY = 'fitlife.nutrition-recipes.v1'
export const FOOD_CATEGORIES = [
  'Grains & cereals',
  'Dairy',
  'Protein',
  'Vegetables',
  'Fruits',
  'Additional ingredients',
]
export const NUTRIENT_KEYS = [
  'caloriesKcal',
  'proteinG',
  'carbsG',
  'fatG',
  'fiberG',
  'sugarG',
  'saturatedFatG',
  'sodiumMg',
]
export const NUTRIENT_LABELS = {
  caloriesKcal: 'Calories',
  proteinG: 'Protein',
  carbsG: 'Carbohydrates',
  fatG: 'Fat',
  fiberG: 'Fibre',
  sugarG: 'Sugar',
  saturatedFatG: 'Saturated fat',
  sodiumMg: 'Sodium',
}

const DATA_SOURCE = 'USDA FoodData Central · SR Legacy · April 2018'
const SOURCE_URL = 'https://fdc.nal.usda.gov/download-datasets.html'
const FDC_RECORD_IDS = {
  'rice-white-raw': '168877',
  'rice-white-cooked': '168935',
  'rice-brown-raw': '169703',
  'rice-brown-cooked': '169704',
  'wheat-flour': '168893',
  'oats-dry': '173904',
  'milk-whole': '171265',
  'milk-lowfat': '170872',
  cheddar: '170899',
  'egg-raw': '171287',
  'chicken-breast-raw': '171077',
  'chicken-breast-cooked': '171477',
  'fish-tilapia-raw': '175176',
  'soybean-raw': '174270',
  'dal-lentils-cooked': '172421',
  'chickpeas-cooked': '173757',
  'kidney-beans-cooked': '173740',
  besan: '174288',
  'potato-raw': '170026',
  'tomato-raw': '170457',
  'onion-raw': '170000',
  'spinach-raw': '168462',
  'broccoli-raw': '170379',
  'carrot-raw': '170393',
  'cauliflower-raw': '169986',
  'peas-raw': '170419',
  'cucumber-raw': '168409',
  'eggplant-raw': '169228',
  'cabbage-raw': '169975',
  'mushrooms-raw': '169251',
  'banana-raw': '173944',
  'apple-raw': '171688',
  'orange-raw': '169097',
  'papaya-raw': '169926',
  'mango-raw': '169910',
  'guava-raw': '173044',
  'pear-raw': '169118',
  almonds: '170567',
  'peanuts-raw': '172430',
  walnuts: '170187',
  'soybean-oil': '171411',
  butter: '173410',
  ghee: '171314',
  coconut: '170169',
  'garlic-raw': '169230',
  'ginger-raw': '169231',
  'lemon-raw': '167746',
  sugar: '169655',
  'turmeric-ground': '172231',
  'cumin-seed': '170923',
}

function sourcedFood(id, name, category, preparation, values, units, labels = {}) {
  return {
    id,
    name,
    category,
    preparation,
    nutrientsPer100g: {
      caloriesKcal: values[0],
      proteinG: values[1],
      carbsG: values[2],
      fatG: values[3],
      fiberG: values[4],
      sugarG: values[5] ?? null,
      saturatedFatG: values[6] ?? null,
      sodiumMg: values[7] ?? null,
    },
    unitGrams: { g: 1, ...units },
    unitLabels: { g: 'g', ...Object.fromEntries(Object.keys(units).map((unit) => [unit, unit])), ...labels },
    source: {
      name: DATA_SOURCE,
      url: FDC_RECORD_IDS[id] ? `https://fdc.nal.usda.gov/fdc-app.html#/food-details/${FDC_RECORD_IDS[id]}/nutrients` : SOURCE_URL,
      recordId: FDC_RECORD_IDS[id],
      recordName: preparation,
    },
  }
}

function unavailableFood(id, name, category, reason) {
  return {
    id,
    name,
    category,
    preparation: 'Nutrition data unavailable',
    nutrientsPer100g: null,
    unitGrams: { g: 1 },
    unitLabels: { g: 'g' },
    unavailableReason: reason,
  }
}

// These values are the reported USDA FoodData Central SR Legacy fields for the
// reference records above, expressed per 100 g. Keeping the additional fields
// beside the existing macro values makes the preparation state and source
// visible without silently filling missing data with zeroes.
const COMPLETE_NUTRIENTS = {
  'rice-white-raw': [365, 7.13, 79.95, 0.66, 1.3, 0.12, 0.18, 5],
  'rice-white-cooked': [130, 2.69, 28.17, 0.28, 0.4, 0.05, 0.08, 1],
  'rice-brown-raw': [367, 7.54, 76.25, 3.2, 3.6, 0.85, 0.63, 5],
  'rice-brown-cooked': [123, 2.74, 25.58, 0.97, 1.6, 0.24, 0.2, 4],
  'wheat-flour': [340, 13.21, 71.97, 2.5, 10.7, 0.41, 0.45, 5],
  'oats-dry': [379, 13.15, 67.7, 6.52, 10.1, 0.99, 1.22, 6],
  'milk-whole': [61, 3.15, 4.8, 3.25, 0, 5.05, 1.87, 43],
  'milk-lowfat': [42, 3.37, 4.99, 0.97, 0, 5.2, 0.63, 44],
  cheddar: [410, 24.25, 2.13, 33.82, 0, 0.48, 21.09, 644],
  'egg-raw': [143, 12.56, 0.72, 9.51, 0, 0.37, 3.13, 142],
  'chicken-breast-raw': [120, 22.5, 0, 2.62, 0, 0, 0.6, 45],
  'chicken-breast-cooked': [165, 31.02, 0, 3.57, 0, 0, 1, 74],
  'fish-tilapia-raw': [96, 20.08, 0, 1.7, 0, 0, 0.57, 52],
  'soybean-raw': [446, 36.49, 30.16, 19.94, 9.3, 7.33, 2.88, 2],
  'dal-lentils-cooked': [116, 9.02, 20.13, 0.38, 7.9, 1.8, 0.05, 2],
  'chickpeas-cooked': [164, 8.86, 27.42, 2.59, 7.6, 4.8, 0.27, 24],
  'kidney-beans-cooked': [127, 8.67, 22.8, 0.5, 6.4, 0.32, 0.07, 2],
  besan: [387, 22.39, 57.82, 6.69, 10.8, 10.85, 0.7, 64],
  'potato-raw': [77, 2.05, 17.49, 0.09, 2.1, 0.82, 0.03, 6],
  'tomato-raw': [18, 0.88, 3.89, 0.2, 1.2, 2.63, 0.03, 5],
  'onion-raw': [40, 1.1, 9.34, 0.1, 1.7, 4.24, 0.04, 4],
  'spinach-raw': [23, 2.86, 3.63, 0.39, 2.2, 0.42, 0.06, 79],
  'broccoli-raw': [34, 2.82, 6.64, 0.37, 2.6, 1.7, 0.11, 33],
  'carrot-raw': [41, 0.93, 9.58, 0.24, 2.8, 4.74, 0.04, 69],
  'cauliflower-raw': [25, 1.92, 4.97, 0.28, 2, 1.91, 0.13, 30],
  'peas-raw': [81, 5.42, 14.45, 0.4, 5.7, 5.67, 0.07, 5],
  'cucumber-raw': [15, 0.65, 3.63, 0.11, 0.5, 1.67, 0.04, 2],
  'eggplant-raw': [25, 0.98, 5.88, 0.18, 3, 3.53, 0.03, 2],
  'cabbage-raw': [25, 1.28, 5.8, 0.1, 2.5, 3.2, 0.03, 18],
  'mushrooms-raw': [22, 3.09, 3.26, 0.34, 1, 2.01, 0.05, 5],
  'banana-raw': [89, 1.09, 22.84, 0.33, 2.6, 12.23, 0.11, 1],
  'apple-raw': [52, 0.26, 13.81, 0.17, 2.4, 10.39, 0.03, 1],
  'orange-raw': [47, 0.94, 11.75, 0.12, 2.4, 9.35, 0.02, 0],
  'papaya-raw': [43, 0.47, 10.82, 0.26, 1.7, 7.82, 0.08, 8],
  'mango-raw': [60, 0.82, 14.98, 0.38, 1.6, 13.66, 0.09, 1],
  'guava-raw': [68, 2.55, 14.32, 0.95, 5.4, 8.92, 0.27, 2],
  'pear-raw': [57, 0.36, 15.23, 0.14, 3.1, 9.75, 0.02, 1],
  almonds: [579, 21.15, 21.55, 49.93, 12.5, 4.35, 3.8, 1],
  'peanuts-raw': [567, 25.8, 16.13, 49.24, 8.5, 4.72, 6.28, 18],
  walnuts: [654, 15.23, 13.71, 65.21, 6.7, 2.61, 6.13, 2],
  'soybean-oil': [884, 0, 0, 100, 0, 0, 14.4, 0],
  butter: [717, 0.85, 0.06, 81.11, 0, 0.06, 51.37, 643],
  ghee: [900, 0, 0, 100, 0, 0, 61.9, 0],
  coconut: [354, 3.33, 15.23, 33.49, 9, 6.23, 29.7, 20],
  'garlic-raw': [149, 6.36, 33.06, 0.5, 2.1, 1, 0.09, 17],
  'ginger-raw': [80, 1.82, 17.77, 0.75, 2, 1.7, 0.2, 13],
  'lemon-raw': [29, 1.1, 9.32, 0.3, 2.8, 2.5, 0.04, 2],
  sugar: [387, 0, 99.98, 0, 0, 99.8, 0, 1],
  'turmeric-ground': [312, 9.68, 67.14, 3.25, 22.7, 3.21, 1.84, 27],
  'cumin-seed': [375, 17.81, 44.24, 22.27, 10.5, 2.25, 1.54, 168],
}

export const INGREDIENTS = [
  sourcedFood('rice-white-raw', 'Rice, white (raw)', 'Grains & cereals', 'White, long-grain rice, raw, enriched', [365, 7.13, 79.95, 0.66, 1.3], { cup: 185 }),
  sourcedFood('rice-white-cooked', 'Rice, white (cooked)', 'Grains & cereals', 'White, long-grain rice, cooked, unenriched, with salt', [130, 2.69, 28.17, 0.28, 0.4], { cup: 158 }),
  sourcedFood('rice-brown-raw', 'Rice, brown (raw)', 'Grains & cereals', 'Brown, long-grain rice, raw', [367, 7.54, 76.25, 3.2, 3.6], { cup: 185 }),
  sourcedFood('rice-brown-cooked', 'Rice, brown (cooked)', 'Grains & cereals', 'Brown, long-grain rice, cooked', [123, 2.74, 25.58, 0.97, 1.6], { cup: 202 }),
  sourcedFood('wheat-flour', 'Wheat flour / atta', 'Grains & cereals', 'Whole-grain wheat flour', [340, 13.21, 71.97, 2.5, 10.7], { cup: 120 }),
  sourcedFood('oats-dry', 'Oats (dry)', 'Grains & cereals', 'Regular and quick oats, not fortified, dry', [379, 13.15, 67.7, 6.52, 10.1], { cup: 81 }),
  unavailableFood('poha', 'Poha (flattened rice)', 'Grains & cereals', 'A matching flattened-rice record was not available in the included reference dataset. Add label values as a custom ingredient if known.'),
  unavailableFood('roti', 'Roti / chapati', 'Grains & cereals', 'Nutrition varies by flour, water, size and cooking fat. Add the values for your recipe as a custom food.'),

  sourcedFood('milk-whole', 'Milk, whole', 'Dairy', 'Fluid whole milk, 3.25% milkfat', [61, 3.15, 4.8, 3.25, 0], { cup: 244, tbsp: 15, ml: 244 / 240 }),
  sourcedFood('milk-lowfat', 'Milk, low-fat', 'Dairy', 'Fluid milk, 1% milkfat', [42, 3.37, 4.99, 0.97, 0], { cup: 244, ml: 244 / 240 }),
  unavailableFood('curd', 'Curd (dahi)', 'Dairy', 'The reference dataset does not identify plain Indian curd separately. Yogurt values are not substituted because products can differ.'),
  unavailableFood('paneer', 'Paneer', 'Dairy', 'A matching paneer record was not available in the included reference dataset. Add package values as a custom ingredient if known.'),
  sourcedFood('cheddar', 'Cheese, cheddar', 'Dairy', 'Cheddar cheese, sharp, sliced', [410, 24.25, 2.13, 33.82, 0], { piece: 28 }, { piece: 'slice (1 oz)' }),

  sourcedFood('egg-raw', 'Egg (raw)', 'Protein', 'Whole egg, raw, fresh', [143, 12.56, 0.72, 9.51, 0], { piece: 50 }, { piece: 'large egg' }),
  sourcedFood('chicken-breast-raw', 'Chicken breast (raw)', 'Protein', 'Broiler chicken breast, skinless, boneless, meat only, raw', [120, 22.5, 0, 2.62, 0], { piece: 272 }, { piece: 'breast portion' }),
  sourcedFood('chicken-breast-cooked', 'Chicken breast (cooked)', 'Protein', 'Broiler chicken breast, meat only, cooked, roasted', [165, 31.02, 0, 3.57, 0], { cup: 140, piece: 86 }, { piece: 'breast portion' }),
  sourcedFood('fish-tilapia-raw', 'Fish, tilapia (raw)', 'Protein', 'Tilapia, raw', [96, 20.08, 0, 1.7, 0], { piece: 116 }, { piece: 'fillet' }),
  sourcedFood('soybean-raw', 'Soybean (raw)', 'Protein', 'Mature soybean seeds, raw', [446, 36.49, 30.16, 19.94, 9.3], { cup: 186 }),
  unavailableFood('soya-chunks-dry', 'Soya chunks (dry)', 'Protein', 'Nutrition varies by brand and rehydration. Add the package label as a custom food for accurate tracking.'),
  sourcedFood('dal-lentils-cooked', 'Dal / lentils (cooked)', 'Protein', 'Mature lentils, cooked, boiled, without salt', [116, 9.02, 20.13, 0.38, 7.9], { cup: 198, tbsp: 12.3 }),
  sourcedFood('chickpeas-cooked', 'Chickpeas / chana (cooked)', 'Protein', 'Mature chickpeas, cooked, boiled, without salt', [164, 8.86, 27.42, 2.59, 7.6], { cup: 164 }),
  sourcedFood('kidney-beans-cooked', 'Rajma / kidney beans (cooked)', 'Protein', 'Mature kidney beans, cooked, boiled, without salt', [127, 8.67, 22.8, 0.5, 6.4], { cup: 177, tbsp: 11 }),
  sourcedFood('besan', 'Besan / chickpea flour', 'Protein', 'Chickpea flour', [387, 22.39, 57.82, 6.69, 10.8], { cup: 92 }),

  sourcedFood('potato-raw', 'Potato (raw)', 'Vegetables', 'Potato, flesh and skin, raw', [77, 2.05, 17.49, 0.09, 2.1], { cup: 75, piece: 213 }, { piece: 'medium potato' }),
  sourcedFood('tomato-raw', 'Tomato (raw)', 'Vegetables', 'Tomato, red, ripe, raw', [18, 0.88, 3.89, 0.2, 1.2], { cup: 180, piece: 123 }, { piece: 'medium tomato' }),
  sourcedFood('onion-raw', 'Onion (raw)', 'Vegetables', 'Onions, raw', [40, 1.1, 9.34, 0.1, 1.7], { cup: 160, tbsp: 10, piece: 110 }, { piece: 'medium onion' }),
  sourcedFood('spinach-raw', 'Spinach (raw)', 'Vegetables', 'Spinach, raw', [23, 2.86, 3.63, 0.39, 2.2], { cup: 30, piece: 10 }, { piece: 'leaf' }),
  sourcedFood('broccoli-raw', 'Broccoli (raw)', 'Vegetables', 'Broccoli, raw', [34, 2.82, 6.64, 0.37, 2.6], { cup: 91, piece: 31 }, { piece: 'spear' }),
  sourcedFood('carrot-raw', 'Carrot (raw)', 'Vegetables', 'Carrots, raw', [41, 0.93, 9.58, 0.24, 2.8], { cup: 128, piece: 61 }, { piece: 'medium carrot' }),
  sourcedFood('cauliflower-raw', 'Cauliflower (raw)', 'Vegetables', 'Cauliflower, raw', [25, 1.92, 4.97, 0.28, 2], { cup: 107, piece: 13 }, { piece: 'floret' }),
  sourcedFood('peas-raw', 'Green peas (raw)', 'Vegetables', 'Green peas, raw', [81, 5.42, 14.45, 0.4, 5.7], { cup: 145 }),
  sourcedFood('cucumber-raw', 'Cucumber (raw)', 'Vegetables', 'Cucumber with peel, raw', [15, 0.65, 3.63, 0.11, 0.5], { cup: 52 }),
  sourcedFood('eggplant-raw', 'Eggplant / brinjal (raw)', 'Vegetables', 'Eggplant, raw', [25, 0.98, 5.88, 0.18, 3], { cup: 82 }),
  sourcedFood('cabbage-raw', 'Cabbage (raw)', 'Vegetables', 'Cabbage, raw', [25, 1.28, 5.8, 0.1, 2.5], { cup: 89 }),
  sourcedFood('mushrooms-raw', 'Mushrooms (raw)', 'Vegetables', 'White mushrooms, raw', [22, 3.09, 3.26, 0.34, 1], { cup: 70, piece: 18 }, { piece: 'medium mushroom' }),

  sourcedFood('banana-raw', 'Banana (raw)', 'Fruits', 'Bananas, raw', [89, 1.09, 22.84, 0.33, 2.6], { cup: 150, piece: 118 }, { piece: 'medium banana' }),
  sourcedFood('apple-raw', 'Apple (raw, with skin)', 'Fruits', 'Apples, raw, with skin', [52, 0.26, 13.81, 0.17, 2.4], { cup: 125, piece: 182 }, { piece: 'medium apple' }),
  sourcedFood('orange-raw', 'Orange (raw)', 'Fruits', 'Oranges, raw, all commercial varieties', [47, 0.94, 11.75, 0.12, 2.4], { cup: 180, piece: 131 }, { piece: 'medium orange' }),
  sourcedFood('papaya-raw', 'Papaya (raw)', 'Fruits', 'Papayas, raw', [43, 0.47, 10.82, 0.26, 1.7], { cup: 145, piece: 157 }, { piece: 'small papaya' }),
  sourcedFood('mango-raw', 'Mango (raw)', 'Fruits', 'Mangos, raw', [60, 0.82, 14.98, 0.38, 1.6], { cup: 165, piece: 336 }, { piece: 'fruit portion' }),
  sourcedFood('guava-raw', 'Guava (raw)', 'Fruits', 'Guavas, common, raw', [68, 2.55, 14.32, 0.95, 5.4], { cup: 165, piece: 55 }, { piece: 'fruit portion' }),
  sourcedFood('pear-raw', 'Pear (raw)', 'Fruits', 'Pears, raw', [57, 0.36, 15.23, 0.14, 3.1], { cup: 140, piece: 178 }, { piece: 'medium pear' }),

  sourcedFood('almonds', 'Almonds', 'Additional ingredients', 'Almonds, unprepared', [579, 21.15, 21.55, 49.93, 12.5], { cup: 143, piece: 1.23 }, { piece: 'kernel' }),
  sourcedFood('peanuts-raw', 'Peanuts (raw)', 'Additional ingredients', 'Peanuts, all types, raw', [567, 25.8, 16.13, 49.24, 8.5], { cup: 146 }),
  sourcedFood('walnuts', 'Walnuts', 'Additional ingredients', 'English walnuts', [654, 15.23, 13.71, 65.21, 6.7], { cup: 117 }),
  sourcedFood('soybean-oil', 'Cooking oil (soybean oil reference)', 'Additional ingredients', 'Soybean oil, salad or cooking', [884, 0, 0, 100, 0], { cup: 218, tbsp: 13.6, tsp: 4.5, ml: 13.6 / 15 }),
  sourcedFood('butter', 'Butter, salted', 'Additional ingredients', 'Butter, salted', [717, 0.85, 0.06, 81.11, 0], { cup: 227, tbsp: 14.2 }),
  sourcedFood('ghee', 'Ghee', 'Additional ingredients', 'Clarified butter (ghee)', [900, 0, 0, 100, 0], {}),
  sourcedFood('coconut', 'Coconut (raw)', 'Additional ingredients', 'Coconut meat, raw', [354, 3.33, 15.23, 33.49, 9], { cup: 80, piece: 45 }, { piece: 'piece (2 x 2 x 1/2 in)' }),
  sourcedFood('garlic-raw', 'Garlic (raw)', 'Additional ingredients', 'Garlic, raw', [149, 6.36, 33.06, 0.5, 2.1], { cup: 136, tsp: 2.8, piece: 3 }, { piece: 'clove' }),
  sourcedFood('ginger-raw', 'Ginger (raw)', 'Additional ingredients', 'Ginger root, raw', [80, 1.82, 17.77, 0.75, 2], { cup: 24, tsp: 2 }),
  sourcedFood('lemon-raw', 'Lemon (raw)', 'Additional ingredients', 'Lemons, raw, without peel', [29, 1.1, 9.32, 0.3, 2.8], { cup: 212, piece: 58 }, { piece: 'medium lemon' }),
  sourcedFood('sugar', 'Sugar (granulated)', 'Additional ingredients', 'Granulated sugars', [387, 0, 99.98, 0, 0], { cup: 200, tsp: 4.2 }),
  sourcedFood('turmeric-ground', 'Turmeric (ground)', 'Additional ingredients', 'Turmeric, ground', [312, 9.68, 67.14, 3.25, 22.7], { tbsp: 9.4, tsp: 3 }),
  sourcedFood('cumin-seed', 'Cumin seeds', 'Additional ingredients', 'Cumin seed', [375, 17.81, 44.24, 22.27, 10.5], { tbsp: 6, tsp: 2.1 }),
].map((ingredient) => {
  const values = COMPLETE_NUTRIENTS[ingredient.id]
  if (!values) return ingredient
  return {
    ...ingredient,
    nutrientsPer100g: {
      ...ingredient.nutrientsPer100g,
      sugarG: values[5],
      saturatedFatG: values[6],
      sodiumMg: values[7],
    },
  }
})

export function normalizeCustomIngredients(saved) {
  if (!Array.isArray(saved)) return []
  const builtInIds = new Set(INGREDIENTS.map(({ id }) => id))
  const seenIds = new Set()
  return saved.filter((ingredient) => {
    if (!ingredient
      || typeof ingredient.id !== 'string'
      || !ingredient.id.startsWith('custom:')
      || builtInIds.has(ingredient.id)
      || seenIds.has(ingredient.id)
      || typeof ingredient.name !== 'string'
      || !ingredient.name.trim()
      || !FOOD_CATEGORIES.includes(ingredient.category)
      || !ingredient.nutrientsPer100g
      || typeof ingredient.nutrientsPer100g !== 'object'
      || Array.isArray(ingredient.nutrientsPer100g)) return false
    const validNutrients = NUTRIENT_KEYS.every((key) => (
      ingredient.nutrientsPer100g[key] === undefined
      || ingredient.nutrientsPer100g[key] === null
      || (Number.isFinite(ingredient.nutrientsPer100g[key]) && ingredient.nutrientsPer100g[key] >= 0)
    ))
    if (!validNutrients || !ingredient.unitGrams || ingredient.unitGrams.g !== 1) return false
    seenIds.add(ingredient.id)
    return true
  })
}

export function validateCustomIngredient(input) {
  const name = typeof input?.name === 'string' ? input.name.trim() : ''
  const nutrients = input?.nutrientsPer100g
  if (!name || !nutrients || typeof nutrients !== 'object' || Array.isArray(nutrients)) {
    return 'Enter a food name and every nutrition value.'
  }
  if (!NUTRIENT_KEYS.every((key) => Number.isFinite(nutrients[key]) && nutrients[key] >= 0)) {
    return 'Nutrition values must be zero or greater numbers.'
  }
  if (nutrients.proteinG > 100 || nutrients.carbsG > 100 || nutrients.fatG > 100
    || nutrients.fiberG > 100 || nutrients.sugarG > 100 || nutrients.saturatedFatG > 100
    || nutrients.sodiumMg > 10000 || nutrients.caloriesKcal > 1000) {
    return 'One or more values exceed a realistic per-100 g range.'
  }
  if (nutrients.saturatedFatG > nutrients.fatG) return 'Saturated fat cannot exceed total fat.'
  if (nutrients.sugarG > nutrients.carbsG) return 'Sugar cannot exceed carbohydrates.'
  const macroCalories = (nutrients.proteinG * 4) + (nutrients.carbsG * 4) + (nutrients.fatG * 9)
  if (macroCalories > 0 && Math.abs(nutrients.caloriesKcal - macroCalories) > Math.max(120, macroCalories * 0.45)) {
    return 'Calories are inconsistent with the entered protein, carbohydrate, and fat values.'
  }
  return ''
}

export function normalizeRecipes(saved) {
  if (!Array.isArray(saved)) return []
  const ids = new Set()
  return saved.filter((recipe) => {
    if (!recipe
      || typeof recipe.id !== 'string'
      || !recipe.id
      || ids.has(recipe.id)
      || typeof recipe.name !== 'string'
      || !recipe.name.trim()
      || !Array.isArray(recipe.ingredients)
      || !recipe.ingredients.length) return false
    const validIngredients = recipe.ingredients.every((item) => (
      item
      && typeof item.ingredientId === 'string'
      && Number.isFinite(item.quantity)
      && item.quantity > 0
      && typeof item.unit === 'string'
    ))
    if (!validIngredients) return false
    ids.add(recipe.id)
    return true
  })
}

export function findIngredient(ingredientId, customIngredients = []) {
  return INGREDIENTS.find(({ id }) => id === ingredientId)
    ?? customIngredients.find(({ id }) => id === ingredientId)
    ?? null
}

export function getIngredientGrams(ingredient, quantity, unit) {
  if (!ingredient || !Number.isFinite(quantity) || quantity < 0) return null
  const gramsPerUnit = ingredient.unitGrams?.[unit]
  return Number.isFinite(gramsPerUnit) && gramsPerUnit > 0 ? quantity * gramsPerUnit : null
}

function rounded(value) {
  return Number(value.toFixed(1))
}

export function calculateNutrition(items, customIngredients = []) {
  const rows = items.map((item) => {
    const ingredient = findIngredient(item.ingredientId, customIngredients)
    const grams = getIngredientGrams(ingredient, item.quantity, item.unit)
    const nutrients = Object.fromEntries(NUTRIENT_KEYS.map((key) => {
      const per100g = ingredient?.nutrientsPer100g?.[key]
      return [key, Number.isFinite(per100g) && Number.isFinite(grams)
        ? rounded((per100g * grams) / 100)
        : null]
    }))
    return { ...item, ingredient, grams, nutrients }
  })
  const totalNutrition = Object.fromEntries(NUTRIENT_KEYS.map((key) => {
    if (rows.some(({ nutrients }) => !Number.isFinite(nutrients[key]))) return [key, null]
    return [key, rounded(rows.reduce((total, { nutrients }) => total + nutrients[key], 0))]
  }))
  const totalWeightG = rows.every(({ grams }) => Number.isFinite(grams))
    ? rounded(rows.reduce((total, { grams }) => total + grams, 0))
    : null
  return { rows, totalNutrition, totalWeightG }
}
