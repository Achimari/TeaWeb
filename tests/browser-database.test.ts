// The browser checks reset their database before every test, so they must never be pointed at one that matters.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { throwawayUrl } from './helpers/database.ts';

const SERVER = 'postgresql://tea:tea@127.0.0.1:5433/postgres';

test('only a database named like a throwaway one can be reset by the browser checks', () => {
  for (const name of ['tea', 'postgres', 'tea_e2e_', 'tea_e2e_production', 'tea_e2e_0123456789ab;drop', '', undefined])
    assert.throws(() => throwawayUrl(name, SERVER), /throwaway/, String(name));
  assert.equal(throwawayUrl('tea_e2e_0123456789ab', SERVER), 'postgresql://tea:tea@127.0.0.1:5433/tea_e2e_0123456789ab');
});
test('without TEST_DATABASE_URL the browser checks stop instead of falling back to the app’s database', () => {
  assert.throws(() => throwawayUrl('tea_e2e_0123456789ab', ''), /TEST_DATABASE_URL/);
});
