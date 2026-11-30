import type { Recipe } from '../types';

const GENERATED_POOL: Array<Omit<Recipe, 'id'>> = [
  {
    title: 'Harissa Roasted Chicken, Delicata Squash & Pearl Couscous',
    cuisine: 'Mediterranean',
    cookingStyle: 'Sheet Pan',
    activeMin: 15,
    totalMin: 40,
    servings: 4,
    dietaryNotes: 'LDL-Friendly / High Fiber / No Fish',
    imageUrl: '/images/recipes/r01.jpg',
    ingredients: [
      { name: 'Boneless skinless chicken breast', amount: 1.5, unit: 'lbs', category: 'Protein' },
      { name: 'Delicata squash', amount: 2, unit: 'medium', category: 'Produce', notes: 'seeded & sliced' },
      { name: 'Pearl couscous', amount: 1.5, unit: 'cups', category: 'Grains & Legumes' },
      { name: 'Baby spinach', amount: 4, unit: 'cups', category: 'Produce' },
      { name: 'Lemons', amount: 2, unit: 'whole', category: 'Produce' },
      { name: 'Smoked paprika', amount: 1.5, unit: 'tsp', category: 'Spices & Seasonings' },
      { name: 'Ground cumin', amount: 1, unit: 'tsp', category: 'Spices & Seasonings' },
      { name: 'Crushed red pepper flakes', amount: 0.5, unit: 'tsp', category: 'Spices & Seasonings' },
      { name: 'Extra virgin olive oil', amount: 2.5, unit: 'tbsp', category: 'Oils & Vinegars' },
    ],
    steps: [
      { instruction: 'Preheat oven to 425°F. Mix olive oil, smoked paprika, cumin, red pepper flakes, garlic powder, and lemon juice.', durationMin: 5 },
      { instruction: 'Toss sliced delicata squash and chicken breast with the spiced oil on a lined sheet pan.', durationMin: 6 },
      { instruction: 'Roast unattended for 24–26 minutes until chicken reaches 165°F and squash edges caramelize.', isUnattended: true, durationMin: 25 },
      { instruction: 'Cook pearl couscous, fold in fresh baby spinach and lemon zest, and serve topped with sliced chicken and squash.', durationMin: 4 },
    ],
  },
  {
    title: 'Smoky Turkey, Sweet Potato & White Bean Enchilada Skillet',
    cuisine: 'Mexican',
    cookingStyle: 'One Pan',
    activeMin: 18,
    totalMin: 30,
    servings: 4,
    dietaryNotes: 'LDL-Friendly / High Fiber / No Fish',
    imageUrl: '/images/recipes/r11.jpg',
    ingredients: [
      { name: '93% lean ground turkey', amount: 1.25, unit: 'lbs', category: 'Protein' },
      { name: 'Sweet potatoes', amount: 2, unit: 'medium', category: 'Produce', notes: 'finely diced' },
      { name: 'Canned cannellini beans', amount: 1, unit: '15 oz can', category: 'Grains & Legumes' },
      { name: 'Canned diced tomatoes', amount: 1, unit: '15 oz can', category: 'Pantry & Canned' },
      { name: 'Avocado', amount: 1, unit: 'medium', category: 'Produce' },
      { name: 'Limes', amount: 2, unit: 'whole', category: 'Produce' },
      { name: 'Chili powder', amount: 2, unit: 'tsp', category: 'Spices & Seasonings' },
      { name: 'Ground cumin', amount: 1.5, unit: 'tsp', category: 'Spices & Seasonings' },
      { name: 'Avocado oil', amount: 1.5, unit: 'tbsp', category: 'Oils & Vinegars' },
    ],
    steps: [
      { instruction: 'Brown 93% lean ground turkey in avocado oil with chili powder and cumin (6 min).', durationMin: 6 },
      { instruction: 'Add finely diced sweet potatoes, diced tomatoes, and ½ cup water; cover and simmer unattended until tender.', isUnattended: true, durationMin: 12 },
      { instruction: 'Stir in drained white beans for 3 minutes until warmed through. Finish with fresh lime juice and diced avocado.', durationMin: 4 },
    ],
  },
  {
    title: 'Ginger-Garlic Crispy Tofu & Snap Pea Stir-Fry (Fish-Free)',
    cuisine: 'Thai',
    cookingStyle: 'One Pan',
    activeMin: 20,
    totalMin: 25,
    servings: 4,
    dietaryNotes: 'Plant-Based / LDL-Friendly / Fish-Free',
    imageUrl: '/images/recipes/r14.jpg',
    ingredients: [
      { name: 'Extra-firm tofu', amount: 14, unit: 'oz', category: 'Protein', notes: 'pressed & cubed' },
      { name: 'Sugar snap peas', amount: 8, unit: 'oz', category: 'Produce' },
      { name: 'Red bell peppers', amount: 2, unit: 'medium', category: 'Produce' },
      { name: 'Jasmine rice', amount: 1.5, unit: 'cups', category: 'Grains & Legumes' },
      { name: 'Low-sodium soy sauce', amount: 3, unit: 'tbsp', category: 'Sauces & Condiments' },
      { name: 'Rice vinegar', amount: 1.5, unit: 'tbsp', category: 'Oils & Vinegars' },
      { name: 'Fresh ginger', amount: 1, unit: 'tbsp', category: 'Produce' },
      { name: 'Garlic', amount: 4, unit: 'cloves', category: 'Produce & Aromatics' },
      { name: 'Sesame oil', amount: 1, unit: 'tbsp', category: 'Oils & Vinegars' },
    ],
    steps: [
      { instruction: 'Cook jasmine rice according to package directions. Whisk low-sodium soy sauce, rice vinegar, and 2 tbsp water (100% fish-sauce-free).', durationMin: 4 },
      { instruction: 'Sear pressed tofu cubes in sesame oil over medium-high heat for 8 minutes until golden and crisp.', durationMin: 8 },
      { instruction: 'Toss in garlic, ginger, red bell pepper, and snap peas; stir-fry 4 minutes, then glaze with sauce and serve over jasmine rice.', durationMin: 6 },
    ],
  },
  {
    title: 'Roasted Chickpea, Sweet Potato & Spinach Coconut Dal',
    cuisine: 'Indian',
    cookingStyle: 'One Pot',
    activeMin: 15,
    totalMin: 35,
    servings: 4,
    dietaryNotes: 'Plant-Based / LDL-Friendly / High Fiber',
    imageUrl: '/images/recipes/r16.jpg',
    ingredients: [
      { name: 'Red lentils', amount: 1, unit: 'cup', category: 'Grains & Legumes' },
      { name: 'Canned chickpeas', amount: 1, unit: '15 oz can', category: 'Grains & Legumes' },
      { name: 'Sweet potatoes', amount: 2, unit: 'medium', category: 'Produce', notes: 'diced' },
      { name: 'Baby spinach', amount: 5, unit: 'oz', category: 'Produce' },
      { name: 'Basmati rice', amount: 1.5, unit: 'cups', category: 'Grains & Legumes' },
      { name: 'Garam masala', amount: 2, unit: 'tsp', category: 'Spices & Seasonings' },
      { name: 'Ground turmeric', amount: 1, unit: 'tsp', category: 'Spices & Seasonings' },
      { name: 'Yellow onion', amount: 1, unit: 'medium', category: 'Produce & Aromatics' },
      { name: 'Extra virgin olive oil', amount: 1.5, unit: 'tbsp', category: 'Oils & Vinegars' },
    ],
    steps: [
      { instruction: 'Sauté diced onion in olive oil 4 minutes, then bloom garam masala, turmeric, garlic, and ginger for 1 minute.', durationMin: 6 },
      { instruction: 'Add rinsed red lentils, diced sweet potatoes, chickpeas, and 3.5 cups water or broth; simmer unattended 20 minutes.', isUnattended: true, durationMin: 20 },
      { instruction: 'Fold in baby spinach until wilted and ladle over steamed basmati rice.', durationMin: 3 },
    ],
  },
];

export function generateCompliantRecipe(existingTitles: string[]): Omit<Recipe, 'id'> {
  const lower = new Set(existingTitles.map((t) => t.toLowerCase()));
  const fresh = GENERATED_POOL.find((r) => !lower.has(r.title.toLowerCase()));
  if (fresh) return fresh;
  const pick = GENERATED_POOL[Math.floor(Math.random() * GENERATED_POOL.length)];
  return {
    ...pick,
    title: `${pick.title} (House Edition)`,
  };
}
