import { cache } from 'react';
import { lerEmpresa, contaDoLink } from './store';
import { completa, EMPRESA_PADRAO, EMPRESA_VAZIA } from './empresa';
import { LEGADO } from './auth';
import { sessaoAtual } from './sessao';

const base = (conta) => (conta === LEGADO ? EMPRESA_PADRAO : EMPRESA_VAZIA);

// Dados da empresa de uma conta, lidos uma vez por requisição. Se o banco falhar, valem os padrões:
// a página do cliente nunca cai por causa disso.
export const empresaDaConta = cache(async (conta) => {
  try {
    return completa(await lerEmpresa(conta), base(conta));
  } catch (e) {
    console.error('empresa', e);
    return completa(null, base(conta));
  }
});

// A empresa de quem está logado. Sem login (tela de entrada, cadastro), vale a LigorioTec,
// que é quem desenvolve o sistema.
export const empresaAtual = cache(async () => {
  const s = await sessaoAtual().catch(() => null);
  return s ? empresaDaConta(s.conta) : completa(null);
});

// Para as páginas públicas: a empresa dona do item aberto pelo link.
// Sem o item (link desativado), procura a dona pelo próprio link; sem nada, nome em branco.
export async function empresaDoLink(item, tipo, token) {
  if (item?.conta) return empresaDaConta(item.conta);
  const conta = await contaDoLink(tipo, token);
  return conta ? empresaDaConta(conta) : completa(null, EMPRESA_VAZIA);
}
