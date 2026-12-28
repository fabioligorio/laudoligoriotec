// Verificação em duas etapas (TOTP, o código de 6 números dos apps Google Authenticator, Microsoft Authenticator, Authy…)
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export function base32(buf) {
  let bits = 0, valor = 0, out = '';
  for (const b of buf) {
    valor = (valor << 8) | b; bits += 8;
    while (bits >= 5) { out += B32[(valor >>> (bits - 5)) & 31]; bits -= 5; }
  }
  if (bits > 0) out += B32[(valor << (5 - bits)) & 31];
  return out;
}
export function deBase32(s) {
  const t = String(s || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0, valor = 0;
  const out = [];
  for (const c of t) {
    valor = (valor << 5) | B32.indexOf(c); bits += 5;
    if (bits >= 8) { out.push((valor >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(out);
}

export const novoSegredo = () => base32(randomBytes(20));

export function codigo(segredo, passo) {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(passo));
  const h = createHmac('sha1', deBase32(segredo)).update(msg).digest();
  const o = h[h.length - 1] & 15;
  const n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1000000).padStart(6, '0');
}

// aceita o código de agora e o de 30 s antes ou depois (relógio do celular um pouco fora)
export function confere(segredo, digitado, agora = Date.now()) {
  const d = String(digitado || '').replace(/\D/g, '');
  if (!segredo || d.length !== 6) return false;
  const passo = Math.floor(agora / 30000);
  return [-1, 0, 1].some((k) => {
    const c = Buffer.from(codigo(segredo, passo + k));
    return timingSafeEqual(c, Buffer.from(d));
  });
}

export const uriTotp = (segredo, email, emissor = 'LigorioTec OS') =>
  `otpauth://totp/${encodeURIComponent(`${emissor}:${email}`)}?secret=${segredo}&issuer=${encodeURIComponent(emissor)}&digits=6&period=30`;
