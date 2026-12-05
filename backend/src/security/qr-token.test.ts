import test from 'node:test';
import assert from 'node:assert/strict';
import { createTicketToken, hashTicketToken, verifyTicketToken } from './qr-token';

const secret = 'test-only-secret-with-at-least-32-characters-long';

test('ticket token verifies for its original ticket id', () => {
  const token = createTicketToken('ticket-123', secret);
  assert.equal(verifyTicketToken(token, secret), 'ticket-123');
});

test('ticket token rejects a modified signature', () => {
  const token = createTicketToken('ticket-123', secret);
  const modified = token.slice(0, -1) + (token.endsWith('a') ? 'b' : 'a');
  assert.equal(verifyTicketToken(modified, secret), null);
});

test('ticket token rejects malformed values and weak secrets', () => {
  assert.equal(verifyTicketToken('not-a-token', secret), null);
  assert.equal(verifyTicketToken(createTicketToken('ticket-123', secret), 'short'), null);
  assert.throws(() => createTicketToken('ticket-123', 'short'));
});

test('database hash is not the raw bearer token', () => {
  const token = createTicketToken('ticket-123', secret);
  assert.notEqual(hashTicketToken(token), token);
  assert.equal(hashTicketToken(token).length, 64);
});
