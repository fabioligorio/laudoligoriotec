import { test } from 'node:test';
import assert from 'node:assert/strict';
import { limparCatalogo, baixaDaOrdem, aplicarEstoque, estoqueBaixo } from '@/lib/catalogo';
import { codigoPix, crc16 } from '@/lib/pix';
import { estadoConta } from '@/lib/plano';

test('baixa de estoque pelo nome, somando quantidades', () => {
  const cat = { itens: limparCatalogo([{ id: 'abc123x', tipo: 'peca', nome: 'Capacitor 25uF', valor: 30, estoque: 5, minimo: 2 }, { id: 'def456y', tipo: 'peca', nome: 'Motor', estoque: '' }]) };
  const b = baixaDaOrdem({ pecas: [{ nome: 'capacitor 25UF', qtd: 2 }, { nome: 'Capacitor 25uF', qtd: '' }, { nome: 'Motor', qtd: 1 }] }, cat);
  assert.deepEqual(b, [{ id: 'abc123x', qtd: 3 }]);
  const depois = aplicarEstoque(cat, b, -1);
  assert.equal(depois.itens[0].estoque, 2);
  assert.equal(estoqueBaixo(depois.itens[0]), true);
  assert.equal(aplicarEstoque(depois, b, 1).itens[0].estoque, 5, 'reabrir devolve');
});

test('código PIX copia e cola válido', () => {
  const c = codigoPix({ chave: '24302178000155', nome: 'LigorioTec', cidade: 'Curitiba', valor: 622, txid: 'OS0007' });
  assert.match(c, /^000201/);
  assert.equal(c.slice(-4), crc16(c.slice(0, -4)), 'CRC confere');
  assert.match(c, /5406622\.00/);
});

test('situação da conta', () => {
  const agora = Date.parse('2027-01-10T12:00:00Z');
  assert.equal(estadoConta({ testeAte: '2027-01-20T00:00:00Z' }, agora).situacao, 'teste');
  assert.equal(estadoConta({ testeAte: '2027-01-01T00:00:00Z' }, agora).situacao, 'vencida');
  assert.equal(estadoConta({ situacao: 'ativa', pagoAte: '2027-02-10T00:00:00Z' }, agora).dias, 31);
  assert.equal(estadoConta({ situacao: 'suspensa', pagoAte: '2027-02-10T00:00:00Z' }, agora).pode, false);
});
