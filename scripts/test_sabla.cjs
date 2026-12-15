const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const context = vm.createContext({window: {}});
for (const file of ['sabla/common.js', 'programme-data.js']) {
  vm.runInContext(fs.readFileSync('overrides/forum/' + file, 'utf8'), context);
}
const {Sabla, ForumProgramme, forumDayRows} = context.window;
assert.equal(Sabla.minutes, 30);
assert.equal(Sabla.tables.length, 6);
assert.equal(Sabla.tasks.length, 12);
assert.ok(Sabla.tasks.every(([title, description, activities]) =>
  title && description && activities.length > 0));
const [first, second] = ForumProgramme;
assert.ok(first.some(row => row.key === 'journey'));
assert.ok(!second.some(row => row.key === 'journey'));
assert.ok(first.some(row => row.key === 'lab'));
assert.ok(second.some(row => row.media === 'story'));
for (const day of [1, 2]) {
  const rows = forumDayRows(day);
  assert.equal(new Set(rows.map(row => row.key)).size, rows.length);
  assert.equal(rows.at(-1).page, 'evaluation');
}
console.log('Sabla duration, task cards, tables and both days of the programme passed.');
