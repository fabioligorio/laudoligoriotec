// Senhas das pessoas: guardadas só como "impressão digital" (scrypt com sal próprio).
// Nem quem tem acesso ao banco consegue ler a senha de volta. Só no servidor.
import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto';

const tirar = (senha, sal) =>
  new Promise((ok, falha) => scrypt(String(senha), sal, 64, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? falha(e) : ok(k))));

export async function protegerSenha(senha) {
  const sal = randomBytes(16).toString('hex');
  return { sal, hash: (await tirar(senha, sal)).toString('hex') };
}

export async function senhaConfere(senha, u) {
  if (!u?.hash || !u?.sal) return false;
  const a = await tirar(senha, u.sal);
  const b = Buffer.from(u.hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

// Identificador curto, só letras minúsculas e números (contas e pessoas)
export const novoId = (n = 12) => randomBytes(n).toString('hex').slice(0, n);

export const emailValido = (s) => /^[^\s@]{1,64}@[^\s@]{1,120}\.[a-z]{2,}$/i.test(String(s || '').trim());
export const MIN_SENHA = 8;
