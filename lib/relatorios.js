// Números de resultado para o dono: quanto entra, quanto vira serviço, quem faz mais.
// Recebe os resumos das ordens (lib/format.js → resumo).
import { dataDoConcluido } from './periodo';
import { fdate } from './format';
import { rotuloStatus } from './status';

const dia = (iso) => (iso ? String(iso).slice(0, 10) : '');
const mes = (d) => String(d || '').slice(0, 7);

// janela do período: [início, fim] em AAAA-MM-DD (fim incluso)
export function janela(periodo, hoje) {
  const [y, m] = hoje.split('-').map(Number);
  const p = (n) => String(n).padStart(2, '0');
  const fimMes = (yy, mm) => `${yy}-${p(mm)}-${p(new Date(Date.UTC(yy, mm, 0)).getUTCDate())}`;
  if (periodo === 'mes') return [`${y}-${p(m)}-01`, fimMes(y, m)];
  if (periodo === 'passado') { const [yy, mm] = m === 1 ? [y - 1, 12] : [y, m - 1]; return [`${yy}-${p(mm)}-01`, fimMes(yy, mm)]; }
  if (periodo === '90') { const t = Date.parse(`${hoje}T12:00:00Z`) - 89 * 86400000; return [new Date(t).toISOString().slice(0, 10), hoje]; }
  if (periodo === 'ano') return [`${y}-01-01`, `${y}-12-31`];
  return ['0000-00-00', '9999-12-31'];
}
const dentro = (d, [a, b]) => !!d && d >= a && d <= b;

export function calcular(lista, periodo, hoje) {
  const j = janela(periodo, hoje);
  const enviados = lista.filter((r) => dentro(dia(r.enviadoEm || (r.aprovacao?.em && r.criadoEm)), j));
  const aprovados = enviados.filter((r) => r.aprovacao || ['aprovado', 'concluido'].includes(r.status));
  const respondidos = enviados.filter((r) => r.status !== 'aguardando' || r.aprovacao);
  const diasAte = aprovados.map((r) => (Date.parse(r.aprovacao?.em || '') - Date.parse(r.enviadoEm || '')) / 86400000).filter((n) => Number.isFinite(n) && n >= 0);
  const concluidos = lista.filter((r) => r.status === 'concluido' && dentro(dataDoConcluido(r), j));
  const fat = concluidos.reduce((a, r) => a + (r.total || 0), 0);
  const recebidos = lista.filter((r) => dentro(r.pagamento?.em, j));
  const recebido = recebidos.reduce((a, r) => a + (r.total || 0), 0)
    + lista.filter((r) => !r.pagamento && dentro(r.sinalPago?.em, j)).reduce((a, r) => a + (r.sinalPago?.valor || 0), 0);

  // por técnico (quem atende a ordem; sem ninguém = o dono)
  const porTec = new Map();
  for (const r of concluidos) {
    const k = r.atendeId || '';
    const t = porTec.get(k) || { id: k, qtd: 0, total: 0 };
    t.qtd += 1; t.total += r.total || 0;
    porTec.set(k, t);
  }
  // o que mais se faz (equipamento ou serviço)
  const porTipo = new Map();
  for (const r of concluidos) {
    const k = String(r.equip || 'Sem título').trim().split(/\s+/).slice(0, 3).join(' ');
    const t = porTipo.get(k) || { nome: k, qtd: 0, total: 0 };
    t.qtd += 1; t.total += r.total || 0;
    porTipo.set(k, t);
  }
  return {
    enviados: enviados.length,
    aprovados: aprovados.length,
    taxa: respondidos.length ? Math.round((aprovados.length / enviados.length) * 100) : null,
    diasAprovar: diasAte.length ? Math.round((diasAte.reduce((a, b) => a + b, 0) / diasAte.length) * 10) / 10 : null,
    concluidos: concluidos.length,
    faturamento: fat,
    ticket: concluidos.length ? fat / concluidos.length : 0,
    recebido,
    aReceber: lista.filter((r) => ['aprovado', 'concluido'].includes(r.status) && !r.pagamento).reduce((a, r) => a + Math.max(0, (r.total || 0) - (r.sinalPago?.valor || 0)), 0),
    opcionais: concluidos.reduce((a, r) => a + (r.opcEscolhidos || 0), 0),
    porTecnico: [...porTec.values()].sort((a, b) => b.total - a.total),
    porTipo: [...porTipo.values()].sort((a, b) => b.total - a.total).slice(0, 8),
  };
}

// faturamento dos últimos 6 meses (concluídos), do mais antigo ao atual
export function ultimosMeses(lista, hoje, n = 6) {
  const [y, m] = hoje.split('-').map(Number);
  const meses = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    meses.push(d.toISOString().slice(0, 7));
  }
  return meses.map((k) => {
    const doMes = lista.filter((r) => r.status === 'concluido' && mes(dataDoConcluido(r)) === k);
    return { mes: k, total: doMes.reduce((a, r) => a + (r.total || 0), 0), qtd: doMes.length };
  });
}

// Planilha (CSV) que abre no Excel em português: separador ";" e vírgula nos centavos
export function csv(linhas) {
  const cel = (v) => {
    const s = typeof v === 'number' ? v.toFixed(2).replace('.', ',') : String(v ?? '');
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '\uFEFF' + linhas.map((l) => l.map(cel).join(';')).join('\r\n');
}

// Planilha das ordens (abre no Excel): uma linha por ordem
export function planilhaDasOrdens(lista, equipe = {}) {
  return csv([
    ['Nº', 'Data', 'Cliente', 'Equipamento ou serviço', 'Situação', 'Total (R$)', 'Serviços (R$)', 'Peças (R$)', 'Concluída em', 'Recebido em', 'Forma', 'Técnico'],
    ...lista.map((r) => [
      r.num, fdate(r.data), r.cliente, r.equip, rotuloStatus(r.status), r.total || 0, r.servicos || 0, r.produtos || 0,
      r.status === 'concluido' ? fdate(dataDoConcluido(r)) : '', r.pagamento?.em ? fdate(r.pagamento.em) : '', r.pagamento?.forma || '',
      equipe[r.atendeId] || r.tecnico || '',
    ]),
  ]);
}

