'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Menu from './Menu';
import { brl } from '@/lib/format';
import { hojeBR } from '@/lib/pagamento';
import { calcular, ultimosMeses, janela, planilhaDasOrdens } from '@/lib/relatorios';
import { dataDoConcluido } from '@/lib/periodo';

const PERIODOS = [['mes', 'Este mês'], ['passado', 'Mês passado'], ['90', 'Últimos 90 dias'], ['ano', 'Este ano'], ['tudo', 'Tudo']];
const NOME_MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

function baixar(nome, texto) {
  const url = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export default function Relatorios({ inicial, equipe = {} }) {
  const [periodo, setPeriodo] = useState('mes');
  const [hoje, setHoje] = useState('');
  const [oculto, setOculto] = useState(false);
  useEffect(() => {
    setHoje(hojeBR());
    try { setOculto(localStorage.getItem('lt_ocultar_valores') === '1'); } catch {}
  }, []);
  const d = useMemo(() => (hoje ? calcular(inicial, periodo, hoje) : null), [inicial, periodo, hoje]);
  const meses = useMemo(() => (hoje ? ultimosMeses(inicial, hoje) : []), [inicial, hoje]);
  const v = (n) => (oculto ? 'R$ ••••' : `R$ ${brl(n)}`);
  const maior = Math.max(1, ...meses.map((m) => m.total));
  const nomeTec = (id) => (id ? equipe[id] || 'Técnico removido' : 'Dono');

  function exportar() {
    const j = janela(periodo, hoje);
    const noPer = inicial.filter((r) => { const x = r.status === 'concluido' ? dataDoConcluido(r) : String(r.data || ''); return x >= j[0] && x <= j[1]; });
    baixar(`ordens-${periodo}-${hoje}.csv`, planilhaDasOrdens(noPer, equipe));
  }

  return (
    <>
      <Menu />
      <main className="lista rel" id="conteudo" tabIndex={-1}>
        <div className="lista-titulo">
          <h2>Relatórios</h2>
          <p className="hint">O resultado do seu trabalho: quanto entrou, quantos orçamentos viraram serviço e o que mais dá dinheiro. <Link href="/financeiro">Recebimentos no Financeiro</Link>.</p>
        </div>

        <div className="fin-controles">
          <div className="chips" role="group" aria-label="Período">
            {PERIODOS.map(([k, t]) => <button key={k} type="button" aria-pressed={periodo === k} onClick={() => setPeriodo(k)}>{t}</button>)}
          </div>
          <button type="button" className="btn" onClick={exportar} disabled={!hoje}>Baixar planilha (Excel)</button>
        </div>

        {!d ? <p className="hint">Calculando…</p> : (
          <>
            <section className="rel-cards" aria-label="Resumo do período">
              <div className="rel-card destaque">
                <span>Faturamento</span><b>{v(d.faturamento)}</b>
                <small>{d.concluidos} {d.concluidos === 1 ? 'serviço concluído' : 'serviços concluídos'}</small>
              </div>
              <div className="rel-card">
                <span>Ticket médio</span><b>{v(d.ticket)}</b>
                <small>por serviço concluído</small>
              </div>
              <div className="rel-card">
                <span>Orçamentos aprovados</span><b>{d.taxa == null ? '—' : `${d.taxa}%`}</b>
                <small>{d.aprovados} de {d.enviados} enviados{d.diasAprovar != null ? ` · em ${String(d.diasAprovar).replace('.', ',')} dias, em média` : ''}</small>
              </div>
              <div className="rel-card">
                <span>Recebido</span><b>{v(d.recebido)}</b>
                <small>A receber hoje: {v(d.aReceber)}</small>
              </div>
            </section>

            <section className="bloco rel-bloco" aria-labelledby="rel-meses">
              <h3 id="rel-meses" className="eq-tit">Faturamento dos últimos 6 meses</h3>
              <div className="rel-barras" role="img" aria-label={meses.map((m) => `${NOME_MES[Number(m.mes.slice(5)) - 1]}: R$ ${brl(m.total)}`).join(', ')}>
                {meses.map((m) => (
                  <div key={m.mes} className="rel-barra">
                    <span className="rel-valor">{oculto ? '••' : m.total >= 1000 ? `${brl(m.total / 1000).replace(/,00$/, '')} mil` : brl(m.total).replace(/,00$/, '')}</span>
                    <i style={{ height: `${Math.max(2, (m.total / maior) * 100)}%` }} />
                    <span className="rel-mes">{NOME_MES[Number(m.mes.slice(5)) - 1]}</span>
                  </div>
                ))}
              </div>
            </section>

            <div className="rel-duas">
              <section className="bloco rel-bloco" aria-labelledby="rel-tec">
                <h3 id="rel-tec" className="eq-tit">Por técnico</h3>
                {d.porTecnico.length === 0 ? <p className="hint">Nenhum serviço concluído no período.</p> : (
                  <table className="rel-tab">
                    <thead><tr><th>Quem atendeu</th><th>Serviços</th><th>Total</th></tr></thead>
                    <tbody>{d.porTecnico.map((t) => <tr key={t.id}><td>{nomeTec(t.id)}</td><td>{t.qtd}</td><td>{v(t.total)}</td></tr>)}</tbody>
                  </table>
                )}
              </section>
              <section className="bloco rel-bloco" aria-labelledby="rel-tipo">
                <h3 id="rel-tipo" className="eq-tit">O que mais fatura</h3>
                {d.porTipo.length === 0 ? <p className="hint">Nenhum serviço concluído no período.</p> : (
                  <table className="rel-tab">
                    <thead><tr><th>Equipamento ou serviço</th><th>Qtd.</th><th>Total</th></tr></thead>
                    <tbody>{d.porTipo.map((t) => <tr key={t.nome}><td>{t.nome}</td><td>{t.qtd}</td><td>{v(t.total)}</td></tr>)}</tbody>
                  </table>
                )}
              </section>
            </div>
            {d.opcionais > 0 && <p className="hint">Os clientes escolheram {d.opcionais} {d.opcionais === 1 ? 'opcional' : 'opcionais'} nos serviços concluídos do período.</p>}
          </>
        )}
      </main>
    </>
  );
}
