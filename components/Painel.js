'use client';
import { useMemo, useState } from 'react';
import { NOMES_SITUACAO } from '@/lib/plano';

const data = (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR') : '—');
const FILTROS = [['todas', 'Todas'], ['teste', 'Em teste'], ['ativa', 'Ativas'], ['vencida', 'Vencidas'], ['suspensa', 'Suspensas']];

function prazo(c) {
  const { situacao, dias } = c.estado;
  if (situacao === 'teste') return `teste até ${data(c.testeAte)} (${dias} ${dias === 1 ? 'dia' : 'dias'})`;
  if (situacao === 'ativa') return c.pagoAte ? `paga até ${data(c.pagoAte)} (${dias} ${dias === 1 ? 'dia' : 'dias'})` : 'liberada sem prazo';
  if (situacao === 'vencida') return `venceu em ${data(c.estado.ate)}`;
  return 'suspensa por você';
}

// Painel das contas: quem se cadastrou, em que situação está e quanto já usou
export default function Painel({ inicial }) {
  const [contas, setContas] = useState(inicial);
  const [filtro, setFiltro] = useState('todas');
  const [busca, setBusca] = useState('');
  const [aviso, setAviso] = useState({ tipo: '', msg: '' });
  const [ocupado, setOcupado] = useState('');

  const contagem = useMemo(() => {
    const n = { todas: contas.length };
    for (const c of contas) n[c.estado.situacao] = (n[c.estado.situacao] || 0) + 1;
    return n;
  }, [contas]);

  const lista = contas.filter((c) => {
    if (filtro !== 'todas' && c.estado.situacao !== filtro) return false;
    const t = busca.trim().toLowerCase();
    return !t || [c.nome, c.email, c.responsavel].some((x) => String(x || '').toLowerCase().includes(t));
  });

  async function fazer(c, corpo, ok) {
    setOcupado(c.id);
    setAviso({ tipo: '', msg: '' });
    try {
      const res = await fetch('/api/painel', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: c.id, ...corpo }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.erro || 'Não foi possível salvar.');
      setContas(j.contas);
      setAviso({ tipo: 'ok', msg: ok });
    } catch (err) {
      setAviso({ tipo: 'erro', msg: err.message });
    } finally {
      setOcupado('');
    }
  }

  return (
    <div className="empresa painel-contas">
      <div className="emp-cab">
        <div className="lista-titulo">
          <h2>Contas</h2>
          <p className="hint">Empresas que se cadastraram no sistema. Quando alguém pagar, registre aqui os dias pagos: a conta volta a funcionar na hora.</p>
        </div>
      </div>

      <div className="pc-filtros">
        <div className="seg" role="group" aria-label="Situação">
          {FILTROS.map(([k, nome]) => (
            <button key={k} type="button" aria-pressed={filtro === k} onClick={() => setFiltro(k)}>
              {nome} <span className="pc-n">{contagem[k] || 0}</span>
            </button>
          ))}
        </div>
        <input type="search" aria-label="Buscar por empresa, e-mail ou nome" placeholder="Buscar por empresa, e-mail ou nome" value={busca} onChange={(e) => setBusca(e.target.value)} />
      </div>

      {aviso.msg && <p className={'eq-aviso' + (aviso.tipo === 'erro' ? ' erro' : '')} role={aviso.tipo === 'erro' ? 'alert' : 'status'}>{aviso.msg}</p>}

      {lista.length === 0 ? (
        <section className="bloco"><p className="hint">{contas.length ? 'Nenhuma conta neste filtro.' : 'Nenhuma empresa se cadastrou ainda. O link de cadastro é a página inicial do sistema.'}</p></section>
      ) : (
        <ul className="pc-lista">
          {lista.map((c) => {
            const s = c.estado.situacao;
            const desliga = ocupado === c.id;
            return (
              <li key={c.id} className="bloco">
                <div className="pc-cab">
                  <div className="pc-quem">
                    <h3>{c.nome}</h3>
                    <span>{[c.responsavel, c.email].filter(Boolean).join(' · ')}</span>
                  </div>
                  <span className={'pc-sit ' + s}>{NOMES_SITUACAO[s]}</span>
                </div>
                <p className="pc-info">
                  <span>Cadastro em {data(c.criadoEm)}</span>
                  <span>{prazo(c)}</span>
                  <span>{c.uso.relatorios || 0} ordens · {c.uso.propostas || 0} propostas · {c.uso.clientes || 0} clientes · {c.pessoas} {c.pessoas === 1 ? 'pessoa' : 'pessoas'}</span>
                  <span>Plano {c.plano === 'equipe' ? 'Equipe' : 'Essencial'} · R$ {c.preco.toFixed(2).replace('.', ',')}/mês{c.plano === 'essencial' && c.pessoas > 1 ? ' · tem equipe: oferecer o plano Equipe' : ''}</span>
                  {(c.indicadoPor || c.indicacoes > 0) && <span>{c.indicadoPor ? `Veio por indicação (${(contas.find((x) => x.id === c.indicadoPor) || {}).nome || 'outra conta'})` : ''}{c.indicadoPor && c.indicacoes ? ' · ' : ''}{c.indicacoes ? `Indicou ${c.indicacoes} que ${c.indicacoes === 1 ? 'assinou' : 'assinaram'}` : ''}</span>}
                </p>
                <div className="pc-acoes">
                  <button type="button" className="btn primary" disabled={desliga} onClick={() => fazer(c, { acao: 'pagar', dias: 30 }, `${c.nome}: +30 dias pagos registrados.`)}>Recebi 1 mês</button>
                  <button type="button" className="btn" disabled={desliga} onClick={() => fazer(c, { acao: 'pagar', dias: 365 }, `${c.nome}: +1 ano pago registrado.`)}>Recebi 1 ano</button>
                  {s !== 'ativa' && s !== 'suspensa' && (
                    <button type="button" className="btn" disabled={desliga} onClick={() => fazer(c, { acao: 'estender', dias: 7 }, `${c.nome}: teste estendido em 7 dias.`)}>Mais 7 dias de teste</button>
                  )}
                  {s === 'suspensa' ? (
                    <button type="button" className="btn" disabled={desliga} onClick={() => fazer(c, { acao: 'reativar' }, `${c.nome} reativada.`)}>Reativar</button>
                  ) : (
                    <button type="button" className="btn warn" disabled={desliga} onClick={() => fazer(c, { acao: 'suspender' }, `${c.nome} suspensa: só consulta.`)}>Suspender</button>
                  )}
                  <button type="button" className="btn ghost" disabled={desliga} onClick={() => fazer(c, { acao: 'plano', plano: c.plano === 'equipe' ? 'essencial' : 'equipe' }, `${c.nome}: plano ${c.plano === 'equipe' ? 'Essencial' : 'Equipe'}.`)}>Mudar para {c.plano === 'equipe' ? 'Essencial' : 'Equipe'}</button>
                  {c.email && <a className="btn ghost" href={`mailto:${c.email}`}>Enviar e-mail</a>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
