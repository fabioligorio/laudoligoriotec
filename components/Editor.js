'use client';
import { useEffect, useRef, useState } from 'react';
import AssinaturaPad from './AssinaturaPad';
import DoCatalogo from './DoCatalogo';
import { usePessoa, useEmpresa } from './Empresa';
import { mensagemEtapa } from '@/lib/avisos';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Folhas } from './Documento';
import { Texto, Area, Linhas, Foto } from './Campos';
import { OPCOES_DESENHO } from './Icones';
import { numeroAuto, numero, pecasDe, totalDoOrcamento, brl, fdate, diasDoTexto } from '@/lib/format';
import { FORMAS, hojeBR } from '@/lib/pagamento';
import { OPCOES_SINAL, pctSinal, valorSinal, restante } from '@/lib/sinal';
import { STATUS, ORDEM_STATUS, rotuloStatus, CATEGORIAS, ehServico, nomesDoc } from '@/lib/status';
import { aplicarModelo, MODELO_PADRAO, checklistsDe } from '@/lib/defaults';
import { imprimir } from '@/lib/impressao';
import { Logo } from './Marca';
import AbaCliente from './AbaCliente';
import PainelAditivo from './PainelAditivo';

async function api(url, opts) {
  const res = await fetch(url, {
    ...opts,
    headers: { 'content-type': 'application/json', ...(opts?.headers || {}) },
  });
  if (res.status === 401) {
    window.location.href = '/login';
    throw new Error('Sessão expirada.');
  }
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.erro || 'Algo deu errado. Tente de novo.');
  return j;
}

const hora = (iso) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';

// equipe: só para o dono (lista de quem pode atender a ordem); o técnico não escolhe
// Rascunho guardado no próprio aparelho: se a internet cair, nada do que foi digitado se perde
const chaveRascunho = (id) => `ligoriotec:rascunho:${id}`;
function lerRascunhoLocal(id) {
  try { return JSON.parse(localStorage.getItem(chaveRascunho(id)) || 'null'); } catch { return null; }
}
function guardarRascunhoLocal(r) {
  try { localStorage.setItem(chaveRascunho(r.id), JSON.stringify({ em: Date.now(), base: r.atualizadoEm || '', r })); } catch {}
}
function apagarRascunhoLocal(id) {
  try { localStorage.removeItem(chaveRascunho(id)); } catch {}
}
const semInternet = () => typeof navigator !== 'undefined' && navigator.onLine === false;

export default function Editor({ inicial, equipe = null }) {
  const router = useRouter();
  const [r, setR] = useState(inicial);
  const [aba, setAba] = useState(inicial?.venda ? 't3' : 't1');
  // celular: mostra o formulário ou as folhas, um de cada vez
  const [vista, setVista] = useState('form');
  const [estado, setEstado] = useState({ tipo: 'salvo', msg: '' });
  const [armado, setArmado] = useState('');
  // assinatura do cliente: quadro aberto, nome e o traço
  const [assin, setAssin] = useState(null); // null = fechado; { nome, img, erro, enviando }
  // recebimento: formulário aberto { em, forma, erro, enviando }
  const [receb, setReceb] = useState(null);
  const pessoa = usePessoa();
  const empresa = useEmpresa();
  const [avisoEtapa, setAvisoEtapa] = useState(null); // depois de aprovar ou concluir: sugere avisar o cliente
  // catálogo de serviços e peças, para montar o orçamento escolhendo da lista
  const [catalogo, setCatalogo] = useState([]);
  useEffect(() => {
    fetch('/api/catalogo').then((res) => (res.ok ? res.json() : { itens: [] })).then((j) => setCatalogo(j.itens || [])).catch(() => {});
  }, []);
  // histórico do equipamento: outras ordens com o mesmo nº de série (ou o mesmo cliente e equipamento)
  const [historico, setHistorico] = useState(null);
  const chaveHist = `${String(r.serie || '').trim().toLowerCase()}|${String(r.cliente || '').trim().toLowerCase()}|${String(r.equip || '').trim().toLowerCase()}`;
  useEffect(() => {
    const [serie, cli, eq] = chaveHist.split('|');
    if (!serie && !(cli && eq)) { setHistorico(null); return; }
    const t = setTimeout(() => {
      fetch('/api/relatorios').then((res) => (res.ok ? res.json() : [])).then((lista) => {
        const n = (x) => String(x || '').trim().toLowerCase();
        setHistorico((lista || []).filter((x) => x.id !== r.id && (serie ? n(x.serie) === serie : n(x.cliente) === cli && n(x.equip) === eq))
          .sort((a, b) => String(b.data || '').localeCompare(String(a.data || ''))).slice(0, 8));
      }).catch(() => {});
    }, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chaveHist, r.id]);

  // checklists do modelo (Configurações → Textos do modelo)
  const [checklists, setChecklists] = useState([]);
  useEffect(() => {
    fetch('/api/modelo').then((res) => (res.ok ? res.json() : {})).then((m) => setChecklists(checklistsDe(m.checklists))).catch(() => {});
  }, []);

  // IA: organiza o relato (falado ou digitado) nos campos do laudo
  const [iaAtiva, setIaAtiva] = useState(false);
  const [relato, setRelato] = useState('');
  const [ia, setIa] = useState({ ocupado: false, erro: '', antes: null });
  useEffect(() => {
    fetch('/api/ia/organizar').then((res) => (res.ok ? res.json() : {})).then((j) => setIaAtiva(!!j.ativa)).catch(() => {});
  }, []);
  async function organizar() {
    setIa({ ocupado: true, erro: '', antes: null });
    try {
      const res = await fetch('/api/ia/organizar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ relato, categoria: r.categoria, equip: r.categoria === 'servico' ? r.servico : r.equip }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.erro || 'A IA não respondeu. Tente de novo.');
      const c = j.campos || {};
      const atual = rAtual.current;
      const antes = { recl: atual.recl, proc: atual.proc, res: atual.res, diag: atual.diag, concl: atual.concl, resultado: atual.resultado };
      const novo = {};
      for (const k of ['recl', 'proc', 'diag', 'concl']) if (String(c[k] || '').trim()) novo[k] = c[k];
      if (Array.isArray(c.res) && c.res.length) novo.res = c.res;
      if (c.resultado) novo.resultado = c.resultado;
      if (!Object.keys(novo).length) throw new Error('A IA não achou informação suficiente no relato. Conte um pouco mais.');
      sujo.current = true;
      setEstado({ tipo: 'pendente', msg: '' });
      setR((p) => ({ ...p, ...novo }));
      setIa({ ocupado: false, erro: '', antes });
    } catch (e) {
      setIa({ ocupado: false, erro: e.message, antes: null });
    }
  }
  function desfazerIa() {
    if (!ia.antes) return;
    sujo.current = true;
    setEstado({ tipo: 'pendente', msg: '' });
    setR((p) => ({ ...p, ...ia.antes }));
    setIa({ ocupado: false, erro: '', antes: null });
  }

  const sujo = useRef(false);
  const timer = useRef(null);
  const rAtual = useRef(r);
  rAtual.current = r;

  const travado = r.status === 'concluido';
  // aprovado pelo cliente: valores travados (valor a mais entra por aditivo)
  const valoresTravados = travado || r.status === 'aprovado';
  const soOrc = r.tipo === 'orcamento';
  const serv = ehServico(r);
  const nomes = nomesDoc(r);
  const pecas = pecasDe(r);

  function mudarPeca(i, campo, v) {
    set('pecas', pecas.map((p, k) => (k === i ? { ...p, [campo]: v } : p)));
  }

  function set(k, v) {
    sujo.current = true;
    setEstado({ tipo: 'pendente', msg: '' });
    setR((p) => ({ ...p, [k]: v }));
  }

  // Equipamento <-> serviço. Os títulos das fotos acompanham, se ainda forem os padrão.
  function mudarCategoria(cat) {
    sujo.current = true;
    setEstado({ tipo: 'pendente', msg: '' });
    setR((p) => {
      const n = { ...p, categoria: cat };
      const [de, para] = cat === 'servico' ? ['', 'Servico'] : ['Servico', ''];
      if (p.tDef === MODELO_PADRAO['tDef' + de]) n.tDef = MODELO_PADRAO['tDef' + para];
      if (p.tNew === MODELO_PADRAO['tNew' + de]) n.tNew = MODELO_PADRAO['tNew' + para];
      return n;
    });
  }

  // status: undefined = só salvar; 'rascunho' | 'aguardando' | 'concluido' = salvar e mudar a situação
  async function salvar(status, msgOk = '') {
    clearTimeout(timer.current);
    sujo.current = false;
    setEstado({ tipo: 'salvando', msg: '' });
    try {
      const j = await api(`/api/relatorios/${r.id}`, {
        method: 'PUT',
        body: JSON.stringify({ status, relatorio: rAtual.current, atendeId: typeof rAtual.current.atendeId === 'string' ? rAtual.current.atendeId : undefined }),
      });
      if (!sujo.current) apagarRascunhoLocal(r.id);
      if (!status) {
        setR((p) => ({ ...p, atualizadoEm: j.atualizadoEm }));
      } else {
        setR(j);
      }
      setEstado({ tipo: sujo.current ? 'pendente' : 'salvo', msg: msgOk });
      return true;
    } catch (e) {
      sujo.current = true;
      guardarRascunhoLocal(rAtual.current);
      const offline = semInternet() || /fetch|network|conex/i.test(e.message || '');
      setEstado({ tipo: offline ? 'offline' : 'erro', msg: offline ? 'Sem internet: guardado neste aparelho. Envio quando voltar.' : e.message });
      return false;
    }
  }

  // Sem internet ou erro no envio: tenta de novo sozinho (a cada 15 s e quando a conexão volta)
  useEffect(() => {
    if (estado.tipo !== 'erro' && estado.tipo !== 'offline') return;
    const tentar = () => { if (sujo.current && !semInternet()) salvar(); };
    const t = setInterval(tentar, 15000);
    window.addEventListener('online', tentar);
    return () => { clearInterval(t); window.removeEventListener('online', tentar); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado.tipo]);

  // Trocou de app, atendeu ligação ou bloqueou a tela: guarda e envia na hora
  useEffect(() => {
    const ver = () => {
      if (document.visibilityState === 'hidden' && sujo.current) {
        guardarRascunhoLocal(rAtual.current);
        salvar();
      }
    };
    document.addEventListener('visibilitychange', ver);
    return () => document.removeEventListener('visibilitychange', ver);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ao abrir: se há um rascunho deste aparelho que não chegou ao servidor, recupera
  useEffect(() => {
    const d = lerRascunhoLocal(inicial.id);
    if (!d?.r) return;
    if ((d.base || '') !== (inicial.atualizadoEm || '')) { apagarRascunhoLocal(inicial.id); return; } // a ordem mudou em outro lugar
    sujo.current = true;
    setR((p) => ({ ...p, ...d.r, id: p.id, status: p.status }));
    setEstado({ tipo: 'pendente', msg: 'Recuperado o que ficou sem enviar neste aparelho.' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Salva sozinho 1 segundo depois da última alteração
  useEffect(() => {
    // concluído também salva sozinho: o servidor só aceita vídeos e mensagem ao cliente
    if (!sujo.current) return;
    guardarRascunhoLocal(r);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { if (!semInternet()) salvar(); else setEstado({ tipo: 'offline', msg: 'Sem internet: guardado neste aparelho. Envio quando voltar.' }); }, 1500);
    return () => clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r]);

  // Avisa antes de fechar a página com alteração não salva
  useEffect(() => {
    const aviso = (e) => {
      if (sujo.current) { e.preventDefault(); e.returnValue = ''; }
    };
    window.addEventListener('beforeunload', aviso);
    return () => window.removeEventListener('beforeunload', aviso);
  }, []);

  // Botões que pedem um segundo clique para confirmar
  function confirmar(chave, acao) {
    if (armado !== chave) {
      setArmado(chave);
      setTimeout(() => setArmado((a) => (a === chave ? '' : a)), 4000);
      return;
    }
    setArmado('');
    acao();
  }

  const MSG = {
    rascunho: 'Salvo como rascunho.',
    aguardando: 'Salvo. Agora está com o cliente.',
    aprovado: 'Marcado como aprovado pelo cliente.',
    concluido: 'Ordem concluída.',
  };

  // Troca de situação. Concluir e reabrir pedem um segundo clique.
  function mudarSituacao(s) {
    if (s === r.status) return;
    const precisaConfirmar = s === 'concluido' || r.status === 'concluido';
    const go = async () => {
      const ok = await salvar(s, r.status === 'concluido' ? 'Ordem reaberta para edição.' : MSG[s]);
      setAvisoEtapa(ok && (s === 'aprovado' || s === 'concluido') ? (s === 'aprovado' ? 'aprovado' : 'pronto') : null);
    };
    if (precisaConfirmar) confirmar('st-' + s, go);
    else go();
  }

  function acoes(id) {
    const ocupado = estado.tipo === 'salvando';
    const urlCli = r.compartilhar?.ativo && typeof window !== 'undefined' ? `${window.location.origin}/c/${r.compartilhar.token}` : '';
    return (
      <div className="acoes-ed">
        {avisoEtapa && (
          <div className="ed-avisar" role="status">
            <span>{avisoEtapa === 'pronto' ? 'Serviço concluído.' : 'Ordem aprovada.'} Avise o cliente:</span>
            <a className="btn primary" href={`https://wa.me/?text=${encodeURIComponent(mensagemEtapa(avisoEtapa, r, empresa, urlCli))}`} target="_blank" rel="noopener" onClick={() => setAvisoEtapa(null)}>Avisar pelo WhatsApp</a>
            <button type="button" className="btn ghost" onClick={() => setAvisoEtapa(null)}>Agora não</button>
          </div>
        )}
        {r.aprovacao && (r.status === 'aprovado' || r.status === 'concluido') && (
          <p className="ed-aprov">
            <b>{r.aprovacao.pelo === 'link' ? 'Aprovado pelo cliente no link' : r.aprovacao.pelo === 'proposta' ? `Aceito na proposta ${r.aprovacao.proposta || ''}` : 'Marcado como aprovado'}</b>
            {r.aprovacao.nome ? ` por ${r.aprovacao.nome}` : ''} em {new Date(r.aprovacao.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
            {Number.isFinite(r.aprovacao.valor) ? ` · R$ ${r.aprovacao.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : ''}
          </p>
        )}
        {blocoPagamento()}
        {blocoAssinatura()}
        <div className="seg sit" role="group" aria-label="Situação da ordem">
          {ORDEM_STATUS.map((s) => (
            <button
              key={s}
              id={`${id}-st-${s}`}
              type="button"
              className={s}
              aria-pressed={r.status === s}
              disabled={ocupado}
              onClick={() => mudarSituacao(s)}
            >
              {armado === 'st-' + s
                ? (s === 'concluido' ? 'Confirmar conclusão' : 'Clique de novo para reabrir')
                : STATUS[s].rotulo}
            </button>
          ))}
        </div>
        {!travado && (
          <button id={`${id}-salvar`} className="btn primary grande" type="button" onClick={() => salvar(undefined, 'Salvo.')} disabled={ocupado}>
            {ocupado ? 'Salvando…' : 'Salvar'}
          </button>
        )}
      </div>
    );
  }
  async function gravarAssinatura(valor) {
    setAssin((a) => a && { ...a, enviando: true, erro: '' });
    try {
      const j = await api(`/api/relatorios/${r.id}`, { method: 'PUT', body: JSON.stringify({ assinatura: valor }) });
      setR((p) => ({ ...p, assinatura: j.assinatura || null, atualizadoEm: j.atualizadoEm }));
      setAssin(null);
      setEstado({ tipo: 'salvo', msg: valor ? 'Assinatura do cliente guardada.' : 'Assinatura removida.' });
    } catch (e) {
      setAssin((a) => (a ? { ...a, enviando: false, erro: e.message } : a));
      if (!valor) setEstado({ tipo: 'erro', msg: e.message });
    }
  }

  // sinal recebido: { em, forma } ou null para desfazer
  const [recSinal, setRecSinal] = useState(null);
  async function gravarSinal(valor) {
    setRecSinal((x) => x && { ...x, enviando: true, erro: '' });
    try {
      const j = await api(`/api/relatorios/${r.id}`, { method: 'PUT', body: JSON.stringify({ sinalPago: valor }) });
      setR((p) => ({ ...p, sinalPago: j.sinalPago || null, atualizadoEm: j.atualizadoEm }));
      setRecSinal(null);
      setEstado({ tipo: 'salvo', msg: valor ? 'Sinal registrado.' : 'Sinal voltou para a receber.' });
    } catch (e) {
      setRecSinal((x) => (x ? { ...x, enviando: false, erro: e.message } : x));
      if (!valor) setEstado({ tipo: 'erro', msg: e.message });
    }
  }
  function blocoSinal() {
    if (!pctSinal(r) || r.pagamento?.em || !['aguardando', 'aprovado', 'concluido'].includes(r.status)) return null;
    if (r.sinalPago?.em) {
      return (
        <div className="ed-pag pago">
          <span><b>Sinal recebido</b> em {fdate(r.sinalPago.em)} · {r.sinalPago.forma} · R$ {brl(r.sinalPago.valor)}</span>
          <button type="button" className="btn ghost" onClick={() => confirmar('sinal-desfazer', () => gravarSinal(null))}>
            {armado === 'sinal-desfazer' ? 'Clique de novo para desfazer' : 'Desfazer'}
          </button>
        </div>
      );
    }
    if (recSinal) {
      return (
        <div className="ed-pag aberto">
          <b>Registrar sinal · R$ {brl(valorSinal(r))}</b>
          <div className="ed-pag-campos">
            <label>Recebido em
              <input type="date" value={recSinal.em} max={hojeBR()} onChange={(e) => setRecSinal({ ...recSinal, em: e.target.value, erro: '' })} />
            </label>
            <label>Forma
              <select value={recSinal.forma} onChange={(e) => setRecSinal({ ...recSinal, forma: e.target.value })}>
                {FORMAS.map((f) => <option key={f}>{f}</option>)}
              </select>
            </label>
          </div>
          {recSinal.erro && <p className="estado erro" role="alert">{recSinal.erro}</p>}
          <div className="ed-assin-bts">
            <button type="button" className="btn primary" disabled={recSinal.enviando} onClick={() => gravarSinal({ em: recSinal.em, forma: recSinal.forma })}>
              {recSinal.enviando ? 'Salvando…' : 'Confirmar sinal'}
            </button>
            <button type="button" className="btn ghost" onClick={() => setRecSinal(null)}>Cancelar</button>
          </div>
        </div>
      );
    }
    return (
      <div className="ed-pag sinal">
        <span><b>Sinal a receber</b> · {pctSinal(r)}% · R$ {brl(valorSinal(r))}</span>
        <button type="button" className="btn" onClick={() => setRecSinal({ em: hojeBR(), forma: 'PIX' })}>Marcar sinal recebido</button>
      </div>
    );
  }

  async function gravarPagamento(valor) {
    setReceb((x) => x && { ...x, enviando: true, erro: '' });
    try {
      const j = await api(`/api/relatorios/${r.id}`, { method: 'PUT', body: JSON.stringify({ pagamento: valor }) });
      setR((p) => ({ ...p, pagamento: j.pagamento || null, atualizadoEm: j.atualizadoEm }));
      setReceb(null);
      setEstado({ tipo: 'salvo', msg: valor ? 'Pagamento registrado.' : 'Voltou para a receber.' });
    } catch (e) {
      setReceb((x) => (x ? { ...x, enviando: false, erro: e.message } : x));
      if (!valor) setEstado({ tipo: 'erro', msg: e.message });
    }
  }

  function blocoPagamento() {
    const sin = blocoSinal();
    if (r.status !== 'aprovado' && r.status !== 'concluido') return sin;
    const total = r.pagamento?.em ? totalDoOrcamento(r) : restante(r);
    const comSinal = (el) => (sin ? <>{sin}{el}</> : el);
    if (r.pagamento?.em) {
      return (
        <div className="ed-pag pago">
          <span><b>Recebido</b> em {fdate(r.pagamento.em)} · {r.pagamento.forma} · R$ {brl(total)}</span>
          <button type="button" className="btn ghost" onClick={() => confirmar('pag-desfazer', () => gravarPagamento(null))}>
            {armado === 'pag-desfazer' ? 'Clique de novo para desfazer' : 'Desfazer'}
          </button>
        </div>
      );
    }
    if (receb) {
      return comSinal(
        <div className="ed-pag aberto">
          <b>Registrar recebimento · R$ {brl(total)}{r.sinalPago?.em ? ' (o que falta, além do sinal)' : ''}</b>
          <div className="ed-pag-campos">
            <label>Recebido em
              <input type="date" value={receb.em} max={hojeBR()} onChange={(e) => setReceb({ ...receb, em: e.target.value, erro: '' })} />
            </label>
            <label>Forma
              <select value={receb.forma} onChange={(e) => setReceb({ ...receb, forma: e.target.value })}>
                {FORMAS.map((f) => <option key={f}>{f}</option>)}
              </select>
            </label>
          </div>
          {receb.erro && <p className="estado erro" role="alert">{receb.erro}</p>}
          <div className="ed-assin-bts">
            <button type="button" className="btn primary" disabled={receb.enviando} onClick={() => gravarPagamento({ em: receb.em, forma: receb.forma })}>
              {receb.enviando ? 'Salvando…' : 'Confirmar recebimento'}
            </button>
            <button type="button" className="btn ghost" onClick={() => setReceb(null)}>Cancelar</button>
          </div>
        </div>
      );
    }
    return comSinal(
      <div className="ed-pag">
        <span><b>{r.sinalPago?.em ? 'Falta receber' : 'A receber'}</b> · R$ {brl(total)}</span>
        <button type="button" className="btn" onClick={() => setReceb({ em: hojeBR(), forma: 'PIX' })}>Marcar recebido</button>
      </div>
    );
  }

  function blocoAssinatura() {
    if (assin) {
      return (
        <div className="ed-assin aberto">
          <b>Assinatura do cliente</b>
          <label>Nome de quem assina
            <input value={assin.nome} onChange={(e) => setAssin({ ...assin, nome: e.target.value, erro: '' })} autoComplete="off" maxLength={120} />
          </label>
          <AssinaturaPad onChange={(img) => setAssin((a) => a && { ...a, img, erro: '' })} />
          {assin.erro && <p className="estado erro" role="alert">{assin.erro}</p>}
          <div className="ed-assin-bts">
            <button type="button" className="btn primary" disabled={!assin.img || assin.enviando}
              onClick={() => (assin.nome.trim().length < 3 ? setAssin({ ...assin, erro: 'Digite o nome de quem assinou.' }) : gravarAssinatura({ img: assin.img, nome: assin.nome }))}>
              {assin.enviando ? 'Guardando…' : 'Guardar assinatura'}
            </button>
            <button type="button" className="btn ghost" onClick={() => setAssin(null)}>Cancelar</button>
          </div>
        </div>
      );
    }
    if (r.assinatura?.img) {
      return (
        <div className="ed-assin">
          <img src={r.assinatura.img} alt={`Assinatura de ${r.assinatura.nome}`} />
          <small>
            Assinado por <b>{r.assinatura.nome}</b>{r.assinatura.onde === 'link' ? ' no link' : ''} em {new Date(r.assinatura.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
          </small>
          <div className="ed-assin-bts">
            <button type="button" className="btn ghost" onClick={() => setAssin({ nome: r.cliente || '', img: null })}>Assinar de novo</button>
            <button type="button" className="btn ghost" onClick={() => confirmar('assin-apagar', () => gravarAssinatura(null))}>
              {armado === 'assin-apagar' ? 'Clique de novo para remover' : 'Remover'}
            </button>
          </div>
        </div>
      );
    }
    return (
      <button type="button" className="btn ed-assin-abrir" onClick={() => setAssin({ nome: r.cliente || '', img: null })}>
        Colher assinatura do cliente
      </button>
    );
  }

  async function preencherComModelo() {
    try {
      const modelo = await api('/api/modelo');
      sujo.current = true;
      setR((p) => aplicarModelo(p, modelo));
      setEstado({ tipo: 'pendente', msg: '' });
    } catch (e) {
      setEstado({ tipo: 'erro', msg: e.message });
    }
  }

  async function duplicar() {
    try {
      const j = await api('/api/relatorios', { method: 'POST', body: JSON.stringify({ duplicarDe: r.id }) });
      router.push(`/r/${j.id}`);
    } catch (e) {
      setEstado({ tipo: 'erro', msg: e.message });
    }
  }

  // Excluir fica aqui dentro (não na lista), com segundo clique para confirmar
  async function excluir() {
    try {
      clearTimeout(timer.current);
      sujo.current = false;
      await api(`/api/relatorios/${r.id}`, { method: 'DELETE' });
      apagarRascunhoLocal(r.id);
      router.push('/laudos');
    } catch (e) {
      setEstado({ tipo: 'erro', msg: e.message });
    }
  }

  const textoEstado = {
    salvo: estado.msg || (r.atualizadoEm ? `Salvo ${hora(r.atualizadoEm)}` : ''),
    pendente: estado.msg || 'Salvando em instantes…',
    salvando: 'Salvando…',
    offline: estado.msg,
    erro: estado.msg ? `Não salvou: ${estado.msg} Tentando de novo.` : 'Não salvou. Tentando de novo.',
  }[estado.tipo];

  return (
    <>
      <header className="topo no-print">
        <div className="topo-in">
          <Link href="/laudos" className="marca-link so-desktop" aria-label="Voltar para os trabalhos"><Logo escuro altura={30} /></Link>
          <Link href="/laudos" className="btn ghost">← Trabalhos</Link>
          <strong style={{ fontSize: 15 }}>{numero(r)}{r.cliente ? ` · ${r.cliente}` : ''}</strong>
          <span className={`pill ${r.status}`}>{rotuloStatus(r.status)}</span>
          <span className="sp" />
          <span className={'estado' + (estado.tipo === 'erro' || estado.tipo === 'offline' ? ' erro' : '')} role="status">{textoEstado}</span>
        </div>
      </header>

      <div className="app" data-vista={vista}>
        <aside className="side no-print">
          {travado ? (
            <p className="aviso">
              Concluído em {hora(r.concluidoEm)}. Para alterar, escolha <b>Rascunho</b> ou <b>Com o cliente</b> no fim do formulário. Para um atendimento parecido, use <b>Duplicar</b>.
            </p>
          ) : (
            <p className="aviso">
              Preencha {soOrc ? 'o orçamento' : serv ? 'a ordem de serviço e o orçamento' : 'o laudo e o orçamento'}. Ele salva sozinho. Mande o link na aba <b>Cliente</b> e acompanhe a resposta por aqui. Quando o serviço terminar, marque <b>Concluído</b>.
            </p>
          )}
          {r.propostaId && (
            <p className="aviso">Esta ordem veio da proposta <Link href={`/propostas/${r.propostaId}`}><b>{r.propostaNum || 'comercial'}</b></Link>, aceita pelo cliente. Execute o serviço por aqui: valor a mais entra como aditivo, e o pagamento é registrado nesta ordem.</p>
          )}
          {!travado && (
            <div className="preencher">
              <button type="button" className="add" id="preencher-modelo" onClick={preencherComModelo}>
                Preencher com o modelo
              </button>
              <span className="hint">Completa só os campos vazios com os textos padrão (procedimentos, ensaios, serviços, garantia, pagamento).</span>
            </div>
          )}
          <div className="tabs" role="tablist">
            {[['t1', 'Atendimento'], !soOrc && ['t2', nomes.doc], ['t3', 'Orçamento'], ['t4', 'Cliente']].filter(Boolean).map(([k, t]) => (
              <button key={k} id={`tab-${k}`} role="tab" aria-selected={aba === k} onClick={() => setAba(k)}>{t}</button>
            ))}
          </div>
          <div className="form">
            {aba === 't3' && <PainelAditivo r={r} setR={setR} />}
            <fieldset className="trava" disabled={travado}>
              <div className="painel" hidden={aba !== 't1'}>
                <fieldset>
                  <legend>Ordem de serviço para</legend>
                  <div className="seg seg-tipo" role="group" aria-label="Categoria">
                    {Object.entries(CATEGORIAS).map(([k, c]) => (
                      <button key={k} type="button" aria-pressed={(serv ? 'servico' : 'equipamento') === k} onClick={() => mudarCategoria(k)}>{c.rotulo}</button>
                    ))}
                  </div>
                  <p className="hint">{serv ? CATEGORIAS.servico.desc : CATEGORIAS.equipamento.desc}</p>
                </fieldset>
                <fieldset>
                  <legend>O que vai para o cliente</legend>
                  <div className="seg seg-tipo">
                    <button type="button" aria-pressed={!soOrc} onClick={() => set('tipo', 'laudo')}>{serv ? 'OS e orçamento' : 'Laudo e orçamento'}</button>
                    <button type="button" aria-pressed={soOrc} onClick={() => { set('tipo', 'orcamento'); if (aba === 't2') setAba('t1'); }}>Somente orçamento</button>
                  </div>
                  {soOrc && <p className="hint">Só a folha do orçamento é impressa e enviada ao cliente. O que já estiver escrito {serv ? 'na ordem de serviço' : 'no laudo'} fica guardado.</p>}
                </fieldset>
                <fieldset>
                  <legend>Cliente</legend>
                  <Texto id="cliente" rotulo="Nome do cliente" valor={r.cliente} onChange={(v) => set('cliente', v)} />
                  <div className="row">
                    <Texto id="data" tipo="date" rotulo={soOrc ? 'Data do orçamento' : serv ? 'Data do serviço' : 'Data da inspeção'} valor={r.data} onChange={(v) => set('data', v)} />
                    <Texto id="num" rotulo={soOrc ? 'Nº do orçamento' : serv ? 'Nº da ordem de serviço' : 'Nº do laudo'} dica="vazio = automático" placeholder={numeroAuto(r)} valor={r.num} onChange={(v) => set('num', v)} />
                  </div>
                </fieldset>
                {serv && (
                  <fieldset>
                    <legend>Serviço</legend>
                    <Texto id="servico" rotulo="Serviço" placeholder="Ex.: Instalação de 4 câmeras" valor={r.servico} onChange={(v) => set('servico', v)} />
                    <Texto id="local" rotulo="Local do serviço" dica="opcional" placeholder="Endereço, condomínio, sala…" valor={r.local} onChange={(v) => set('local', v)} />
                  </fieldset>
                )}
                <fieldset hidden={serv}>
                  <legend>Equipamento</legend>
                  <Texto id="equip" rotulo="Equipamento" valor={r.equip} onChange={(v) => set('equip', v)} />
                  <Texto id="comp" rotulo="Componente" valor={r.comp} onChange={(v) => set('comp', v)} />
                  <Texto id="alim" rotulo="Alimentação" valor={r.alim} onChange={(v) => set('alim', v)} />
                  <Texto id="serie" rotulo="Nº de série" dica="opcional: ajuda na garantia e no histórico" valor={r.serie} onChange={(v) => set('serie', v)} />
                  {historico?.length > 0 && (
                    <div className="ed-hist">
                      <b>Já atendemos este equipamento {historico.length === 1 ? '1 vez' : `${historico.length} vezes`}</b>
                      <ul>{historico.map((h) => <li key={h.id}><Link href={`/r/${h.id}`}>{fdate(h.data)} · nº {h.num}</Link> · {h.resultado === 'APROVADO' ? 'Aprovado' : rotuloStatus(h.status)}{h.total ? ` · R$ ${brl(h.total)}` : ''}</li>)}</ul>
                    </div>
                  )}
                  <label htmlFor="icone">Desenho do equipamento
                    <select id="icone" value={r.icone} onChange={(e) => set('icone', e.target.value)}>
                      {OPCOES_DESENHO.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                    </select>
                  </label>
                  {r.icone === 'foto' && (
                    <div className="fotos">
                      <Foto id="eq-foto" src={r.eqPhoto} bloqueado={travado} onChange={(v) => set('eqPhoto', v)} />
                    </div>
                  )}
                </fieldset>
                <fieldset>
                  <legend>Responsável</legend>
                  {equipe && (
                    <label htmlFor="atende">
                      <span>Quem atende <small>o técnico só vê as ordens que atende</small></span>
                      <select
                        id="atende" value={r.atendeId || ''}
                        onChange={(ev) => {
                          const p = equipe.find((x) => x.id === ev.target.value);
                          set('atendeId', ev.target.value);
                          // o nome na folha acompanha, se for um técnico da equipe
                          if (p && !p.voce) set('tecnico', p.nome);
                        }}
                      >
                        <option value="">Só o dono (ninguém da equipe)</option>
                        {equipe.map((p) => <option key={p.id} value={p.id}>{p.nome}{p.papel === 'dono' ? ' (dono)' : ''}</option>)}
                      </select>
                    </label>
                  )}
                  <Texto id="tecnico" rotulo="Técnico responsável" dica="nome que sai na folha" valor={r.tecnico} onChange={(v) => set('tecnico', v)} />
                  <p className="hint">Logo, WhatsApp, site e CNPJ da folha vêm de <a href="/empresa">Minha empresa</a>.</p>
                </fieldset>
              </div>

              <div className="painel" hidden={aba !== 't2'}>
                {iaAtiva && !travado && (
                  <fieldset className="ed-ia">
                    <legend>Relato rápido <small className="leg-dica">IA</small></legend>
                    <p className="hint">Fale ou escreva do seu jeito o que o cliente reclamou, o que você testou e o que encontrou. A IA organiza nos campos abaixo, em linguagem técnica. Confira antes de enviar.</p>
                    <Area id="relato" valor={relato} linhas={4} onChange={setRelato} />
                    <div className="ed-ia-bts">
                      <button type="button" className="btn primary" onClick={organizar} disabled={ia.ocupado || relato.trim().length < 20}>
                        {ia.ocupado ? 'Organizando…' : 'Organizar no laudo'}
                      </button>
                      {ia.antes && <button type="button" className="btn ghost" onClick={desfazerIa}>Desfazer</button>}
                    </div>
                    {ia.erro && <p className="estado erro" role="alert">{ia.erro}</p>}
                    {ia.antes && <p className="estado" role="status">Pronto: os campos abaixo foram preenchidos. Revise e ajuste o que precisar.</p>}
                  </fieldset>
                )}
                <fieldset>
                  <legend>{serv ? '3. Serviço solicitado' : '3. Reclamação informada'}</legend>
                  <Area id="recl" valor={r.recl} onChange={(v) => set('recl', v)} />
                </fieldset>
                <fieldset>
                  <legend>{serv ? '4. Atividades executadas' : '4. Procedimentos executados'}</legend>
                  <Area id="proc" dica="Termine cada item com ponto final ou comece com letra maiúscula" valor={r.proc} linhas={5} onChange={(v) => set('proc', v)} />
                </fieldset>
                <fieldset>
                  <legend>{serv ? '5. Verificações e testes' : '5. Resultados obtidos'}</legend>
                  {checklists.length > 0 && !travado && (
                    <label htmlFor="usar-check" className="usar-check">
                      <span>Usar checklist</span>
                      <select id="usar-check" value="" onChange={(e) => {
                        const c = checklists[Number(e.target.value)];
                        if (!c) return;
                        const atual = (rAtual.current.res || []).filter((l) => String(l?.[0] || '').trim() || String(l?.[1] || '').trim());
                        const tem = new Set(atual.map((l) => String(l[0]).trim().toLowerCase()));
                        set('res', [...atual, ...c.itens.filter((t) => !tem.has(t.toLowerCase())).map((t) => [t, ''])]);
                      }}>
                        <option value="">Escolha…</option>
                        {checklists.map((c, i) => <option key={c.nome + i} value={i}>{c.nome} ({c.itens.length} itens)</option>)}
                      </select>
                    </label>
                  )}
                  <Linhas id="res" linhas={r.res} phA={serv ? 'Verificação' : 'Ensaio / verificação'} phB="Resultado" rotuloAdd={serv ? '+ Adicionar verificação' : '+ Adicionar ensaio'} rapidos={['OK', 'Não OK']} onChange={(v) => set('res', v)} />
                </fieldset>
                <fieldset>
                  <legend>{serv ? '6. Observações técnicas' : '6. Diagnóstico técnico'}</legend>
                  <Area id="diag" valor={r.diag} linhas={5} onChange={(v) => set('diag', v)} />
                </fieldset>
                <fieldset>
                  <legend>7. Conclusão</legend>
                  <Area id="concl" valor={r.concl} onChange={(v) => set('concl', v)} />
                  <div className="seg">
                    <button type="button" className="rep" aria-pressed={r.resultado !== 'APROVADO'} onClick={() => set('resultado', 'REPROVADO')}>{serv ? 'Pendente' : 'Reprovado'}</button>
                    <button type="button" className="apr" aria-pressed={r.resultado === 'APROVADO'} onClick={() => set('resultado', 'APROVADO')}>{serv ? 'Executado' : 'Aprovado'}</button>
                  </div>
                </fieldset>
              </div>

              <div className="painel" hidden={aba !== 't3'}>
                <fieldset>
                  <legend>{serv ? 'Fotos do local (até 4)' : 'Fotos da peça com defeito (até 4)'}</legend>
                  <div className="fotos">
                    {[0, 1, 2, 3].map((i) => (
                      <Foto
                        key={i}
                        id={`def-${i}`}
                        src={(r.defPhotos || [])[i]}
                        bloqueado={travado}
                        onChange={(v) => {
                          const arr = [...(r.defPhotos || [])];
                          arr[i] = v;
                          set('defPhotos', arr);
                        }}
                      />
                    ))}
                  </div>
                  <Texto id="tDef" rotulo="Título das fotos" valor={r.tDef} onChange={(v) => set('tDef', v)} />
                </fieldset>
                <fieldset disabled={valoresTravados}>
                  <legend>{serv ? 'Materiais e produtos' : 'Peças e produtos'}</legend>
                  <Texto id="tNew" rotulo="Título do bloco" valor={r.tNew} onChange={(v) => set('tNew', v)} />
                  {!travado && (
                    <DoCatalogo id="cat-pecas" tipo="peca" itens={catalogo} dono={pessoa?.papel === 'dono'}
                      onEscolher={(x) => {
                        // ocupa o primeiro produto vazio; senão entra no fim
                        const lista = pecasDe(rAtual.current);
                        const novo = { nome: x.nome, qtd: 1, valor: x.valor, foto: '' };
                        const i = lista.findIndex((q) => !String(q.nome || '').trim() && !q.valor && !q.foto);
                        const nova = i >= 0 ? lista.map((q, k) => (k === i ? novo : q)) : [...lista, novo];
                        rAtual.current = { ...rAtual.current, pecas: nova };
                        set('pecas', nova);
                      }} />
                  )}
                  {pecas.map((p, i) => (
                    <div className="produto" key={i}>
                      <Foto id={`peca-foto-${i}`} src={p.foto} bloqueado={valoresTravados} onChange={(v) => mudarPeca(i, 'foto', v)} />
                      <div className="campos">
                        <Texto id={`peca-nome-${i}`} rotulo={`Produto ${i + 1}`} valor={p.nome} onChange={(v) => mudarPeca(i, 'nome', v)} />
                        <div className="linha">
                          <Texto id={`peca-qtd-${i}`} tipo="number" rotulo="Qtd." valor={p.qtd} onChange={(v) => mudarPeca(i, 'qtd', v)} />
                          <Texto id={`peca-valor-${i}`} tipo="number" rotulo="Valor unitário (R$)" valor={p.valor} onChange={(v) => mudarPeca(i, 'valor', v)} />
                          <button type="button" className="icon-btn" aria-label={`Remover produto ${i + 1}`} onClick={() => set('pecas', pecas.filter((_, k) => k !== i))}>×</button>
                        </div>
                      </div>
                    </div>
                  ))}
                  <button type="button" className="add" onClick={() => set('pecas', [...pecas, { nome: '', qtd: 1, valor: '', foto: '' }])}>
                    + Adicionar produto
                  </button>
                  <label className="check" htmlFor="pecaItem">
                    <input id="pecaItem" type="checkbox" checked={!!r.pecaItem} onChange={(e) => set('pecaItem', e.target.checked)} />
                    Somar os produtos na tabela de serviços
                  </label>
                  <p className="hint">Com mais de um produto, o bloco vira uma lista com foto pequena. Com muitos itens, a folha é reduzida para continuar em uma página só.</p>
                </fieldset>
                <fieldset disabled={valoresTravados}>
                  <legend>Serviços</legend>
                  {!travado && (
                    <DoCatalogo id="cat-itens" tipo="servico" itens={catalogo} dono={pessoa?.papel === 'dono'}
                      onEscolher={(x) => {
                        // ocupa a primeira linha vazia; senão entra no fim
                        const lista = Array.isArray(rAtual.current.itens) ? rAtual.current.itens : [];
                        const i = lista.findIndex((l) => !String(l?.[0] || '').trim() && (l?.[1] === '' || l?.[1] == null));
                        const nova = i >= 0 ? lista.map((l, k) => (k === i ? [x.nome, x.valor] : l)) : [...lista, [x.nome, x.valor]];
                        rAtual.current = { ...rAtual.current, itens: nova }; // vários cliques seguidos não se perdem
                        set('itens', nova);
                      }} />
                  )}
                  <Linhas id="itens" dinheiro linhas={r.itens} phA="Descrição do serviço" phB="Valor" rotuloAdd="+ Adicionar serviço" onChange={(v) => set('itens', v)} />
                </fieldset>
                <fieldset disabled={valoresTravados}>
                  <legend>Opcionais <small className="leg-dica">o cliente escolhe</small></legend>
                  <p className="hint">Sugestões que o cliente pode incluir ou não (ex.: limpeza completa, troca preventiva). No link, ele marca o que quer e o total muda na hora. Só os escolhidos entram no total.</p>
                  <Linhas id="opcionais" dinheiro linhas={r.opcionais || []} phA="Descrição do opcional" phB="Valor" rotuloAdd="+ Adicionar opcional" onChange={(v) => set('opcionais', v)} />
                  {r.status === 'aprovado' || r.status === 'concluido' ? (
                    <p className="hint">{(r.opcEscolha || []).length ? `O cliente escolheu ${(r.opcEscolha || []).length} ${(r.opcEscolha || []).length === 1 ? 'opcional' : 'opcionais'}: já estão no total.` : 'O cliente não escolheu opcionais.'}</p>
                  ) : (r.opcionais || []).some((o) => o?.[0]) && (
                    <p className="hint">Se o cliente aprovar por telefone ou WhatsApp, passe o opcional que ele quis para Serviços.</p>
                  )}
                </fieldset>
                <fieldset>
                  <legend>Garantia</legend>
                  <Area id="gar" dica="Termine cada item com ponto final" valor={r.gar} linhas={2} onChange={(v) => set('gar', v)} />
                  <Texto id="garObs" rotulo="Observação" valor={r.garObs} onChange={(v) => set('garObs', v)} />
                  <div className="linha">
                    <Texto id="garDias" tipo="number" rotulo="Prazo da garantia (dias)" dica={!r.garDias && diasDoTexto(r.gar) ? `vazio: ${diasDoTexto(r.gar)} dias, do texto acima` : 'conta da conclusão'} valor={r.garDias} onChange={(v) => set('garDias', v === '' ? '' : Math.round(v))} />
                    <label htmlFor="manutMeses">
                      <span>Lembrar manutenção</span>
                      <select id="manutMeses" value={Number(r.manutMeses) || 0} onChange={(e) => set('manutMeses', Number(e.target.value))}>
                        <option value={0}>Não lembrar</option>
                        {[1, 2, 3, 4, 6, 12, 24].map((m) => <option key={m} value={m}>{m === 12 ? 'Em 1 ano' : m === 24 ? 'Em 2 anos' : `Em ${m} ${m === 1 ? 'mês' : 'meses'}`}</option>)}
                      </select>
                    </label>
                  </div>
                  <p className="hint">Com o prazo, o link do cliente mostra até quando vale a garantia. Com o lembrete, a página inicial avisa quando for hora de chamar o cliente para a próxima manutenção.</p>
                </fieldset>
                <fieldset>
                  <legend>Pagamento e prazo</legend>
                  <Texto id="pag" rotulo="Condições de pagamento" valor={r.pag} onChange={(v) => set('pag', v)} />
                  <Texto id="prazo" rotulo="Prazo de execução" valor={r.prazo} onChange={(v) => set('prazo', v)} />
                  <label htmlFor="sinalPct">
                    <span>Sinal antes do serviço <small>ex.: para comprar a peça</small></span>
                    <select id="sinalPct" value={pctSinal(r)} disabled={travado || !!r.sinalPago?.em} onChange={(e) => set('sinalPct', Number(e.target.value))}>
                      {OPCOES_SINAL.map((p) => <option key={p} value={p}>{p === 0 ? 'Sem sinal' : p === 100 ? 'Pagamento total adiantado' : `${p}% na aprovação`}</option>)}
                    </select>
                  </label>
                  {pctSinal(r) > 0 && <p className="hint">Sinal de R$ {brl(valorSinal(r))}. No link, o cliente vê o PIX do sinal logo depois de aprovar.</p>}
                </fieldset>
              </div>
            </fieldset>
            {aba === 't4' && <AbaCliente r={r} set={set} setR={setR} />}
            <fieldset className="fim">
              <legend>Situação e salvamento</legend>
              {acoes('form')}
              <p className={'estado' + (estado.tipo === 'erro' || estado.tipo === 'offline' ? ' erro' : '')}>{textoEstado}</p>
              {(r.historico || []).length > 0 && (
                <details className="ed-historico">
                  <summary>Histórico desta ordem ({r.historico.length})</summary>
                  <ol>{[...r.historico].reverse().map((h, i) => <li key={i}><time>{new Date(h.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</time> {h.o}{h.por ? ` · ${h.por}` : ''}</li>)}</ol>
                </details>
              )}
              {!travado && (
                <button className="btn warn ed-excluir" type="button" onClick={() => confirmar('excluir', excluir)}>
                  {armado === 'excluir' ? 'Toque de novo para excluir de vez' : 'Excluir esta ordem'}
                </button>
              )}
            </fieldset>
          </div>
        </aside>

        <main className="main">
          <div className="bar no-print">
            <button className="btn primary" type="button" onClick={() => imprimir('B')}>Salvar PDF / Imprimir</button>
            {!soOrc && (
              <>
                <button className="btn" type="button" onClick={() => imprimir('L')}>Só {nomes.doc.toLowerCase()}</button>
                <button className="btn" type="button" onClick={() => imprimir('O')}>Só orçamento</button>
              </>
            )}
            <span className="sp" />
            <button className="btn" type="button" onClick={duplicar}>Duplicar</button>
            {r.compartilhar?.ativo && <Link className="btn" href={`/r/${r.id}/etiqueta`} title="Etiqueta com QR para colar no equipamento">Etiqueta</Link>}
            {!travado && (
              <button className="btn" type="button" onClick={() => salvar(undefined, 'Salvo.')} disabled={estado.tipo === 'salvando'}>
                Salvar
              </button>
            )}
          </div>
          <Folhas r={r} />
        </main>
      </div>
      {/* celular: barra fixa embaixo */}
      <nav className="so-mobile nav-baixo no-print" aria-label="Alternar entre formulário e folhas">
        <div className="seg-nav">
          <button type="button" aria-pressed={vista === 'form'} onClick={() => { setVista('form'); window.scrollTo(0, 0); }}>Formulário</button>
          <button type="button" aria-pressed={vista === 'folhas'} onClick={() => { setVista('folhas'); window.scrollTo(0, 0); }}>Ver folhas</button>
        </div>
        {!travado ? (
          <button className="btn primary" type="button" onClick={() => salvar(undefined, 'Salvo.')} disabled={estado.tipo === 'salvando'}>
            {estado.tipo === 'salvando' ? 'Salvando…' : 'Salvar'}
          </button>
        ) : (
          <button className="btn primary" type="button" onClick={() => imprimir('B')}>PDF</button>
        )}
      </nav>
    </>
  );
}
