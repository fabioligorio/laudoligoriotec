// Contas do orçamento: é o que vira PIX e cobrança. Se um teste daqui quebrar, não publique.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { totalOriginal, totalDoOrcamento, itensDoOrcamento, opcionaisDe, totaisSeparados, garantiaAte, manutencaoEm, diasDoTexto, numero } from '@/lib/format';

const base = { itens: [['Diagnóstico', 120], ['Mão de obra', 150]], pecas: [{ nome: 'Motor', qtd: 1, valor: 352 }], pecaItem: true };

test('soma serviços e peças', () => {
  assert.equal(totalOriginal(base), 622);
  assert.equal(itensDoOrcamento(base).length, 3);
});

test('peça com quantidade multiplica', () => {
  assert.equal(totalOriginal({ ...base, pecas: [{ nome: 'Capacitor', qtd: 3, valor: 30 }] }), 360);
});

test('peças fora da tabela não somam', () => {
  assert.equal(totalOriginal({ ...base, pecaItem: false }), 270);
});

test('opcional só entra no total se o cliente escolheu', () => {
  const r = { ...base, opcionais: [['Limpeza', 90], ['', ''], ['Mangueira', 65]] };
  assert.equal(opcionaisDe(r).length, 2);
  assert.equal(totalDoOrcamento(r), 622);
  assert.equal(totalDoOrcamento({ ...r, opcEscolha: [0] }), 712);
  assert.equal(totalDoOrcamento({ ...r, opcEscolha: [0, 2] }), 777);
  assert.equal(totalDoOrcamento({ ...r, opcEscolha: [1, 9] }), 622, 'índice vazio ou inexistente não soma');
});

test('aditivo só soma depois de aceito', () => {
  const r = { ...base, aditivos: [{ status: 'pendente', itens: [['Extra', 50]] }, { status: 'aceito', itens: [['Cabo', 40]] }, { status: 'recusado', itens: [['X', 99]] }] };
  assert.equal(totalOriginal(r), 622);
  assert.equal(totalDoOrcamento(r), 662);
});

test('serviços e produtos separados', () => {
  const r = { ...base, opcionais: [['Limpeza', 90]], opcEscolha: [0] };
  assert.deepEqual(totaisSeparados(r), { servicos: 360, produtos: 352 });
});

test('garantia conta da conclusão', () => {
  const r = { status: 'concluido', concluidoEm: '2027-01-10T15:00:00Z', garDias: 90 };
  assert.equal(garantiaAte(r), '2027-04-10');
  assert.equal(garantiaAte({ ...r, status: 'aprovado' }), '', 'sem conclusão, sem data');
});

test('prazo de garantia tirado do texto', () => {
  assert.equal(diasDoTexto('Garantia da peça: 90 dias\nGarantia da mão de obra: 90 dias'), 90);
  assert.equal(diasDoTexto('Peça: 1 ano. Mão de obra: 90 dias'), 0, 'prazos diferentes: não adivinha');
  assert.equal(diasDoTexto('6 meses'), 180);
  assert.equal(diasDoTexto(''), 0);
});

test('manutenção no fim do mês não pula mês', () => {
  assert.equal(manutencaoEm({ status: 'concluido', concluidoEm: '2027-01-31T15:00:00Z', manutMeses: 1 }), '2027-02-28');
});

test('número da ordem', () => {
  assert.equal(numero({ seq: 7 }), '0007');
  assert.equal(numero({ num: ' 123 ' }), '123');
});
