import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const match = html.match(/<script id="tea-cost-utils">([\s\S]*?)<\/script>/);
assert.ok(match, 'index.html exposes tea-cost-utils script');
assert.match(html, /:aria-label="herb\.name \+ '克数'"/, 'gram inputs are labeled with each herb name');
assert.match(html, /clearCurrentGrams/, 'cost page exposes a clear grams action');
assert.match(html, /visibleRecipeCards/, 'cost page limits the inline recipe rail');
assert.match(html, /showRecipeSheet/, 'cost page exposes an all-recipes sheet for long recipe lists');
assert.match(html, /recipePickerSearch/, 'all-recipes sheet supports recipe search');
assert.match(html, /safeSaveArray/, 'localStorage writes are wrapped in safeSaveArray');
assert.match(html, /cancelRecipeEdit/, 'recipe edit mode exposes a cancel action');
assert.match(html, /deleteActiveRecipe/, 'recipe edit mode exposes a delete action');
assert.match(html, />\s*删除该配方\s*</, 'recipe edit mode renders a delete recipe button');

const context = { window: {} };
vm.createContext(context);
vm.runInContext(match[1], context);

const utils = context.window.TeaCostUtils;
assert.ok(utils, 'TeaCostUtils is attached to window');
const plain = value => JSON.parse(JSON.stringify(value));

assert.equal(utils.calculateUnitPrice(43, 500), 0.086);
assert.equal(utils.calculateUnitPrice(10, 0), 0);
assert.equal(utils.formatUnitPrice(43 / 500), '0.0860');
assert.equal(utils.calculateRowCost({ unitPrice: 0.086 }, 10), 0.86);
assert.deepEqual(
  plain(utils.priceMapFromHerbs([
    { id: 'h1', unitPrice: 0.086 },
    { id: 'h2', unitPrice: 0.32 },
    { id: 'bad', unitPrice: 'nope' }
  ])),
  { h1: 0.086, h2: 0.32, bad: 0 }
);
assert.equal(
  utils.calculateTotalCost(
    [
      { id: 'h1', unitPrice: 0.086 },
      { id: 'h2', unitPrice: 0.32 }
    ],
    { h1: 10, h2: 8 }
  ),
  3.42
);
assert.equal(
  utils.calculateRecipeCost(
    {
      items: [
        { herbId: 'h1', grams: 10 },
        { herbId: 'h2', grams: 8 },
        { herbId: 'missing', grams: 99 }
      ]
    },
    { h1: 0.086, h2: 0.32 }
  ),
  3.42
);
assert.deepEqual(
  plain(utils.recipeItemsFromGrams({ h1: 10, h2: 0, h3: '', h4: -2, h5: 1.5 })),
  [
    { herbId: 'h1', grams: 10 },
    { herbId: 'h5', grams: 1.5 }
  ]
);
assert.deepEqual(plain(utils.gramsFromRecipe({ items: [{ herbId: 'h1', grams: 5 }] })), { h1: 5 });
assert.equal(utils.validateImportPayload({ herbs: [], recipes: [] }), true);
assert.equal(utils.validateImportPayload({ herbs: {}, recipes: [] }), false);
assert.equal(utils.validateImportPayload({ herbs: [{ name: '', totalWeight: 1, totalPrice: 1 }], recipes: [] }), true);
assert.equal(utils.validateImportPayload({ herbs: [], recipes: [{ name: '坏配方', items: 'bad' }] }), true);
assert.equal(utils.sanitizeImportPayload({ herbs: {}, recipes: [] }), null);
assert.deepEqual(
  plain(utils.sanitizeImportPayload({
    herbs: [
      { id: 'h1', name: '黄芪', totalWeight: 500, totalPrice: 43 },
      { id: 'bad-empty-name', name: '', totalWeight: 100, totalPrice: 20 },
      { id: 'bad-weight', name: '麦冬', totalWeight: 0, totalPrice: 20 },
      { id: 'h2', name: '枸杞', totalWeight: 100, totalPrice: 30 }
    ],
    recipes: [
      {
        id: 'r1',
        name: '有效配方',
        items: [
          { herbId: 'h1', grams: 10 },
          { herbId: 'missing', grams: 8 },
          { herbId: 'h2', grams: -1 }
        ]
      },
      { id: 'bad-recipe', name: '', items: [{ herbId: 'h1', grams: 5 }] },
      { id: 'bad-items', name: '坏明细', items: 'not-array' }
    ]
  })),
  {
    herbs: [
      { id: 'h1', name: '黄芪', totalWeight: 500, totalPrice: 43 },
      { id: 'h2', name: '枸杞', totalWeight: 100, totalPrice: 30 }
    ],
    recipes: [
      {
        id: 'r1',
        name: '有效配方',
        items: [{ herbId: 'h1', grams: 10 }]
      }
    ]
  }
);
assert.deepEqual(
  plain(utils.removeHerbFromRecipes(
    [
      {
        id: 'r1',
        items: [
          { herbId: 'h1', grams: 1 },
          { herbId: 'h2', grams: 2 }
        ]
      }
    ],
    'h1'
  )),
  [{ id: 'r1', items: [{ herbId: 'h2', grams: 2 }] }]
);
