'use client';
import { useEffect, useState } from 'react';
import { brl, numero, nomeParaSaudar, totalOriginal, totalDoOrcamento } from '@/lib/format';
import { subtotalAditivo, motivoSemAditivo } from '@/lib/aditivos';

const ROTULO = { pendente: 'Esperando o cliente', aceito: 'Confirmado pelo cliente', recusado: 'Recusado pelo cliente', cancelado: 'Cancelado' };
const quando = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '');

// Aditivo: valor a mais depois que o cliente aprovou (e antes do pagamento).
// O cliente vê no link, com o motivo, e confirma.
export default function PainelAditivo({ r, setR }) {
  const [linhas, setLinhas] = useState([['', '']]);
  const [motivo, setMotivo] = useState('');
  const [aberto, setAberto] = useState(false);
  const [ocupado, setOcupado] = useState('');
  const [erro, setErro] = useState('');
  const [origem, setOrigem] = useState('');
  useEffect(() => setOrigem(window.location.origin), []);

  if (r.status !== 'aprovado' && r.status !== 'concluido') return null;
  const lista = r.aditivos || [];
  const bloqueio = motivoSemAditivo(r);
  const pend = lista.find((a) => a.status === 'pendente');
  const url = r.compartilhar?.token && origem ? `${origem}/c/${r.compartilhar.token}#aditivo` : '';
  const soma = linhas.reduce((s, [, v]) => s + (Number(String(v).replace(',', '.')) || 0), 0);

  function zap(a) {
    const t = `Olá${r.cliente ? ', ' + nomeParaSaudar(r.cliente) : ''}! Na ordem nº ${numero(r)} surgiu um valor a mais de R$ ${brl(subtotalAditivo(a))}, além do orçamento aprovado.` +
      `${a.motivo ? `\nMotivo: ${a.motivo}` : ''}\n\nO aditivo só entra na conta com a sua confirmação. Veja os detalhes e confirme aqui:\n${url}`;
    return `https://wa.me/?text=${encodeURIComponent(t)}`;
  }

  async function chamar(corpo, chave) {
    setErro('');
    setOcupado(chave);
    try {
      const res = await fetch(`/api/relatorios/${r.id}/aditivo`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.erro || 'Não foi possível salvar o aditivo.');
      setR((p) => ({ ...p, aditivos: j.aditivos, atualizadoEm: j.atualizadoEm }));
      return true;
    } catch (e) {
      setErro(e.message);
      return false;
    } finally {
      setOcupado('');
    }
  }

  async function criar() {
    const ok = await chamar({ acao: 'criar', itens: linhas, motivo }, 'criar');
    if (ok) { setLinhas([['', '']]); setMotivo(''); setAberto(false); }
  }

  const mudar = (i, k, v) => setLinhas((ls) => ls.map((l, j) => (j === i ? (k === 0 ? [v, l[1]] : [l[0], v]) : l)));

  return (
    <div className="ed-adit no-print">
      <h4>Aditivo ao orçamento</h4>
      <p className="hint">
        Orçamento aprovado: R$ {brl(totalOriginal(r))}
        {totalDoOrcamento(r) !== totalOriginal(r) && <> · com aditivos confirmados: <b>R$ {brl(totalDoOrcamento(r))}</b></>}.
        {' '}Os valores aprovados ficam travados; para cobrar a mais, lance um aditivo. O cliente vê no link e só entra na conta quando ele confirmar.
      </p>

      {lista.slice().reverse().map((a) => (
        <div key={a.id} className={'ed-adit-item ' + a.status}>
          <div><span className="st">{ROTULO[a.status]}</span> · R$ {brl(subtotalAditivo(a))} · lançado em {quando(a.criadoEm)}</div>
          {a.itens.map(([d, v], i) => <div key={i}>• {d}: R$ {brl(v)}</div>)}
          {a.motivo && <div className="hint">Motivo: {a.motivo}</div>}
          {a.resposta && <div className="hint">{a.status === 'aceito' ? 'Confirmado' : 'Respondido'} por {a.resposta.nome} em {quando(a.resposta.em)}{a.resposta.obs ? ` · "${a.resposta.obs}"` : ''}</div>}
          {a.status === 'pendente' && (
            <div className="ed-adit-bts">
              {url ? <a className="btn primary" href={zap(a)} target="_blank" rel="noopener">Avisar o cliente no WhatsApp</a>
                : <span className="hint">Gere o link do cliente na aba Cliente para ele poder confirmar.</span>}
              <button type="button" className="btn ghost" disabled={!!ocupado} onClick={() => chamar({ acao: 'cancelar', id: a.id }, 'cancelar')}>
                {ocupado === 'cancelar' ? 'Cancelando…' : 'Cancelar aditivo'}
              </button>
            </div>
          )}
        </div>
      ))}

      {bloqueio && !pend && <p className="hint">{bloqueio}</p>}
      {!bloqueio && !aberto && (
        <button type="button" className="add" onClick={() => setAberto(true)}>+ Lançar aditivo (valor a mais)</button>
      )}
      {!bloqueio && aberto && (
        <>
          {linhas.map((l, i) => (
            <div className="ed-adit-lin" key={i}>
              <input aria-label={`Descrição do item ${i + 1}`} placeholder="Descrição do serviço ou material" value={l[0]} maxLength={300} onChange={(e) => mudar(i, 0, e.target.value)} />
              <input aria-label={`Valor do item ${i + 1}`} placeholder="Valor" inputMode="decimal" value={l[1]} onChange={(e) => mudar(i, 1, e.target.value)} />
              <button type="button" className="icon-btn" aria-label={`Remover item ${i + 1}`} disabled={linhas.length === 1} onClick={() => setLinhas((ls) => ls.filter((_, j) => j !== i))}>×</button>
            </div>
          ))}
          <button type="button" className="add" onClick={() => setLinhas((ls) => [...ls, ['', '']])}>+ Outro item</button>
          <label>Observações: por que este adicional <small>(opcional, o cliente vê)</small>
            <textarea rows={3} maxLength={1500} value={motivo} onChange={(e) => setMotivo(e.target.value)}
              placeholder="Ex.: ao abrir a parede, a tubulação de água quente estava danificada e precisou ser trocada." />
          </label>
          <p className="hint">Aditivo: <b>R$ {brl(soma)}</b> · novo total se o cliente confirmar: <b>R$ {brl(totalDoOrcamento(r) + soma)}</b></p>
          <div className="ed-adit-bts">
            <button type="button" className="btn primary" disabled={!!ocupado} onClick={criar}>{ocupado === 'criar' ? 'Salvando…' : 'Lançar aditivo'}</button>
            <button type="button" className="btn ghost" onClick={() => { setAberto(false); setErro(''); }}>Cancelar</button>
          </div>
        </>
      )}
      {erro && <p className="estado erro" role="alert">{erro}</p>}
    </div>
  );
}
