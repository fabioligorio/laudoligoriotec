// O que chega do navegador e o que vai para o link público do cliente.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fotoSegura, linkSeguro, limparRelatorio, paraCliente, assinaturaLimpa } from '@/lib/seguranca';
import { limparEmpresa } from '@/lib/empresa';

test('links perigosos são descartados', () => {
  assert.equal(linkSeguro('javascript:alert(1)'), '');
  assert.equal(linkSeguro('http://x.com'), '');
  assert.equal(linkSeguro('https://youtu.be/abc'), 'https://youtu.be/abc');
  assert.equal(fotoSegura('https://a.b/c.jpg"><script>'), '');
  assert.equal(fotoSegura('data:image/svg+xml;base64,AAA'), '');
});

test('limpa campos e ignora o que não é editável', () => {
  const r = limparRelatorio({ itens: [['a', '10'], ['b', 'x']], status: 'concluido', garDias: '90.4', manutMeses: 5, opcionais: [['o', 5]] }, ['itens', 'garDias', 'manutMeses', 'opcionais']);
  assert.deepEqual(r.itens, [['a', 10], ['b', '']]);
  assert.equal(r.garDias, 90);
  assert.equal(r.manutMeses, 0, 'só os prazos do menu');
  assert.equal('status' in r, false);
  assert.deepEqual(r.opcionais, [['o', 5]]);
});

test('o link do cliente não leva dados internos', () => {
  const c = paraCliente({ id: 'x', conta: 'c1', status: 'concluido', concluidoEm: '2027-01-10T15:00:00Z', garDias: 30, pagamento: { em: '2027-01-11' }, compartilhar: { token: 't' }, aprovacao: { nome: 'Ana', em: 'e', ip: '1.2.3.4' }, baixaEstoque: [1] });
  for (const k of ['id', 'conta', 'status', 'pagamento', 'compartilhar', 'baixaEstoque']) assert.equal(k in c, false, k);
  assert.equal(c.aprovacao.ip, undefined);
  assert.equal(c.garantiaAte, '2027-02-09');
});

test('assinatura só aceita PNG pequeno', () => {
  assert.equal(assinaturaLimpa('data:image/png;base64,AAAA', 'Ana').nome, 'Ana');
  assert.equal(assinaturaLimpa('data:image/jpeg;base64,AAAA', 'Ana'), null);
});

test('link de avaliação só https', () => {
  assert.equal(limparEmpresa({ avaliacao: 'javascript:x' }).avaliacao, '');
  assert.equal(limparEmpresa({ avaliacao: 'https://g.page/r/x/review' }).avaliacao, 'https://g.page/r/x/review');
});
