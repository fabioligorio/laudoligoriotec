'use client';
import { useEffect, useMemo, useState } from 'react';
import { TIPOS_CATALOGO, MAX_CATALOGO, normal } from '@/lib/catalogo';
import { brl } from '@/lib/format';

const idTemp = () => 'n' + Math.random().toString(36).slice(2, 10);

async function chamar(url, metodo = 'GET', corpo) {
  const res = await fetch(url, {
    method: metodo, headers: { 'content-type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.erro || 'Não foi possível salvar.');
  return j;
}

// Catálogo: os serviços e as peças que a empresa cobra, com preço. Só o dono vê esta tela.
export default function Catalogo({ inicial }) {
  const [itens, setItens] = useState(inicial);
  const [tipo, setTipo] = useState('servico');
  const [busca, setBusca] = useState('');
  const [sujo, setSujo] = useState(false);
  const [aviso, setAviso] = useState({ tipo: '', msg: '' });
  const [salvando, setSalvando] = useState(false);
  const [sug, setSug] = useState(null); // sugestões tiradas das ordens: null = não buscou
  const [marcadas, setMarcadas] = useState(new Set());

  // avisa antes de sair com alteração não salva
  useEffect(() => {
    const f = (e) => { if (sujo) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', f);
    return () => window.removeEventListener('beforeunload', f);
  }, [sujo]);

  const doTipo = itens.filter((x) => x.tipo === tipo);
  const visiveis = useMemo(() => {
    const q = normal(busca);
    return q ? doTipo.filter((x) => normal(x.nome).includes(q)) : doTipo;
  }, [doTipo, busca]);
  const conta = (t) => itens.filter((x) => x.tipo === t).length;

  function mudar(id, campo, v) {
    setItens((l) => l.map((x) => (x.id === id ? { ...x, [campo]: v } : x)));
    setSujo(true);
    setAviso({ tipo: '', msg: '' });
  }
  function adicionar() {
    if (itens.length >= MAX_CATALOGO) { setAviso({ tipo: 'erro', msg: `O catálogo aceita até ${MAX_CATALOGO} itens.` }); return; }
    const novo = { id: idTemp(), tipo, nome: '', valor: '' };
    setItens((l) => [novo, ...l]);
    setBusca('');
    setSujo(true);
    setTimeout(() => document.getElementById(`cat-nome-${novo.id}`)?.focus(), 30);
  }
  function remover(id) {
    setItens((l) => l.filter((x) => x.id !== id));
    setSujo(true);
  }

  async function salvar() {
    setSalvando(true);
    try {
      const j = await chamar('/api/catalogo', 'PUT', { itens });
      setItens(j.itens);
      setSujo(false);
      setAviso({ tipo: 'ok', msg: 'Catálogo salvo. Os preços já aparecem ao montar orçamentos.' });
    } catch (e) {
      setAviso({ tipo: 'erro', msg: e.message });
    } finally {
      setSalvando(false);
    }
  }

  async function buscarSugestoes() {
    setAviso({ tipo: '', msg: '' });
    try {
      const j = await chamar('/api/catalogo?sugestoes=1');
      setSug(j.sugestoes);
      setMarcadas(new Set(j.sugestoes.map((_, i) => i)));
    } catch (e) {
      setAviso({ tipo: 'erro', msg: e.message });
    }
  }
  function trazer() {
    const novos = sug.filter((_, i) => marcadas.has(i)).map((s) => ({ id: idTemp(), tipo: s.tipo, nome: s.nome, valor: s.valor }));
    setItens((l) => [...l, ...novos].slice(0, MAX_CATALOGO));
    setSug(null);
    setSujo(true);
    setAviso({ tipo: 'ok', msg: `${novos.length} ${novos.length === 1 ? 'item trazido' : 'itens trazidos'}. Confira os preços e clique em Salvar.` });
  }

  const um = TIPOS_CATALOGO[tipo].um;

  return (
    <div className="empresa catalogo">
      <div className="emp-cab">
        <div className="lista-titulo">
          <h2>Catálogo</h2>
          <p className="hint">Os serviços e as peças que você cobra, com o preço. Ao montar um orçamento, é só escolher da lista em vez de digitar tudo de novo. O preço pode ser ajustado em cada orçamento.</p>
        </div>
        <button type="button" className="btn primary" onClick={salvar} disabled={!sujo || salvando}>
          {salvando ? 'Salvando…' : sujo ? 'Salvar' : 'Salvo'}
        </button>
      </div>

      {aviso.msg && <p className={'eq-aviso' + (aviso.tipo === 'erro' ? ' erro' : '')} role={aviso.tipo === 'erro' ? 'alert' : 'status'}>{aviso.msg}</p>}

      {sug && (
        <section className="bloco cat-sug" aria-labelledby="cat-sug-tit">
          <h3 id="cat-sug-tit" className="eq-tit">Encontrados nas suas ordens</h3>
          {sug.length === 0 ? (
            <p className="hint">Nenhum serviço ou peça novo nas ordens: tudo o que você já cobrou está no catálogo.</p>
          ) : (
            <>
              <p className="hint">Com o preço da vez mais recente. Desmarque o que não quiser trazer.</p>
              <ul className="cat-sug-lista">
                {sug.map((s, i) => (
                  <li key={i}>
                    <label>
                      <input type="checkbox" checked={marcadas.has(i)} onChange={(e) => {
                        const m = new Set(marcadas);
                        if (e.target.checked) m.add(i); else m.delete(i);
                        setMarcadas(m);
                      }} />
                      <span className="cat-sug-nome">{s.nome}</span>
                      <span className="cat-sug-tipo">{s.tipo === 'peca' ? 'Peça' : 'Serviço'}</span>
                      <span className="cat-sug-valor">{s.valor === '' ? '—' : `R$ ${brl(s.valor)}`}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="ed-assin-bts">
            {sug.length > 0 && <button type="button" className="btn primary" onClick={trazer} disabled={!marcadas.size}>Trazer {marcadas.size} para o catálogo</button>}
            <button type="button" className="btn ghost" onClick={() => setSug(null)}>Fechar</button>
          </div>
        </section>
      )}

      <section className="bloco">
        <div className="cat-barra">
          <div className="seg" role="group" aria-label="Tipo de item">
            {Object.entries(TIPOS_CATALOGO).map(([k, t]) => (
              <button key={k} type="button" aria-pressed={tipo === k} onClick={() => { setTipo(k); setBusca(''); }}>
                {t.rotulo} <span className="pc-n">{conta(k)}</span>
              </button>
            ))}
          </div>
          <input type="search" className="cat-busca" placeholder={`Buscar ${um}`} aria-label={`Buscar ${um}`} value={busca} onChange={(e) => setBusca(e.target.value)} />
          <button type="button" className="btn" onClick={adicionar}>+ Novo {um}</button>
        </div>

        {doTipo.length === 0 ? (
          <div className="cat-vazio">
            <p>Nenhum {um} cadastrado ainda.</p>
            <div className="ed-assin-bts">
              <button type="button" className="btn primary" onClick={adicionar}>+ Cadastrar o primeiro</button>
              {!sug && <button type="button" className="btn" onClick={buscarSugestoes}>Trazer das ordens que já fiz</button>}
            </div>
          </div>
        ) : visiveis.length === 0 ? (
          <p className="hint">Nada encontrado para “{busca}”.</p>
        ) : (
          <ul className="cat-lista">
            {visiveis.map((x) => (
              <li key={x.id}>
                <label className="cat-nome">
                  <span className="sr">Nome</span>
                  <input id={`cat-nome-${x.id}`} value={x.nome} maxLength={200} placeholder={tipo === 'peca' ? 'Ex.: Placa eletrônica LAC11' : 'Ex.: Mão de obra de reparo'} onChange={(e) => mudar(x.id, 'nome', e.target.value)} />
                </label>
                <label className="cat-valor">
                  <span className="sr">Preço em reais</span>
                  <span className="cat-rs" aria-hidden="true">R$</span>
                  <input type="number" inputMode="decimal" min="0" step="0.01" value={x.valor} placeholder="0,00" onChange={(e) => mudar(x.id, 'valor', e.target.value)} />
                </label>
                <button type="button" className="icon-btn" aria-label={`Remover ${x.nome || 'item'}`} onClick={() => remover(x.id)}>×</button>
              </li>
            ))}
          </ul>
        )}
        {doTipo.length > 0 && !sug && (
          <button type="button" className="btn ghost cat-trazer" onClick={buscarSugestoes}>Trazer das ordens que já fiz</button>
        )}
      </section>
    </div>
  );
}
