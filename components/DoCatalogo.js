'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { normal } from '@/lib/catalogo';
import { brl } from '@/lib/format';

// Botão "+ Do catálogo": abre uma busca nos serviços (ou peças) cadastrados e adiciona o escolhido ao orçamento
export default function DoCatalogo({ tipo, itens, dono, onEscolher, id }) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState('');
  const [ultimo, setUltimo] = useState('');
  const caixa = useRef(null);
  const campo = useRef(null);

  const doTipo = useMemo(() => (itens || []).filter((x) => x.tipo === tipo), [itens, tipo]);
  const achados = useMemo(() => {
    const q = normal(busca);
    return (q ? doTipo.filter((x) => normal(x.nome).includes(q)) : doTipo).slice(0, 30);
  }, [doTipo, busca]);

  // fecha ao clicar fora ou com Esc
  useEffect(() => {
    if (!aberto) return;
    const fora = (e) => { if (caixa.current && !caixa.current.contains(e.target)) setAberto(false); };
    const esc = (e) => { if (e.key === 'Escape') setAberto(false); };
    document.addEventListener('pointerdown', fora);
    document.addEventListener('keydown', esc);
    setTimeout(() => campo.current?.focus(), 20);
    return () => { document.removeEventListener('pointerdown', fora); document.removeEventListener('keydown', esc); };
  }, [aberto]);

  function escolher(x) {
    onEscolher(x);
    setUltimo(x.nome);
    setTimeout(() => setUltimo(''), 2500);
  }

  const nomeTipo = tipo === 'peca' ? 'peça ou produto' : 'serviço';
  return (
    <div className="docat" ref={caixa}>
      <button type="button" className="add docat-abrir" aria-expanded={aberto} aria-controls={`${id}-lista`} onClick={() => { setAberto(!aberto); setBusca(''); }}>
        + Do catálogo
      </button>
      {aberto && (
        <div className="docat-pop" id={`${id}-lista`}>
          {doTipo.length === 0 ? (
            <p className="hint">
              Nenhum {nomeTipo} no catálogo ainda.{' '}
              {dono ? <a href="/catalogo">Cadastre seus preços no Catálogo</a> : 'Peça ao dono da conta para cadastrar no Catálogo.'}
            </p>
          ) : (
            <>
              <input ref={campo} autoFocus type="search" className="docat-busca" placeholder={`Buscar ${nomeTipo}`} aria-label={`Buscar ${nomeTipo} no catálogo`} value={busca} onChange={(e) => setBusca(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && achados[0]) { e.preventDefault(); escolher(achados[0]); } }} />
              {achados.length === 0 ? (
                <p className="hint">Nada encontrado.</p>
              ) : (
                <ul className="docat-lista">
                  {achados.map((x) => (
                    <li key={x.id}>
                      <button type="button" onClick={() => escolher(x)}>
                        <span>{x.nome}{x.tipo === 'peca' && x.estoque !== '' && x.estoque != null && <small className={'docat-est' + (Number(x.estoque) <= (Number(x.minimo) || 0) ? ' baixo' : '')}> · {Number(x.estoque) > 0 ? `${x.estoque} em estoque` : 'sem estoque'}</small>}</span>
                        <b>{x.valor === '' ? '—' : `R$ ${brl(x.valor)}`}</b>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="docat-rodape" role="status">{ultimo ? `Adicionado: ${ultimo}` : 'Toque para adicionar. Dá para escolher vários.'}</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
