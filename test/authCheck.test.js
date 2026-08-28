import assert from 'node:assert/strict';
import test from 'node:test';

import { getBearerToken } from '../middleware/authCheck.js';

test('extracts a token from a Bearer authorization header', () => {
  assert.equal(getBearerToken('Bearer header.payload.signature'), 'header.payload.signature');
});

test('rejects missing, empty, and unsupported authorization headers', () => {
  assert.equal(getBearerToken(), null);
  assert.equal(getBearerToken('Bearer   '), null);
  assert.equal(getBearerToken('Basic credentials'), null);
});
