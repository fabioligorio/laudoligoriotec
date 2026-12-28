import { test } from 'node:test';
import assert from 'node:assert/strict';
import { documentoValido, FORMA_ASAAS } from '@/lib/asaas';

test('CPF e CNPJ com dígito verificador', () => {
  assert.equal(documentoValido('529.982.247-25'), true);
  assert.equal(documentoValido('529.982.247-24'), false);
  assert.equal(documentoValido('111.111.111-11'), false);
  assert.equal(documentoValido('24.302.178/0001-55'), true);
  assert.equal(documentoValido('24.302.178/0001-56'), false);
  assert.equal(documentoValido('123'), false);
});

test('forma de pagamento do Asaas vira a do sistema', () => {
  assert.equal(FORMA_ASAAS.PIX, 'PIX');
  assert.equal(FORMA_ASAAS.CREDIT_CARD, 'Cartão de crédito');
});
