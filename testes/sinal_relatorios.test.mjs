import { test } from 'node:test';
import assert from 'node:assert/strict';
import { valorSinal, restante, sinalPendente } from '@/lib/sinal';
import { calcular, ultimosMeses, csv, janela } from '@/lib/relatorios';

const r = { itens: [['Serviço', 300]], pecas: [{ nome: 'Peça', qtd: 1, valor: 200 }], pecaItem: true, sinalPct: 50 };

test('sinal é a porcentagem do total e o restante desconta o que foi pago', () => {
  assert.equal(valorSinal(r), 250);
  assert.equal(sinalPendente(r), true);
  const pago = { ...r, sinalPago: { em: '2027-01-05', valor: 250 } };
  assert.equal(restante(pago), 250);
  assert.equal(sinalPendente(pago), false);
  assert.equal(valorSinal({ ...r, sinalPct: 33 }), 0, 'só as porcentagens do menu');
});

test('janela do período', () => {
  assert.deepEqual(janela('mes', '2027-02-14'), ['2027-02-01', '2027-02-28']);
  assert.deepEqual(janela('passado', '2027-01-14'), ['2026-12-01', '2026-12-31']);
});

test('relatório: taxa de aprovação, faturamento e ticket médio', () => {
  const lista = [
    { id: 1, status: 'concluido', concluidoEm: '2027-01-10T15:00:00Z', enviadoEm: '2027-01-05T10:00:00Z', aprovacao: { em: '2027-01-06T10:00:00Z' }, total: 300, atendeId: '' },
    { id: 2, status: 'concluido', concluidoEm: '2027-01-12T15:00:00Z', enviadoEm: '2027-01-08T10:00:00Z', aprovacao: { em: '2027-01-11T10:00:00Z' }, total: 500, atendeId: 'u1', pagamento: { em: '2027-01-13' } },
    { id: 3, status: 'aguardando', enviadoEm: '2027-01-09T10:00:00Z', total: 900 },
    { id: 4, status: 'concluido', concluidoEm: '2026-12-10T15:00:00Z', total: 100 },
  ];
  const d = calcular(lista, 'mes', '2027-01-20');
  assert.equal(d.enviados, 3);
  assert.equal(d.aprovados, 2);
  assert.equal(d.taxa, 67);
  assert.equal(d.faturamento, 800);
  assert.equal(d.ticket, 400);
  assert.equal(d.recebido, 500);
  assert.equal(d.diasAprovar, 2);
  assert.equal(d.porTecnico[0].id, 'u1');
  const m = ultimosMeses(lista, '2027-01-20');
  assert.equal(m.length, 6);
  assert.equal(m[5].total, 800);
  assert.equal(m[4].total, 100);
});

test('planilha abre no Excel em português', () => {
  const t = csv([['a', 'b;c'], [1.5, 'x"y']]);
  assert.ok(t.startsWith('\uFEFF'));
  assert.equal(t.slice(1), 'a;"b;c"\r\n1,50;"x""y"');
});
