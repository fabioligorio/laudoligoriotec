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

import { clientesDaPlanilha, lerCsv } from '@/lib/clientes';
import { precoMensal, precoAnual, podeMaisPessoa } from '@/lib/plano';
import { checklistsDe } from '@/lib/defaults';

test('planilha de clientes: Excel com ; e cabeçalho', () => {
  const t = '\uFEFFNome;Celular;E-mail;Cidade\r\nJúlia Souza;(41) 99999-1111;julia@x.com;Curitiba\r\n"Silva; Filhos";41988887777;;\r\n;;;\r\n';
  const r = clientesDaPlanilha(t);
  assert.equal(r.clientes.length, 2);
  assert.equal(r.clientes[0].whatsapp, '(41) 99999-1111');
  assert.match(r.clientes[0].obs, /E-mail: julia@x.com/);
  assert.equal(r.clientes[1].nome, 'Silva; Filhos');
  assert.equal(lerCsv('a,b\n1,2').length, 2);
});

test('planilha sem cabeçalho: 1ª coluna nome, 2ª telefone', () => {
  const r = clientesDaPlanilha('Ana Lima,41977776666\nBruno,41966665555');
  assert.equal(r.clientes.length, 2);
  assert.equal(r.clientes[1].whatsapp, '41966665555');
});

test('preços dos planos', () => {
  assert.equal(precoMensal('essencial', 1), 39.9);
  assert.equal(precoMensal('equipe', 3), 79.9);
  assert.equal(precoMensal('equipe', 5), 119.7);
  assert.equal(precoAnual('essencial', 1), 399);
});

test('Essencial pago aceita só uma pessoa; no teste, pode mais', () => {
  const agora = Date.parse('2027-01-10T12:00:00Z');
  const pago = { situacao: 'ativa', pagoAte: '2027-02-10T00:00:00Z', plano: 'essencial' };
  assert.equal(podeMaisPessoa(pago, 1, agora), false);
  assert.equal(podeMaisPessoa({ ...pago, plano: 'equipe' }, 4, agora), true);
  assert.equal(podeMaisPessoa({ testeAte: '2027-01-20T00:00:00Z' }, 3, agora), true);
});

test('checklists do modelo', () => {
  const c = checklistsDe('Instalação\nFixação\nTeste\n\nSó nome\n\nPreventiva\nLimpeza');
  assert.deepEqual(c.map((x) => x.nome), ['Instalação', 'Preventiva']);
  assert.equal(c[0].itens.length, 2);
});
