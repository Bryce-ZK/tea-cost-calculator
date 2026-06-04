# Tea Cost Calculator Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a directly runnable mobile H5 "茶包汤包成本计算器" as a single Vue 3 CDN `index.html`.

**Architecture:** `index.html` owns the Vue app, embedded Apple-style CSS, and all UI templates. Pure calculator/storage helper functions are attached to `window.TeaCostUtils` so a Node test script can load and verify core behavior without a browser framework. The UI keeps normal calculation grams separate from recipe edit draft grams.

**Tech Stack:** HTML, embedded CSS, Vue 3 CDN, vanilla JavaScript, localStorage, Node `assert` tests.

---

## File Structure

- Create `index.html`: the complete single-file app, including Vue template, styles, state, persistence, import/export, and helper functions.
- Create `tests/tea-cost-utils.test.mjs`: Node tests that read `index.html`, extract `window.TeaCostUtils`, and verify core calculation/data behavior.
- Existing docs remain unchanged except for this implementation plan.

## Task 1: Core Helper Test Harness

**Files:**
- Create: `tests/tea-cost-utils.test.mjs`
- Test target: `index.html`

- [ ] **Step 1: Write the failing test**

```js
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const match = html.match(/<script id="tea-cost-utils">([\s\S]*?)<\/script>/);
assert.ok(match, 'index.html exposes tea-cost-utils script');

const context = { window: {} };
vm.createContext(context);
vm.runInContext(match[1], context);
const utils = context.window.TeaCostUtils;
assert.ok(utils, 'TeaCostUtils is attached to window');

assert.equal(utils.calculateUnitPrice(43, 500), 0.086);
assert.equal(utils.formatUnitPrice(43 / 500), '0.0860');
assert.equal(utils.calculateRowCost({ unitPrice: 0.086 }, 10), 0.86);
assert.equal(utils.calculateTotalCost([{ id: 'h1', unitPrice: 0.086 }, { id: 'h2', unitPrice: 0.32 }], { h1: 10, h2: 8 }), 3.42);
assert.deepEqual(utils.recipeItemsFromGrams({ h1: 10, h2: 0, h3: '', h4: -2, h5: 1.5 }), [{ herbId: 'h1', grams: 10 }, { herbId: 'h5', grams: 1.5 }]);
assert.deepEqual(utils.gramsFromRecipe({ items: [{ herbId: 'h1', grams: 5 }] }), { h1: 5 });
assert.equal(utils.validateImportPayload({ herbs: [], recipes: [] }), true);
assert.equal(utils.validateImportPayload({ herbs: {}, recipes: [] }), false);
assert.deepEqual(utils.removeHerbFromRecipes([{ id: 'r1', items: [{ herbId: 'h1', grams: 1 }, { herbId: 'h2', grams: 2 }] }], 'h1'), [{ id: 'r1', items: [{ herbId: 'h2', grams: 2 }] }]);
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node tests/tea-cost-utils.test.mjs`

Expected: FAIL because `index.html` does not exist yet or does not expose `tea-cost-utils`.

- [ ] **Step 3: Implement `window.TeaCostUtils` in `index.html`**

Create a `<script id="tea-cost-utils">` block that defines:

```js
window.TeaCostUtils = {
  calculateUnitPrice(totalPrice, totalWeight) {
    const price = Number(totalPrice);
    const weight = Number(totalWeight);
    if (!Number.isFinite(price) || !Number.isFinite(weight) || price <= 0 || weight <= 0) return 0;
    return Math.round((price / weight) * 10000) / 10000;
  },
  formatUnitPrice(value) {
    const number = Number(value);
    return Number.isFinite(number) ? number.toFixed(4) : '0.0000';
  },
  normalizeGrams(value) {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : 0;
  },
  calculateRowCost(herb, grams) {
    return Math.round((Number(herb.unitPrice) || 0) * this.normalizeGrams(grams) * 100) / 100;
  },
  calculateTotalCost(herbs, gramsMap) {
    return Math.round(herbs.reduce((sum, herb) => sum + this.calculateRowCost(herb, gramsMap[herb.id]), 0) * 100) / 100;
  },
  recipeItemsFromGrams(gramsMap) {
    return Object.entries(gramsMap)
      .map(([herbId, grams]) => ({ herbId, grams: this.normalizeGrams(grams) }))
      .filter(item => item.grams > 0);
  },
  gramsFromRecipe(recipe) {
    return Object.fromEntries((recipe?.items || []).map(item => [item.herbId, this.normalizeGrams(item.grams)]).filter(([, grams]) => grams > 0));
  },
  validateImportPayload(payload) {
    return !!payload && Array.isArray(payload.herbs) && Array.isArray(payload.recipes);
  },
  removeHerbFromRecipes(recipes, herbId) {
    return recipes.map(recipe => ({ ...recipe, items: (recipe.items || []).filter(item => item.herbId !== herbId) }));
  }
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node tests/tea-cost-utils.test.mjs`

Expected: PASS with exit code 0.

## Task 2: Single-File App UI And State

**Files:**
- Modify: `index.html`
- Test: `tests/tea-cost-utils.test.mjs`

- [ ] **Step 1: Expand `index.html` with the full Vue app**

Implement:
- viewport meta and title
- Apple-style CSS using `#F2F2F7`, `#FFFFFF`, `#007AFF`, 16px cards, bottom blur tab bar, active feedback
- three tab views
- herb add/edit action sheet with 24 built-in tags
- cost page sticky total board, search, recipe rail, inline gram inputs
- recipe edit mode with add-to-recipe expansion and complete button
- profile page with overview, JSON export/import, and destructive confirmations

- [ ] **Step 2: Keep state boundaries explicit**

Use these state fields in Vue:

```js
activeTab,
herbs,
recipes,
normalCalcGrams,
recipeDraftGrams,
searchText,
activeRecipeId,
isAddingHerbsToRecipe
```

Entering recipe mode fills `recipeDraftGrams`. It must not overwrite `normalCalcGrams`.

- [ ] **Step 3: Run helper tests after UI expansion**

Run: `node tests/tea-cost-utils.test.mjs`

Expected: PASS with exit code 0.

## Task 3: Browser Verification

**Files:**
- Verify: `index.html`

- [ ] **Step 1: Serve the app locally**

Run: `python -m http.server 4173`

Expected: local app available at `http://localhost:4173/index.html`.

- [ ] **Step 2: Open and inspect in the in-app browser**

Open: `http://localhost:4173/index.html`

Verify visible initial state:
- app title is "茶包汤包成本计算器"
- bottom tabs are visible
- empty herb library message appears
- no horizontal overflow at mobile width

- [ ] **Step 3: Exercise critical flows**

In the browser, verify:
- add "黄芪" with `500g` and `43元`
- unit price shows `¥0.0860/g`
- cost tab input `10g` shows total `¥0.86`
- save recipe as "测试配方"
- recipe card appears
- entering recipe mode shows only recipe herbs
- completing recipe edit returns to normal mode
- profile counts show 1 herb and 1 recipe

- [ ] **Step 4: Re-run automated tests**

Run: `node tests/tea-cost-utils.test.mjs`

Expected: PASS with exit code 0.

## Task 4: Final Review

**Files:**
- Review: `index.html`
- Review: `tests/tea-cost-utils.test.mjs`

- [ ] **Step 1: Check requirements coverage**

Confirm the implementation covers:
- three tabs
- localStorage persistence
- 24 built-in herb tags
- add/edit/delete herbs
- inline cost calculation
- save/edit recipes
- import/export JSON
- clear herbs and clear recipes confirmations

- [ ] **Step 2: Report git limitation**

Because this workspace is not a Git repository, do not run commit commands. Report created files and verification evidence instead.
