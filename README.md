# Hearth — Fast, \$0/Month Family Meal & Grocery PWA

A mobile-first weekly dinner planner, pantry tracker, and consolidated grocery list backed by **Google Sheets** and accelerated to **~20ms** with a **Cloudflare Workers** edge Stale-While-Revalidate cache.

- **[Try the Live Interactive Demo →](https://mitrak-meals-demo.andrewmitrak.workers.dev)** *(no sign-in required; edits stay in your browser)*

No subscriptions, no database servers to maintain, and your family's recipes and pantry live in a Google Sheet you own.

---

## Features

- **3-Week Meal Planning** — Plan *This Week*, *Next Week*, and *In 2 Weeks*; lock individual dinners (or the whole week) so ordered meals never get accidentally scrambled; undo toast on swaps/removals.
- **Smart Consolidated Shop List** — Automatically merges ingredients across your planned dinners, subtracts what's already in your Pantry, supports split-week orders (Dinners 1–2 vs. 3–4), remembers preferred Amazon ASINs for 1-tap multi-item cart adds, and includes a multi-select SMS text builder.
- **Built-In Recipe Library (including Budget Bytes Favorites) + Cooking Mode** — Filter by Kid-Friendly, Vegetarian, Extra Healthy, Favorites, Fewest-to-Buy, or Cuisine; clearly marked **Comfort Food** badges for richer dishes; hide/archive recipes you don't like; scale servings on the fly; swap proteins where applicable; track *times cooked*, *last cooked date*, star ratings, and cooking notes.
- **Pantry Inventory** — Toggle staples on/off from your phone with instant sync back to Google Sheets.
- **Lightning Fast PWA** — `< 290 KB` total initial page transfer (HTML + JS + CSS + API + 4 WebP hero photos), `~20ms` edge-cached API reads, offline-friendly service worker, and iOS/Android *Add to Home Screen* support.

---

## Try It Locally (Zero Setup)

```bash
git clone https://github.com/amitrak/mitrak-meals.git
cd mitrak-meals
npm install
npm run dev
```

Without a Google Sheet configured, Hearth boots automatically in **Local / Demo Mode** using the 44 starter recipes and saves changes to `localStorage`.

---

## Deploy Your Own in 10 Minutes (\$0/Month)

### 1. Create Your Google Sheet
Create a new Google Sheet with 4 tabs:
- `Recipes` (`ID`, `Title`, `Cuisine`, `Active_Min`, `Total_Min`, `Default_Servings`, `Dietary_Flags`, `Ingredients_JSON`, `Instructions`, `Image_URL`, `Source`)
- `Pantry` (`ID`, `Ingredient`, `Category`, `In_Pantry`, `Typical_Unit`, `Preferred_ASIN`, `Preferred_URL`, `Storefront`)
- `Weekly_Plan` (`Slot`, `Recipe_ID`, `Servings`, `Status`)
- `Shopping_List` (`Ingredient`, `Category`, `Quantity`, `Used_In`, `In_Pantry`, `Action`, `Preferred_Link`)

*(Tip: Copy the spreadsheet ID from its URL: `https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit`.)*

### 2. Deploy the Google Apps Script API
1. In your Google Sheet, open **Extensions → Apps Script**.
2. Paste the contents of [`apps-script/Code.gs`](apps-script/Code.gs) and replace `YOUR_GOOGLE_SPREADSHEET_ID_HERE` with your Sheet ID.
3. Click **Deploy → New deployment → Web app**:
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Copy the resulting `https://script.google.com/macros/s/.../exec` URL.

### 3. Configure & Deploy to Cloudflare Workers
```bash
cp .env.example .env
# Fill in VITE_SPREADSHEET_ID, VITE_APPS_SCRIPT_URL, and optional VITE_APP_NAME
```

Set your Apps Script URL as a Worker secret (so the edge SWR cache can proxy it):
```bash
npx wrangler secret put APPS_SCRIPT_URL
```

Build and deploy:
```bash
npm run build
npx wrangler deploy
```

*(To keep your family's meal planner private on a custom domain, uncomment the `workers_dev: false` and `routes` block in `wrangler.jsonc`.)*

### 4. Add to Home Screen
Open your deployed URL on iPhone (Safari → Share → **Add to Home Screen**) or Android (Chrome → **Install App**).

---

## Deploying a Public Static Demo

Want to host a read-only / browser-only demo like the live preview?

```bash
VITE_DEMO_MODE=true VITE_REPO_URL=https://github.com/amitrak/mitrak-meals npm run build
```

Deploy the `dist/` folder anywhere (Cloudflare Pages, Netlify, GitHub Pages, Vercel). You can also trigger Demo Mode on any deployment by appending `?demo=1` to the URL.

---

## Architecture & Performance

| Layer | Technology | Why |
| --- | --- | --- |
| Frontend PWA | Vite + React 19 + TypeScript | Code-split (`15.4 KB` app chunk + immutable `68 KB` React vendor chunk) |
| Edge Cache | Cloudflare Workers (`worker/index.ts`) | Stale-While-Revalidate cuts Apps Script `~2.5s` reads to **`~20ms`** |
| Database | Google Sheets + Apps Script | Free, human-editable, easy bulk edits, zero server ops |
| Recipe Photos | Self-hosted 600px WebP | `44` recipes = `1.6 MB` total (`~37 KB`/image), cached `immutable` for 1 year |

## License

MIT
