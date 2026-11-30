/**
 * Hearth Weekly Meal Planner — Google Apps Script Web App Backend
 *
 * SETUP (2 minutes, one-time):
 * 1. Open your Google Sheet and go to Extensions -> Apps Script.
 * 2. Click Extensions -> Apps Script.
 * 3. Paste this entire file into Code.gs and click Save.
 * 4. Click Deploy -> New deployment -> Select type: Web app.
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Copy the Web App URL (ends in /exec) and paste it into Hearth -> Recipes / Settings -> Google Sheets Sync.
 */

const SPREADSHEET_ID = 'YOUR_GOOGLE_SPREADSHEET_ID_HERE';

function getSpreadsheet_() {
  return SpreadsheetApp.openById(SPREADSHEET_ID);
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function parseMinutes_(val) {
  if (typeof val === 'number') return val;
  const m = String(val || '').match(/\d+/);
  return m ? Number(m[0]) : 20;
}

function safeJson_(str, fallback) {
  if (!str) return fallback;
  try { return JSON.parse(str); } catch (e) { return fallback; }
}

function readState_() {
  const ss = getSpreadsheet_();

  const recipeSheet = ss.getSheetByName('Recipes');
  const recipeVals = recipeSheet.getDataRange().getValues();
  const recipes = [];
  for (let i = 1; i < recipeVals.length; i++) {
    const r = recipeVals[i];
    if (!r[0] || !/^R\d+/i.test(String(r[0]).trim())) continue;
    const id = String(r[0]).trim();
    const fallbackIngs = String(r[8] || '').split(';').map(s => s.trim()).filter(Boolean)
      .map(name => ({ name, amount: 1, unit: '', category: 'Produce' }));
    recipes.push({
      id,
      title: String(r[1] || '').trim(),
      cuisine: String(r[2] || 'American').trim(),
      cookingStyle: String(r[3] || 'One Pan').trim(),
      activeMin: parseMinutes_(r[4]),
      totalMin: parseMinutes_(r[5]),
      servings: Number(r[6]) || 4,
      dietaryNotes: String(r[7] || 'LDL-Friendly / No Fish').trim(),
      imageUrl: String(r[9] || '/images/recipes/' + id.toLowerCase() + '.jpg').trim(),
      ingredients: safeJson_(r[10], fallbackIngs),
      steps: safeJson_(r[11], []),
    });
  }

  const pantrySheet = ss.getSheetByName('Pantry');
  const pantryVals = pantrySheet.getDataRange().getValues();
  const pantry = [];
  for (let i = 1; i < pantryVals.length; i++) {
    const r = pantryVals[i];
    if (!r[0] || !/^P\d+/i.test(String(r[0]).trim())) continue;
    pantry.push({
      id: String(r[0]).trim(),
      rowNumber: i + 1,
      ingredient: String(r[1] || '').trim(),
      category: String(r[2] || 'Pantry & Canned').trim(),
      inPantry: r[3] === true || String(r[3]).toUpperCase() === 'TRUE',
      typicalUnit: String(r[4] || 'Unit').trim(),
      preferredAsin: String(r[6] || '').trim(),
      preferredUrl: String(r[7] || '').trim(),
      storefront: String(r[8] || '').trim(),
    });
  }

  const planSheet = ss.getSheetByName('Weekly_Plan');
  const planVals = planSheet.getDataRange().getValues();
  const weeklyPlan = [];
  for (let i = 1; i < planVals.length; i++) {
    const r = planVals[i];
    if (!r[0] || !/^Dinner\s*\d+/i.test(String(r[0]).trim())) continue;
    weeklyPlan.push({
      slot: String(r[0]).trim(),
      recipeId: String(r[1] || '').trim(),
      servings: Number(r[6]) || 4,
      status: String(r[7] || 'Planned').trim(),
    });
  }

  return { spreadsheetId: SPREADSHEET_ID, recipes, pantry, weeklyPlan };
}

function doGet(e) {
  try {
    return jsonResponse_(readState_());
  } catch (err) {
    return jsonResponse_({ error: String(err) });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action;
    const ss = getSpreadsheet_();

    if (action === 'togglePantry') {
      const state = readState_();
      const item = state.pantry.find(p => p.id === body.id);
      if (!item) return jsonResponse_({ error: 'Pantry item not found' });
      ss.getSheetByName('Pantry').getRange(item.rowNumber, 4).setValue(Boolean(body.inPantry));
      return jsonResponse_({ ok: true });
    }

    if (action === 'savePreferredProduct') {
      const sheet = ss.getSheetByName('Pantry');
      const state = readState_();
      const item = body.id
        ? state.pantry.find(p => p.id === body.id)
        : state.pantry.find(p => p.ingredient.toLowerCase() === String(body.ingredient || '').toLowerCase());

      if (item) {
        sheet.getRange(item.rowNumber, 7, 1, 3).setValues([[
          body.preferredAsin || '',
          body.preferredUrl || '',
          body.storefront || 'amazon_grocery',
        ]]);
        return jsonResponse_({ ok: true, id: item.id, created: false });
      }

      const lastRow = state.pantry.reduce((m, p) => Math.max(m, p.rowNumber), 1);
      const insertAt = lastRow + 1;
      const maxNum = state.pantry.reduce((m, p) => Math.max(m, Number(p.id.replace(/\D/g, '')) || 0), 0);
      const newId = 'P' + String(maxNum + 1).padStart(2, '0');
      sheet.insertRowBefore(insertAt);
      sheet.getRange(insertAt, 1, 1, 9).setValues([[
        newId,
        String(body.ingredient || '').trim(),
        body.category || 'Produce',
        false,
        body.typicalUnit || 'Unit',
        'Shop Amazon Grocery',
        body.preferredAsin || '',
        body.preferredUrl || '',
        body.storefront || 'amazon_grocery',
      ]]);
      return jsonResponse_({ ok: true, id: newId, created: true });
    }

    if (action === 'saveWeeklyPlan') {
      const state = readState_();
      const recipeMap = {};
      state.recipes.forEach(r => { recipeMap[r.id] = r; });
      const rows = (body.weeklyPlan || []).slice(0, 4).map((slot, idx) => {
        const r = recipeMap[slot.recipeId];
        return [
          slot.slot || ('Dinner ' + (idx + 1)),
          slot.recipeId,
          r ? r.title : '',
          r ? r.cuisine : '',
          r ? (r.activeMin + ' min') : '',
          r ? (r.totalMin + ' min') : '',
          Number(slot.servings) || 4,
          slot.status || 'Planned',
        ];
      });
      ss.getSheetByName('Weekly_Plan').getRange(2, 1, rows.length, 8).setValues(rows);

      if (Array.isArray(body.shoppingRows) && body.shoppingRows.length > 0) {
        const capped = body.shoppingRows.slice(0, 26);
        while (capped.length < 26) capped.push(['', '', '', '', '', '', '']);
        ss.getSheetByName('Shopping_List').getRange(2, 1, 26, 7).setValues(capped);
      }
      return jsonResponse_({ ok: true });
    }

    if (action === 'addRecipe') {
      const sheet = ss.getSheetByName('Recipes');
      const state = readState_();
      const maxNum = state.recipes.reduce((m, r) => Math.max(m, Number(r.id.replace(/\D/g, '')) || 0), 0);
      const newId = 'R' + String(maxNum + 1).padStart(2, '0');
      const ingredients = Array.isArray(body.ingredients) ? body.ingredients : [];
      const steps = Array.isArray(body.steps) ? body.steps : [];
      const activeMin = Math.min(Number(body.activeMin) || 20, 30);
      const totalMin = Math.max(Number(body.totalMin) || activeMin + 15, activeMin);
      const row = [
        newId,
        String(body.title || '').trim(),
        String(body.cuisine || 'Mediterranean').trim(),
        String(body.cookingStyle || 'One Pan').trim(),
        activeMin + ' min',
        totalMin + ' min',
        Number(body.servings) || 4,
        String(body.dietaryNotes || 'LDL-Friendly / High Fiber / No Fish').trim(),
        ingredients.map(i => i.name).join('; '),
        String(body.imageUrl || '/images/recipes/r01.jpg').trim(),
        JSON.stringify(ingredients),
        JSON.stringify(steps),
      ];
      sheet.getRange(state.recipes.length + 2, 1, 1, 12).setValues([row]);
      return jsonResponse_({ ok: true, id: newId });
    }

    if (action === 'updateRecipeImage') {
      const state = readState_();
      const idx = state.recipes.findIndex(r => r.id === body.id);
      if (idx === -1) return jsonResponse_({ error: 'Recipe not found' });
      ss.getSheetByName('Recipes').getRange(idx + 2, 10).setValue(String(body.imageUrl || '').trim());
      return jsonResponse_({ ok: true });
    }

    return jsonResponse_({ error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonResponse_({ error: String(err) });
  }
}
