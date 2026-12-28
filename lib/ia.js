// IA que organiza o relato do técnico (falado ou digitado) nos campos do laudo / ordem de serviço.
// Usa a API da Anthropic (Claude). Só funciona com a variável ANTHROPIC_API_KEY configurada na Vercel.

export const iaAtiva = () => !!process.env.ANTHROPIC_API_KEY;
const MODELO = process.env.IA_MODELO || 'claude-haiku-5-5';

const FERRAMENTA = {
  name: 'preencher_laudo',
  description: 'Preenche os campos do laudo técnico ou da ordem de serviço a partir do relato do técnico.',
  input_schema: {
    type: 'object',
    properties: {
      recl: { type: 'string', description: 'Reclamação do cliente / serviço solicitado, em 1 a 3 frases.' },
      proc: { type: 'array', items: { type: 'string' }, description: 'Procedimentos ou atividades executadas, uma frase curta por item, terminando com ponto.' },
      res: {
        type: 'array',
        description: 'Ensaios / verificações e o resultado de cada um, só os que o técnico citou.',
        items: { type: 'object', properties: { ensaio: { type: 'string' }, resultado: { type: 'string' } }, required: ['ensaio', 'resultado'] },
      },
      diag: { type: 'string', description: 'Diagnóstico técnico (ou observações técnicas, no serviço), em linguagem técnica clara.' },
      concl: { type: 'string', description: 'Conclusão em 1 a 2 frases, com a recomendação.' },
      resultado: { type: 'string', enum: ['APROVADO', 'REPROVADO', ''], description: 'Equipamento/peça aprovado ou reprovado nos testes (no serviço: APROVADO = executado). Vazio se não dá para saber.' },
    },
    required: ['recl', 'proc', 'res', 'diag', 'concl', 'resultado'],
  },
};

function instrucoes(categoria, equip) {
  const serv = categoria === 'servico';
  return [
    'Você é o assistente de um técnico de assistência técnica no Brasil. Ele vai te passar um relato falado ou escrito, informal, de um atendimento.',
    `Organize o relato nos campos de ${serv ? 'uma ordem de serviço (instalação, manutenção ou serviço no local)' : 'um laudo técnico de equipamento'}${equip ? ` (${equip})` : ''}, em português do Brasil, com linguagem técnica, clara e profissional, que o cliente entenda.`,
    'Regras: use só o que está no relato. Não invente medições, valores, marcas, códigos, peças ou testes que o técnico não disse. Se um campo não tiver informação, deixe vazio (texto vazio ou lista vazia).',
    'Corrija erros de fala e de digitação, tire gírias e repetições, e escreva frases completas. Não inclua preços nem dados pessoais do cliente.',
  ].join('\n');
}

export async function organizarRelato({ relato, categoria, equip }) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: MODELO,
      max_tokens: 1500,
      system: instrucoes(categoria, equip),
      tools: [FERRAMENTA],
      tool_choice: { type: 'tool', name: FERRAMENTA.name },
      messages: [{ role: 'user', content: `Relato do técnico:\n"""\n${relato}\n"""` }],
    }),
    signal: AbortSignal.timeout(45000),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    const e = new Error(res.status === 429 || res.status === 529 ? 'A IA está ocupada agora. Tente de novo em um minuto.' : 'A IA não respondeu. Tente de novo.');
    e.detalhe = `${res.status} ${t.slice(0, 300)}`;
    throw e;
  }
  const j = await res.json();
  const uso = (j.content || []).find((c) => c.type === 'tool_use');
  if (!uso?.input) throw new Error('A IA não conseguiu organizar este relato. Tente descrever com mais detalhes.');
  return limpar(uso.input);
}

const txt = (v, max = 3000) => String(v ?? '').replace(/\s+\n/g, '\n').trim().slice(0, max);
function limpar(x) {
  const proc = (Array.isArray(x.proc) ? x.proc : []).map((s) => txt(s, 300)).filter(Boolean).slice(0, 20);
  const res = (Array.isArray(x.res) ? x.res : []).map((p) => [txt(p?.ensaio, 200), txt(p?.resultado, 200)]).filter((p) => p[0] || p[1]).slice(0, 20);
  return {
    recl: txt(x.recl),
    proc: proc.map((s) => (/[.!?]$/.test(s) ? s : `${s}.`)).join('\n'),
    res,
    diag: txt(x.diag),
    concl: txt(x.concl),
    resultado: x.resultado === 'APROVADO' || x.resultado === 'REPROVADO' ? x.resultado : '',
  };
}
