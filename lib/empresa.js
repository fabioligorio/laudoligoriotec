// Dados da empresa que usa o sistema: aparecem nos documentos, nos links do cliente,
// nas mensagens de WhatsApp e no contrato. Editados na tela "Minha empresa".
// Enquanto nada for salvo, valem estes (os da LigorioTec, primeira empresa a usar o sistema).
export const EMPRESA_PADRAO = {
  nome: 'LigorioTec', // como o cliente conhece a empresa
  razao: 'LigorioTec – Assistência e Soluções em Tecnologia', // razão social (contrato e documentos)
  documento: '24.302.178/0001-55', // CNPJ ou CPF
  endereco: '',
  cidade: 'Curitiba',
  uf: 'PR',
  responsavel: 'Fábio de Ligorio', // quem assina pela empresa
  zap: '(41) 93618-6432',
  site: 'www.ligoriotec.com.br',
  slogan: 'Tecnologia que conecta.',
  atividade: 'Assistência técnica especializada',
  pixChave: '24.302.178/0001-55',
  pixTipo: 'CNPJ',
  pixNome: '', // favorecido do PIX (titular da chave); vazio = razão social ou nome da empresa
  avaliacao: '', // link para o cliente avaliar a empresa no Google (perfil da empresa no Google)
  logo: '', // endereço da imagem enviada; vazio = logo da LigorioTec (se o nome for LigorioTec) ou o nome escrito
};

export const CAMPOS_EMPRESA = Object.keys(EMPRESA_PADRAO);
export const TIPOS_PIX = ['CNPJ', 'CPF', 'Celular', 'E-mail', 'Chave aleatória'];

// Só texto, com tamanho limitado; o logo só aceita endereço https ou foto já enviada
export function limparEmpresa(body) {
  const e = {};
  if (!body || typeof body !== 'object') return e;
  for (const k of CAMPOS_EMPRESA) {
    if (!(k in body)) continue;
    const v = String(body[k] ?? '').trim();
    if (k === 'logo') {
      e.logo = /^https:\/\/[^\s"'<>]+$/i.test(v) || /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(v) ? v.slice(0, 1_500_000) : '';
    } else if (k === 'uf') {
      e.uf = v.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
    } else if (k === 'avaliacao') {
      e.avaliacao = /^https:\/\/[^\s"'<>]+$/i.test(v) ? v.slice(0, 500) : '';
    } else if (k === 'pixTipo') {
      e.pixTipo = TIPOS_PIX.includes(v) ? v : EMPRESA_PADRAO.pixTipo;
    } else {
      e[k] = v.slice(0, 300);
    }
  }
  return e;
}

// Ponto de partida de uma conta nova: tudo em branco (a pessoa preenche em Minha empresa)
export const EMPRESA_VAZIA = Object.fromEntries(CAMPOS_EMPRESA.map((k) => [k, '']));
EMPRESA_VAZIA.pixTipo = 'CNPJ';

// Completa os campos que faltam: a LigorioTec com os dados dela, as outras contas em branco
export const completa = (e, base = EMPRESA_PADRAO) => ({ ...base, ...(e || {}) });

// Usa o logo desenhado da LigorioTec quando nenhuma imagem foi enviada e a empresa é a própria LigorioTec
export const usaLogoLigorio = (e) => !e?.logo && /^ligorio\s*tec$/i.test(String(e?.nome || '').trim());

const digitos = (s) => String(s || '').replace(/\D/g, '');

// Número para o wa.me: com o 55 do Brasil na frente
export function zapInternacional(e) {
  const d = digitos(e?.zap);
  if (!d) return '';
  return d.startsWith('55') && d.length >= 12 ? d : `55${d}`;
}
export const linkZap = (e, texto) => {
  const n = zapInternacional(e);
  if (!n) return '';
  return `https://wa.me/${n}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
};

// "(41) 93618-6432" a partir de qualquer forma digitada
export function zapVisivel(e) {
  let d = digitos(e?.zap);
  if (d.startsWith('55') && d.length >= 12) d = d.slice(2);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return String(e?.zap || '').trim();
}

export const primeiroNome = (s) => String(s || '').trim().split(/\s+/)[0] || '';

// Como a empresa se apresenta numa mensagem: "Aqui é o Fábio, da LigorioTec." / "Aqui é da Refrigeração Silva."
export function apresentacao(e, pessoal = false) {
  const quem = primeiroNome(e?.responsavel);
  const nome = String(e?.nome || '').trim();
  if (pessoal && quem && nome) return `Aqui é ${quem}, da ${nome}.`;
  return nome ? `Aqui é da ${nome}.` : '';
}

// "Curitiba/PR"
export const cidadeUF = (e) => [String(e?.cidade || '').trim(), String(e?.uf || '').trim()].filter(Boolean).join('/');

// Linha de identificação para o documento: "LigorioTec – Assistência… · CNPJ 24.302.178/0001-55 · Curitiba/PR"
export function identificacao(e) {
  const doc = String(e?.documento || '').trim();
  const tipoDoc = digitos(doc).length === 11 ? 'CPF' : 'CNPJ';
  return [
    String(e?.razao || e?.nome || '').trim(),
    doc && `${tipoDoc} ${doc}`,
    [String(e?.endereco || '').trim(), cidadeUF(e)].filter(Boolean).join(', '),
  ].filter(Boolean).join(' · ');
}

// Chave PIX sem máscara, do jeito que o app do banco aceita colar
export function pixParaCopiar(e) {
  const k = String(e?.pixChave || '').trim();
  if (['CNPJ', 'CPF', 'Celular'].includes(e?.pixTipo)) {
    const d = digitos(k);
    return e.pixTipo === 'Celular' ? (d.startsWith('55') ? `+${d}` : `+55${d}`) : d;
  }
  return k;
}

// Nome do favorecido do PIX: o titular da chave, que pode ser a pessoa (CPF) e não a empresa
export const favorecidoPix = (e) => String(e?.pixNome || '').trim() || e?.razao || e?.nome || '';
