# Tea Bag Soup Pack Cost Calculator Design

## Summary

Build a mobile-first H5 single page app named "茶包汤包成本计算器". The app helps users manage herb purchase costs, calculate per-serving formula cost in real time, save fixed recipes, and manage all data locally.

The deliverable is one directly runnable `index.html` file using Vue 3 from a CDN, embedded CSS, embedded JavaScript, and `localStorage` persistence.

## Goals

- Provide an Apple-style mobile UI with three bottom tabs: 药材库, 成本计算, 我的.
- Let users add herbs without preset prices, then calculate unit price from total purchase weight and total purchase price.
- Let users enter grams inline on the cost page and see total cost update immediately.
- Let users save current gram inputs as reusable recipes.
- Let users edit an existing recipe in a dedicated recipe mode.
- Let users export, import, and clear local data.

## Non-Goals

- No backend, login, cloud sync, or network persistence.
- No package build step or local dependency installation.
- No preset herb prices.
- No desktop-first layout; desktop can show the same centered mobile app shell.

## Technology

- HTML: one `index.html`.
- CSS: embedded in the file.
- JavaScript: embedded in the file.
- Framework: Vue 3 via CDN.
- Storage: `localStorage`.

## Visual Design

- Viewport meta:
  `<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">`
- Background: `#F2F2F7`.
- Cards: `#FFFFFF`, `16px` radius, light shadow.
- Primary color: Apple blue `#007AFF`.
- Bottom tab bar: fixed, translucent, `backdrop-filter: blur(10px)`.
- Buttons and tappable controls include `:active` opacity feedback.
- Layout is mobile-first with safe-area padding for modern phones.

## Data Model

### Herbs

Stored under `tea_cost_herbs`.

```json
[
  {
    "id": "h_1780550000000_ab12",
    "name": "黄芪",
    "totalWeight": 500,
    "totalPrice": 43,
    "unitPrice": 0.086,
    "createdAt": 1780550000000,
    "updatedAt": 1780550000000
  }
]
```

`unitPrice` is calculated as `totalPrice / totalWeight` and displayed with four decimal places.

### Recipes

Stored under `tea_cost_recipes`.

```json
[
  {
    "id": "r_1780550000000_cd34",
    "name": "养生茶包",
    "items": [
      { "herbId": "h_1780550000000_ab12", "grams": 10 }
    ],
    "createdAt": 1780550000000,
    "updatedAt": 1780550000000
  }
]
```

Recipe items reference herbs by `herbId`. If a referenced herb has been deleted, it is ignored in visible calculations and can be omitted when the recipe is updated.

## Built-In Herb Tags

The add-herb sheet includes 24 common herb names for quick selection:

黄芪, 麦冬, 枸杞, 党参, 茯苓, 陈皮, 桂圆, 红枣, 当归, 甘草, 山药, 薏苡仁, 百合, 莲子, 芡实, 沙参, 玉竹, 菊花, 金银花, 罗汉果, 桔梗, 川贝, 白术, 五指毛桃.

Selecting a tag only fills the herb name. Users must still enter purchase weight and total price.

## Tab 1: Herb Library

The Herb Library manages base herb purchase data.

UI:
- Header with floating "添加药材" button.
- Herb cards show name, purchase weight, purchase total price, and unit price.
- Empty state explains that the user should add herbs first.
- Bottom action sheet for adding or editing herbs.

Behavior:
- Add sheet supports quick herb tags and manual name input.
- Required fields: herb name, purchase total weight in grams, purchase total price in yuan.
- Weight and price must be positive numbers.
- Saving calculates `unitPrice` from weight and price.
- Existing herb cards support edit and delete.
- Delete asks for confirmation and also removes that herb from recipe items.

## Tab 2: Cost And Recipes

The Cost page calculates costs and manages recipes.

UI:
- Sticky top total cost board with large amount and "保存为固定配方" button.
- Search input filters herbs by name.
- Horizontal recipe card list appears only when saved recipes exist.
- Herb list displays herbs from the library.
- Each herb row includes inline gram input and calculated row subtotal.

Normal mode:
- All matching herbs are visible.
- Users directly enter grams for any herb.
- Total cost updates from `sum(grams * unitPrice)`.
- Save recipe button opens a modal to enter a recipe name.
- Saving stores only herbs with grams greater than zero.
- Saving is disabled or rejected when no grams are entered.

Recipe mode:
- Clicking a recipe card enters edit mode.
- Current grams are loaded from the recipe.
- The list initially shows only herbs included in the recipe.
- Search filters within the visible recipe herbs unless add-herb expansion is active.
- Bottom recipe-mode actions appear:
  - "添加新药材至配方" toggles an expanded list of all library herbs so users can add more items.
  - "完成配方编辑" saves the current nonzero grams back to the selected recipe and exits recipe mode.
- Setting an herb's grams to zero removes it from the recipe when saving.
- Leaving the Cost tab does not discard current unsaved normal-mode gram inputs.

## Tab 3: Profile

The Profile page is an iOS settings-style local data center.

UI:
- User card with default avatar and "本地用户".
- Data overview card with herb count and recipe count.
- Data management grouped card.
- About/instructions grouped card.

Behavior:
- Export JSON downloads all local data:
  `{ "version": 1, "herbs": [...], "recipes": [...], "exportedAt": 1780550000000 }`
- Import JSON reads a selected file, validates that `herbs` and `recipes` are arrays, then overwrites local data.
- Clear herb library requires confirmation and clears herbs, current gram inputs, and recipe items that reference removed herbs.
- Clear all recipes requires confirmation and clears recipes only.

## State Management

Vue state:
- `activeTab`
- `herbs`
- `recipes`
- `normalCalcGrams` object keyed by herb id for non-recipe calculation drafts
- `recipeDraftGrams` object keyed by herb id for active recipe editing
- `searchText`
- `activeRecipeId`
- `isRecipeMode`
- `isAddingHerbsToRecipe`
- modal/action-sheet state

Computed values:
- `filteredHerbs`
- `visibleCalculationHerbs`
- `totalCost`
- `rowCost(herb)`
- `herbCount`
- `recipeCount`

Watchers persist `herbs` and `recipes` to `localStorage`.

Normal calculation drafts and active recipe edit drafts are intentionally separate. Entering recipe mode loads recipe data into `recipeDraftGrams` and does not overwrite `normalCalcGrams`; exiting recipe mode returns to the previous normal calculation inputs.

## Error Handling

- Invalid add/edit herb input shows inline validation text.
- Invalid recipe save input shows modal validation text.
- Invalid import JSON shows an alert and does not overwrite existing data.
- Confirm dialogs protect destructive actions.
- Calculations treat empty, negative, or invalid gram values as zero.

## Testing And Verification

After implementation, verify in browser:

1. Initial empty state renders all three tabs.
2. Add herb via quick tag and manual name.
3. Unit price displays to four decimals.
4. Edit herb updates unit price and recalculates active costs.
5. Delete herb removes it from recipe calculations.
6. Cost page inline grams update row and total cost immediately.
7. Save current grams as a named recipe.
8. Click recipe card, enter recipe mode, edit grams, add new herb, complete edit.
9. Search filters herbs in normal and recipe mode.
10. Export JSON downloads valid data.
11. Import JSON overwrites valid data and rejects invalid data.
12. Clear herb library and clear recipes both require confirmation.
13. Mobile layout has no clipped content, tab overlap, or horizontal scrolling.

## Open Constraints

- The workspace is not currently a Git repository, so this spec cannot be committed unless a repository is initialized later.
