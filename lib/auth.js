// Sessão de login, guardada num cookie assinado.
// O cookie guarda "v2.conta.usuario.validade.assinatura": a assinatura é um HMAC-SHA256
// do resto, feito com a chave do servidor (variável APP_PASSWORD). Ninguém consegue forjar
// um cookie sem saber a chave, cada sessão expira sozinha, e trocar a chave derruba todas.
// Cookies antigos ("validade.assinatura", do tempo da senha única) continuam valendo
// para a conta da LigorioTec até expirarem.
// Usa só a Web Crypto, para funcionar também no middleware.
export const COOKIE = 'lt_sessao';
export const DURACAO_SESSAO = 60 * 60 * 24 * 30; // 30 dias, em segundos

// Conta da LigorioTec, primeira empresa a usar o sistema (dados sem prefixo no banco)
export const LEGADO = 'ligoriotec';

// Chave das assinaturas. No computador, sem a variável, usa uma chave de desenvolvimento.
export function segredo() {
  return process.env.APP_PASSWORD || (process.env.NODE_ENV !== 'production' ? 'desenvolvimento-local' : '');
}

const enc = new TextEncoder();

async function hmac(chaveTexto, msg) {
  const chave = await crypto.subtle.importKey(
    'raw', enc.encode('ligoriotec-sessao:' + chaveTexto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', chave, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// comparação em tempo constante (não revela quantos caracteres batem)
export function iguais(a, b) {
  a = String(a ?? '');
  b = String(b ?? '');
  let dif = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) dif |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return dif === 0;
}

const ID = /^[a-z0-9]{3,40}$/;

export async function criarSessao(chave, conta, usuario) {
  if (!ID.test(conta) || !ID.test(usuario)) throw new Error('Sessão inválida.');
  const validade = String(Math.floor(Date.now() / 1000) + DURACAO_SESSAO);
  const corpo = `v2.${conta}.${usuario}.${validade}`;
  return `${corpo}.${await hmac(chave, corpo)}`;
}

// Devolve { conta, usuario } ou null
export async function lerSessao(valor, chave) {
  if (!valor || !chave) return null;
  const p = String(valor).split('.');
  const vivo = (v) => /^\d{9,12}$/.test(v || '') && Number(v) > Date.now() / 1000;
  if (p.length === 2) {
    const [validade, sig] = p;
    if (!vivo(validade) || !sig) return null;
    return iguais(sig, await hmac(chave, validade)) ? { conta: LEGADO, usuario: 'admin' } : null;
  }
  if (p.length === 5 && p[0] === 'v2') {
    const [, conta, usuario, validade, sig] = p;
    if (!ID.test(conta) || !ID.test(usuario) || !vivo(validade) || !sig) return null;
    return iguais(sig, await hmac(chave, p.slice(0, 4).join('.'))) ? { conta, usuario } : null;
  }
  return null;
}
