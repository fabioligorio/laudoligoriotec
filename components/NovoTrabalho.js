'use client';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

// Um lugar só para começar qualquer trabalho. Abre de qualquer tela:
//   window.dispatchEvent(new Event('novo-trabalho'))
export const abrirNovo = () => window.dispatchEvent(new Event('novo-trabalho'));

const OPCOES = [
  { k: 'servico', tit: 'Serviço ou instalação', txt: 'Ordem de serviço com orçamento: instalar, montar, fazer manutenção.', corpo: { tipo: 'laudo', categoria: 'servico' } },
  { k: 'conserto', tit: 'Conserto de equipamento', txt: 'Laudo técnico com orçamento: diagnosticar e consertar um aparelho.', corpo: { tipo: 'laudo', categoria: 'equipamento' } },
  { k: 'orcamento', tit: 'Só orçamento', txt: 'Uma página com os valores, para o cliente aprovar rápido. Sem laudo.', corpo: { tipo: 'orcamento', categoria: 'servico' } },
  { k: 'venda', tit: 'Venda de balcão', txt: 'Vender uma peça ou produto sem ordem de serviço. Sai com recibo e PIX.', corpo: { venda: true } },
  { k: 'proposta', tit: 'Proposta comercial', txt: 'Para projetos maiores, com apresentação, escopo e contrato. Aceita, vira ordem de serviço.' },
];

export default function NovoTrabalho() {
  const router = useRouter();
  const caminho = usePathname() || '/';
  const [aberto, setAberto] = useState(false);
  const [ocupado, setOcupado] = useState('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    const abrir = () => { setErro(''); setAberto(true); };
    // Alt+N em qualquer tela
    const tecla = (e) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyN') { e.preventDefault(); abrir(); }
    };
    window.addEventListener('novo-trabalho', abrir);
    window.addEventListener('keydown', tecla);
    return () => { window.removeEventListener('novo-trabalho', abrir); window.removeEventListener('keydown', tecla); };
  }, []);
  useEffect(() => {
    if (!aberto) return;
    const esc = (e) => e.key === 'Escape' && setAberto(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [aberto]);

  async function escolher(op) {
    if (op.k === 'proposta') {
      setAberto(false);
      // na própria lista de propostas, só abre a escolha do modelo
      if (caminho === '/propostas') window.dispatchEvent(new Event('nova-proposta'));
      else router.push('/propostas?nova=1');
      return;
    }
    setOcupado(op.k);
    setErro('');
    try {
      const res = await fetch('/api/relatorios', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(op.corpo) });
      if (res.status === 401) { window.location.href = '/login'; return; }
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.erro || 'Não foi possível criar.');
      router.push(`/r/${j.id}`);
    } catch (e) {
      setErro(e.message);
      setOcupado('');
    }
  }

  if (!aberto) return null;
  return (
    <div className="modal-fundo" onClick={() => setAberto(false)}>
      <div className="modal novo-modal" role="dialog" aria-modal="true" aria-labelledby="titulo-novo" onClick={(e) => e.stopPropagation()}>
        <div className="modal-topo">
          <h3 id="titulo-novo">O que você vai fazer?</h3>
          <button type="button" className="icon-btn" aria-label="Fechar" onClick={() => setAberto(false)}>×</button>
        </div>
        <div className="tipo-opcoes novo-opcoes">
          {OPCOES.map((op, i) => (
            <button key={op.k} type="button" className={'tipo-op novo-op ' + op.k} onClick={() => escolher(op)} disabled={!!ocupado} autoFocus={i === 0}>
              <b>{ocupado === op.k ? 'Abrindo…' : op.tit}</b>
              <small>{op.txt}</small>
            </button>
          ))}
        </div>
        {erro && <p className="estado erro" role="alert">{erro}</p>}
        <p className="hint">Mudou de ideia depois? Dá para trocar entre serviço, conserto e só orçamento na primeira aba da ordem.</p>
      </div>
    </div>
  );
}
