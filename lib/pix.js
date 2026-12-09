// PIX "copia e cola" (BR Code estático do Banco Central) com o valor já preenchido.
// O cliente lê o QR Code ou cola o código no app do banco: a chave, o favorecido e o valor já vêm prontos.

// campo no formato EMV: id (2 dígitos) + tamanho (2 dígitos) + valor
const campo = (id, valor) => `${id}${String(valor.length).padStart(2, '0')}${valor}`;

// sem acento e só os caracteres que todo banco aceita no nome e na cidade
const limpo = (s, max) =>
  String(s || '')
    .normalize('NFD').replace(/\p{M}/gu, '')
    .replace(/[^A-Za-z0-9 .\-]/g, ' ')
    .replace(/\s+/g, ' ').trim()
    .toUpperCase()
    .slice(0, max)
    .trim();

// CRC16-CCITT (polinômio 0x1021, início 0xFFFF), exigido no fim do código
export function crc16(texto) {
  let crc = 0xffff;
  const bytes = new TextEncoder().encode(texto);
  for (const b of bytes) {
    crc ^= b << 8;
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

// chave: já sem máscara (CPF/CNPJ só números, celular +55…, e-mail, chave aleatória)
// valor: em reais; 0 ou vazio = o cliente digita o valor no banco
// txid: identificador do pagamento (até 25 letras e números), aparece no extrato
export function codigoPix({ chave, nome, cidade, valor, txid, mensagem }) {
  const k = String(chave || '').trim();
  if (!k) return '';
  const conta = campo('00', 'br.gov.bcb.pix') + campo('01', k) + (mensagem ? campo('02', limpo(mensagem, 40)) : '');
  if (conta.length > 99) return ''; // a chave mais a mensagem não cabem no campo
  const v = Number(valor);
  const id = String(txid || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 25) || '***';
  let s =
    campo('00', '01') +
    campo('26', conta) +
    campo('52', '0000') +
    campo('53', '986') +
    (Number.isFinite(v) && v > 0 ? campo('54', v.toFixed(2)) : '') +
    campo('58', 'BR') +
    campo('59', limpo(nome, 25) || 'RECEBEDOR') +
    campo('60', limpo(cidade, 15) || 'BRASIL') +
    campo('62', campo('05', id)) +
    '6304';
  return s + crc16(s);
}
