'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Menu from './Menu';
import { hojeBR } from '@/lib/pagamento';

const SEMANA = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const iso = (d) => d.toISOString().slice(0, 10);
const dataDe = (s) => new Date(`${s}T12:00:00Z`);
const somaDias = (s, n) => iso(new Date(dataDe(s).getTime() + n * 86400000));
const ROTULO = { visita: 'Visita', feita: 'Visita feita', manutencao: 'Manutenção' };

export default function Agenda({ eventos }) {
  const [hoje, setHoje] = useState('');
  const [modo, setModo] = useState('semana');
  const [base, setBase] = useState('');
  useEffect(() => { const h = hojeBR(); setHoje(h); setBase(h); }, []);

  const porDia = useMemo(() => {
    const m = new Map();
    for (const e of eventos) { const l = m.get(e.dia) || []; l.push(e); m.set(e.dia, l); }
    for (const l of m.values()) l.sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99'));
    return m;
  }, [eventos]);

  if (!base) return <><Menu /><main className="lista" id="conteudo"><h2>Agenda</h2></main></>;

  // dias mostrados: a semana (domingo a sábado) ou o mês inteiro em semanas
  const b = dataDe(base);
  let dias;
  let titulo;
  if (modo === 'semana') {
    const ini = somaDias(base, -b.getUTCDay());
    dias = Array.from({ length: 7 }, (_, i) => somaDias(ini, i));
    titulo = `${Number(dias[0].slice(8))} a ${Number(dias[6].slice(8))} de ${MESES[Number(dias[6].slice(5, 7)) - 1]}`;
  } else {
    const prim = `${base.slice(0, 7)}-01`;
    const ini = somaDias(prim, -dataDe(prim).getUTCDay());
    dias = Array.from({ length: 42 }, (_, i) => somaDias(ini, i));
    if (dias[35].slice(0, 7) !== base.slice(0, 7)) dias = dias.slice(0, 35);
    titulo = `${MESES[Number(base.slice(5, 7)) - 1]} de ${base.slice(0, 4)}`;
  }
  const andar = (n) => {
    if (modo === 'semana') setBase(somaDias(base, 7 * n));
    else { const d = dataDe(`${base.slice(0, 7)}-15`); d.setUTCMonth(d.getUTCMonth() + n); setBase(iso(d)); }
  };
  const doMes = (d) => d.slice(0, 7) === base.slice(0, 7);
  const total = dias.reduce((a, d) => a + (porDia.get(d)?.length || 0), 0);

  return (
    <>
      <Menu />
      <main className="lista agenda" id="conteudo" tabIndex={-1}>
        <div className="lista-cab">
          <div className="lista-titulo">
            <h2>Agenda</h2>
            <p className="hint">Visitas marcadas e manutenções previstas. <Link href="/solicitacoes">Ver as solicitações de visita</Link>.</p>
          </div>
        </div>
        <div className="ag-barra">
          <div className="seg" role="group" aria-label="Ver por">
            <button type="button" aria-pressed={modo === 'semana'} onClick={() => setModo('semana')}>Semana</button>
            <button type="button" aria-pressed={modo === 'mes'} onClick={() => setModo('mes')}>Mês</button>
          </div>
          <div className="ag-nav">
            <button type="button" className="btn ghost" onClick={() => andar(-1)} aria-label="Anterior">‹</button>
            <b className="ag-tit">{titulo}</b>
            <button type="button" className="btn ghost" onClick={() => andar(1)} aria-label="Próximo">›</button>
            {base !== hoje && <button type="button" className="btn ghost" onClick={() => setBase(hoje)}>Hoje</button>}
          </div>
        </div>
        {total === 0 && <p className="hint">Nada marcado {modo === 'semana' ? 'nesta semana' : 'neste mês'}.</p>}
        <div className={`ag-grade ${modo}`}>
          {SEMANA.map((s) => <div key={s} className="ag-cab" aria-hidden="true">{s}</div>)}
          {dias.map((d) => {
            const ev = porDia.get(d) || [];
            return (
              <div key={d} className={'ag-dia' + (d === hoje ? ' hoje' : '') + (modo === 'mes' && !doMes(d) ? ' fora' : '') + (ev.length ? '' : ' vazio')}>
                <span className="ag-num">{SEMANA[dataDe(d).getUTCDay()]} {Number(d.slice(8))}</span>
                {ev.map((e) => (
                  <Link key={e.id} href={e.href} className={`ag-ev ${e.tipo}`} title={`${ROTULO[e.tipo]}: ${e.titulo}`}>
                    {e.hora && <b>{e.hora}</b>}
                    <span>{e.titulo}</span>
                    {modo === 'semana' && e.det && <small>{e.det}</small>}
                    {modo === 'semana' && e.tipo === 'visita' && <small>{e.confirmada ? 'Confirmada' : 'A confirmar'}</small>}
                  </Link>
                ))}
              </div>
            );
          })}
        </div>
        <p className="ag-leg"><i className="visita" /> Visita <i className="manutencao" /> Manutenção prevista <i className="feita" /> Visita feita</p>
      </main>
    </>
  );
}
