import { test } from 'node:test';
import assert from 'node:assert/strict';
import { codigo, confere, base32, deBase32 } from '@/lib/totp';

// vetor oficial da RFC 6238 (SHA-1, segredo "12345678901234567890")
const SEG = base32(Buffer.from('12345678901234567890'));

test('código igual ao da norma (RFC 6238)', () => {
  assert.equal(codigo(SEG, Math.floor(59 / 30)), '287082');
  assert.equal(codigo(SEG, Math.floor(1111111109 / 30)), '081804');
  assert.equal(deBase32(SEG).toString(), '12345678901234567890');
});

test('aceita 30 s de diferença e recusa o resto', () => {
  const agora = 1111111109 * 1000;
  assert.equal(confere(SEG, '081804', agora), true);
  assert.equal(confere(SEG, '081804', agora + 30000), true);
  assert.equal(confere(SEG, '081804', agora + 90000), false);
  assert.equal(confere(SEG, '12345', agora), false);
});
