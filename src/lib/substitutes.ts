export interface IngredientTip {
  summary: string;
  substitutes: string[];
  localStoreTip?: string;
}

const SPECIFIC_TIPS: Array<{ match: RegExp; tip: IngredientTip }> = [
  {
    match: /delicata squash/i,
    tip: {
      summary: 'Seasonal squash (mostly fall/winter) that Amazon Grocery often lacks.',
      substitutes: ['Pre-cut butternut squash', 'Acorn squash', 'Sweet potatoes'],
      localStoreTip: "Pick up fresh delicata squash at Trader Joe's or a local farmers market.",
    },
  },
  {
    match: /sweet potato/i,
    tip: {
      summary: 'Hearty, high-fiber roasting starch.',
      substitutes: ['Pre-cut butternut squash', 'Yukon gold potatoes', 'Carrots'],
    },
  },
  {
    match: /pearl couscous/i,
    tip: {
      summary: 'Toasted Israeli-style pasta pearls.',
      substitutes: ['Orzo pasta', 'Quinoa', 'Farro'],
      localStoreTip: "Trader Joe's carries Harvest Grains Blend & Israeli couscous year-round.",
    },
  },
  {
    match: /farro/i,
    tip: {
      summary: 'Nutty, chewy whole grain.',
      substitutes: ['Brown rice', 'Pearl barley', 'Quinoa'],
      localStoreTip: "Trader Joe's 10-Minute Farro cooks in half the time.",
    },
  },
  {
    match: /korean rice cakes|tteok/i,
    tip: {
      summary: 'Chewy cylindrical rice cakes; often unavailable on standard Amazon Grocery.',
      substitutes: ['Potato gnocchi', 'Udon noodles', 'Brown rice noodles'],
      localStoreTip: 'Pick up refrigerated tteok at H Mart or an Asian grocery store.',
    },
  },
  {
    match: /udon/i,
    tip: {
      summary: 'Thick, chewy wheat noodles.',
      substitutes: ['Brown rice noodles', 'Whole wheat spaghetti', 'Soba noodles'],
    },
  },
  {
    match: /brown rice noodles/i,
    tip: {
      summary: 'Gluten-free, high-fiber Asian stir-fry noodles.',
      substitutes: ['Rice vermicelli noodles', 'Whole wheat spaghetti', 'Udon noodles'],
    },
  },
  {
    match: /lemongrass/i,
    tip: {
      summary: 'Citrusy Southeast Asian aromatic.',
      substitutes: ['Fresh lemon zest + ginger', 'Lime zest'],
      localStoreTip: 'Look for refrigerated lemongrass paste tubes in the produce herb section.',
    },
  },
  {
    match: /thai red curry paste/i,
    tip: {
      summary: 'Check label to confirm fish-free / shrimp-free (Thai Kitchen brand is vegan).',
      substitutes: ['Thai Kitchen Red Curry Paste', 'Yellow curry powder + tomato paste'],
    },
  },
  {
    match: /za'?atar/i,
    tip: {
      summary: 'Savory Middle Eastern thyme, sesame, and sumac blend.',
      substitutes: ['Dried thyme + oregano + sesame seeds'],
      localStoreTip: "Trader Joe's carries an inexpensive Za'atar Seasoning Blend.",
    },
  },
  {
    match: /fig jam/i,
    tip: {
      summary: 'Sweet fruit base for the balsamic pan glaze.',
      substitutes: ['Apricot preserves', 'Balsamic glaze + honey', 'Pomegranate molasses'],
      localStoreTip: "Trader Joe's Fig Butter works great here.",
    },
  },
  {
    match: /capers/i,
    tip: {
      summary: 'Briny flower buds that add a salty pop.',
      substitutes: ['Chopped green olives', 'Lemon zest + pinch of salt'],
    },
  },
  {
    match: /currants/i,
    tip: {
      summary: 'Tiny tart-sweet dried grapes.',
      substitutes: ['Golden raisins', 'Dried cranberries', 'Chopped Medjool dates'],
    },
  },
  {
    match: /medjool dates|dates/i,
    tip: {
      summary: 'Caramel-sweet fiber-rich fruit.',
      substitutes: ['Dried apricots', 'Golden raisins', 'Dried cranberries'],
    },
  },
  {
    match: /basil/i,
    tip: {
      summary: 'Delicate herb that sometimes goes out of stock in clamshells.',
      substitutes: ['Fresh mint', 'Fresh flat-leaf parsley', 'Fresh cilantro'],
      localStoreTip: "Trader Joe's living basil plants last much longer on the counter.",
    },
  },
  {
    match: /cilantro/i,
    tip: {
      summary: 'Bright citrusy finishing herb.',
      substitutes: ['Fresh flat-leaf parsley', 'Green onions', 'Fresh mint'],
    },
  },
  {
    match: /parsley/i,
    tip: {
      summary: 'Clean, fresh finishing herb.',
      substitutes: ['Fresh cilantro', 'Fresh dill', 'Baby spinach (finely chopped)'],
    },
  },
  {
    match: /dill/i,
    tip: {
      summary: 'Bright, feathery herb for Mediterranean & Dijon sauces.',
      substitutes: ['Fresh parsley + lemon zest', 'Dried dill weed'],
    },
  },
  {
    match: /bok choy/i,
    tip: {
      summary: 'Crisp, mild Asian green.',
      substitutes: ['Napa cabbage', 'Baby spinach', 'Broccoli florets'],
    },
  },
  {
    match: /sugar snap peas/i,
    tip: {
      summary: 'Sweet, crunchy pod peas.',
      substitutes: ['Snow peas', 'Green beans', 'Shelled edamame'],
    },
  },
  {
    match: /tuscan kale|kale/i,
    tip: {
      summary: 'Hearty dark leafy green.',
      substitutes: ['Baby spinach', 'Swiss chard', 'Arugula'],
    },
  },
  {
    match: /baby spinach/i,
    tip: {
      summary: 'Quick-wilting tender greens.',
      substitutes: ['Baby kale', 'Arugula', 'Frozen chopped spinach'],
    },
  },
  {
    match: /brussels sprouts/i,
    tip: {
      summary: 'Crispy-roasting cruciferous veggie.',
      substitutes: ['Broccoli florets', 'Cauliflower florets', 'Green beans'],
    },
  },
  {
    match: /shallot/i,
    tip: {
      summary: 'Mild, sweet cousin of onion and garlic.',
      substitutes: ['Red onion', 'Yellow onion', 'Green onions'],
    },
  },
  {
    match: /fresh ginger/i,
    tip: {
      summary: 'Zesty aromatic root.',
      substitutes: ['Refrigerated ginger paste', 'Frozen ginger cubes', 'Ground ginger'],
      localStoreTip: "Trader Joe's frozen crushed ginger cubes never go bad.",
    },
  },
  {
    match: /chicken breast/i,
    tip: {
      summary: 'Ultra-lean poultry protein (LDL-friendly).',
      substitutes: ['Chicken tenderloins', 'Boneless skinless chicken thighs', 'Extra-firm tofu'],
    },
  },
  {
    match: /chicken thighs/i,
    tip: {
      summary: 'Trim visible fat to keep LDL-friendly.',
      substitutes: ['Boneless skinless chicken breast', 'Chicken tenderloins'],
    },
  },
  {
    match: /ground turkey/i,
    tip: {
      summary: 'Look for 93% lean or 99% fat-free ground turkey.',
      substitutes: ['Lean ground chicken', 'Extra-firm tofu crumbles', 'Cooked lentils'],
    },
  },
  {
    match: /ground chicken/i,
    tip: {
      summary: 'Lean ground poultry.',
      substitutes: ['93% lean ground turkey', 'Finely diced chicken breast'],
    },
  },
  {
    match: /pork tenderloin/i,
    tip: {
      summary: 'Extra-lean cut (comparable in saturated fat to chicken breast).',
      substitutes: ['Boneless skinless chicken breast', 'Turkey tenderloin'],
    },
  },
  {
    match: /tofu/i,
    tip: {
      summary: 'Press 10 min for best crispiness.',
      substitutes: ['Super-firm high-protein tofu', 'Tempeh', 'Canned chickpeas'],
      localStoreTip: "Trader Joe's High Protein Organic Tofu needs zero pressing.",
    },
  },
  {
    match: /greek yogurt/i,
    tip: {
      summary: 'Nonfat plain Greek yogurt gives creaminess without saturated fat.',
      substitutes: ['Low-fat plain Greek yogurt', 'Plain skyr'],
    },
  },
  {
    match: /cannellini beans/i,
    tip: {
      summary: 'Creamy Italian white beans.',
      substitutes: ['Great Northern beans', 'Navy beans', 'Canned chickpeas'],
    },
  },
  {
    match: /red lentils/i,
    tip: {
      summary: 'Quick-cooking split lentils that melt into creamy dal & marinara.',
      substitutes: ['Yellow split lentils', 'Green or brown lentils'],
    },
  },
  {
    match: /tahini/i,
    tip: {
      summary: 'Creamy roasted sesame seed paste.',
      substitutes: ['Plain hummus (thinned with lemon)', 'Natural unsweetened sunflower seed butter'],
    },
  },
  {
    match: /gochujang/i,
    tip: {
      summary: 'Sweet-spicy fermented Korean chili paste.',
      substitutes: ['Sriracha + miso paste + honey', 'Sambal oelek + maple syrup'],
    },
  },
  {
    match: /hoisin/i,
    tip: {
      summary: 'Savory-sweet Chinese glaze (check label to ensure fish-free).',
      substitutes: ['Low-sodium soy sauce + peanut butter + maple syrup'],
    },
  },
  {
    match: /hot honey/i,
    tip: {
      summary: 'Spicy-sweet finishing drizzle.',
      substitutes: ['Honey + crushed red pepper flakes', 'Maple syrup + sriracha'],
    },
  },
];

export function getIngredientTip(name: string, category: string): IngredientTip {
  for (const entry of SPECIFIC_TIPS) {
    if (entry.match.test(name)) {
      return entry.tip;
    }
  }

  const cat = (category || '').toLowerCase();
  if (cat.includes('produce')) {
    return {
      summary: `If fresh ${name.toLowerCase()} is out of stock, any similar crisp seasonal veggie works.`,
      substitutes: ['Frozen version', 'Pre-cut produce mix'],
      localStoreTip: "Check Trader Joe's or your local grocery store produce section.",
    };
  }
  if (cat.includes('protein')) {
    return {
      summary: 'Keep swaps LDL-friendly (lean poultry, tofu, or legumes — no fish/shellfish).',
      substitutes: ['Boneless skinless chicken breast', '93% lean ground turkey', 'Extra-firm tofu'],
    };
  }
  if (cat.includes('grain') || cat.includes('legume')) {
    return {
      summary: 'Any high-fiber whole grain or canned bean makes an easy 1-for-1 swap.',
      substitutes: ['Brown rice', 'Quinoa', 'Canned chickpeas'],
    };
  }

  return {
    summary: `If ${name.toLowerCase()} isn't in stock, try a closely related brand or pantry staple.`,
    substitutes: [name],
    localStoreTip: "Or pick it up on your next Trader Joe's / local market run.",
  };
}
