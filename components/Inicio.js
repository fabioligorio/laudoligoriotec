'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { brl } from '@/lib/format';
import { Logo } from './Marca';

async function sair() {
  await fetch('/api/logout', { method: 'POST' });
  window.location.href = '/login';
}

// "visitas", "visitas e propostas", "laudos, visitas e propostas"
const lista = (xs) => (xs.length <= 1 ? xs[0] || 'parte dos dados' : `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}`);
const pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`; // o número não fica sozinho no fim da linha
const cap = (n) => (n > 99 ? '99+' : String(n));
const primeiroNome = (n) => String(n || '').trim().split(/\s+/)[0] || '';
const normal = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function haQuanto(iso, agora) {
  const t = Date.parse(iso);
  if (!t || !agora) return '';
  const dias = Math.floor((agora - t) / 86400000);
  if (dias <= 0) return 'hoje';
  if (dias === 1) return 'ontem';
  if (dias < 30) return `há ${dias} dias`;
  const meses = Math.floor(dias / 30);
  return meses < 12 ? `há ${pl(meses, 'mês', 'meses')}` : 'há mais de um ano';
}

const diasDesde = (iso, agora) => {
  const t = Date.parse(iso);
  return t && agora ? Math.max(0, Math.floor((agora - t) / 86400000)) : 0; // gravado agora há pouco não vira "-1 dias"
};

const ddmm = (iso) => {
  const [, m, d] = String(iso || '').split('-');
  return d && m ? `${d}/${m}` : '';
};

// dias entre hoje e uma data AAAA-MM-DD (negativo = já passou)
function diasAte(iso, agora) {
  if (!iso || !agora) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  return Math.round((new Date(y, m - 1, d) - hoje) / 86400000);
}

// Prazo de uma proposta enviada: "Vence em 3 dias", "Vence hoje", "Venceu em 02/12"
function prazo(validaAte, agora) {
  const dias = diasAte(validaAte, agora);
  if (dias == null) return null;
  if (dias < 0) return { txt: `Venceu em ${ddmm(validaAte)}`, forte: true, vencida: true };
  if (dias === 0) return { txt: 'Vence hoje', forte: true };
  if (dias === 1) return { txt: 'Vence amanhã', forte: true };
  return dias <= 7 ? { txt: `Vence em ${dias} dias`, forte: false } : null;
}

// "Hoje", "Amanhã", "Ter, 09/12"
function diaDaVisita(iso, agora) {
  const dias = diasAte(iso, agora);
  if (dias === 0) return 'Hoje';
  if (dias === 1) return 'Amanhã';
  const [y, m, d] = iso.split('-').map(Number);
  const sem = new Date(y, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
  return `${sem.charAt(0).toUpperCase()}${sem.slice(1)}, ${ddmm(iso)}`;
}

// "Motor de portão" -> "motor de portão" no meio da frase; siglas (CFTV, TV LG) ficam como estão
const noMeio = (s) => (/^[A-ZÀ-Ú][a-zà-ú]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

// Mensagem pronta do lembrete. O link do cliente só entra se estiver ativo.
function mensagemLembrete(it, origem, agora) {
  const a = it.acao;
  // nome inteiro: aqui o cliente costuma ser uma empresa ou condomínio
  const ola = `Olá${it.nome ? `, ${String(it.nome).trim()}` : ''}! Aqui é da LigorioTec.`;
  const num = a.num ? ` (nº ${a.num})` : '';
  if (a.tipo === 'laudo') {
    const link = a.token && origem ? `\n${origem}/c/${a.token}` : '';
    return `${ola} Passando para lembrar do orçamento do seu ${a.equip ? noMeio(String(a.equip).trim()) : 'equipamento'}${num}. Fico no aguardo da sua autorização para seguir com o serviço.${link}`;
  }
  const link = a.token && origem ? `\n${origem}/p/${a.token}` : '';
  const venc = prazo(a.vence, agora);
  const vale = a.vence && !venc?.vencida ? ` Ela vale até ${ddmm(a.vence)}.` : '';
  return `${ola} Queria saber se conseguiu ver a proposta${a.titulo ? ` ${a.titulo}` : ''}${num}.${vale}${link}`;
}

async function postar(url, corpo, metodo = 'POST') {
  const r = await fetch(url, { method: metodo, keepalive: true, headers: { 'content-type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || 'Não foi possível salvar.');
  return j;
}

const Chevron = () => (
  <svg className="chev" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
);
const IconeConversa = () => (
  <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M2.5 13.5 3.4 10.8A5.5 5.5 0 1 1 5.6 12.8Z" /></svg>
);
const IconeAgenda = () => (
  <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="2.5" y="3.5" width="11" height="10" rx="2" /><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" /></svg>
);
const IconeMapa = () => (
  <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M8 14s4.5-4.1 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 9.9 8 14 8 14Z" /><circle cx="8" cy="6.5" r="1.6" /></svg>
);
const IconeBusca = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></svg>
);

// Próximas visitas: para onde você vai, com mapa e conversa a um toque
function Proximas({ itens, total, agora }) {
  if (!itens.length) return null;
  return (
    <section className="proximas" aria-labelledby="h-proximas">
      <h2 id="h-proximas">Próximas visitas</h2>
      <ul>
        {itens.map((v) => (
          <li key={v.id}>
            <Link href={`/solicitacoes?id=${encodeURIComponent(v.id)}`} className="prox-item">
              <span className={`prox-quando${v.passou ? ' passou' : ''}`}>
                {agora ? diaDaVisita(v.dia, agora) : ddmm(v.dia)}{v.hora && <b>{v.hora}</b>}
              </span>
              <span className="prox-nome">{v.nome || 'Sem nome'}</span>
              <span className="prox-det">{[v.equipamento, v.bairro].filter(Boolean).join(' · ')}</span>
              <span className={`prox-estado${v.passou ? ' passou' : v.confirmada ? ' ok' : ''}`}>
                {v.passou ? 'A data passou: marque como feita' : v.confirmada ? 'Confirmada pelo cliente' : 'Esperando o cliente confirmar'}
              </span>
            </Link>
            <div className="fila-acoes">
              {v.endereco && (
                <a className="fila-acao" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.endereco)}`} target="_blank" rel="noopener noreferrer" aria-label={`Abrir o endereço de ${v.nome} no mapa (abre fora do sistema)`}>
                  <IconeMapa />Mapa
                </a>
              )}
              {v.zap && (
                <a className="fila-acao" href={`${v.zap}?text=${encodeURIComponent(`Olá, ${primeiroNome(v.nome)}! Aqui é da LigorioTec, sobre a visita técnica.`)}`} target="_blank" rel="noopener" aria-label={`Conversar com ${v.nome} pelo WhatsApp (abre fora do sistema)`}>
                  <IconeConversa />Conversar
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
      {total > itens.length && (
        <p className="fila-mais"><Link href="/solicitacoes?status=agendada">{pl(total, 'visita agendada', 'visitas agendadas')}<Chevron /></Link></p>
      )}
    </section>
  );
}

// Botões ao lado de um item da fila
function Acoes({ it, origem, agora, estado, lembrar, desfazer, adiar, excluir }) {
  const a = it.acao;
  if (!a) return null;
  const nome = it.nome || 'o cliente';
  const st = estado[it.chave] || {};
  const aviso = st.erro && <span className="fila-erro" role="status">{st.erro}</span>;

  if (a.tipo === 'visita') {
    const msg = `Olá${it.nome ? `, ${primeiroNome(it.nome)}` : ''}! Aqui é da LigorioTec, sobre a visita técnica que você pediu.`;
    return (
      <div className="fila-acoes">
        {a.zap && (
          <a className="fila-acao" href={`${a.zap}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener" aria-label={`Conversar com ${nome} pelo WhatsApp (abre fora do sistema)`}>
            <IconeConversa />Conversar
          </a>
        )}
        <Link className="fila-acao" href={`/solicitacoes?id=${encodeURIComponent(a.id)}&agendar=1`} aria-label={`Agendar a visita de ${nome}`}>
          <IconeAgenda />Agendar
        </Link>
      </div>
    );
  }

  if (a.tipo === 'rascunho') {
    const oQue = a.fonte === 'proposta' ? 'proposta' : 'rascunho';
    return (
      <div className="fila-acoes">
        {it.adiadoAte ? (
          <button type="button" className="fila-acao leve" disabled={st.ocupado} onClick={() => adiar(it, 0)} aria-label={`Voltar a mostrar o rascunho de ${nome} como pendente`}>Retomar</button>
        ) : (
          <button type="button" className="fila-acao leve" disabled={st.ocupado} onClick={() => adiar(it, 7)} aria-label={`Adiar o rascunho de ${nome} por 7 dias`}>Adiar 7 dias</button>
        )}
        <button type="button" className={`fila-acao leve${st.armado ? ' perigo' : ''}`} disabled={st.ocupado} onClick={() => excluir(it)} aria-label={st.armado ? `Confirmar: excluir de vez o rascunho de ${nome}` : `Excluir o rascunho de ${nome}`}>
          {st.armado ? 'Toque de novo para excluir' : `Excluir ${oQue}`}
        </button>
        {aviso}
      </div>
    );
  }

  const texto = encodeURIComponent(mensagemLembrete(it, origem, agora));
  // sem telefone (laudo sem cliente cadastrado nem visita): o WhatsApp abre para você escolher a conversa
  const href = a.zap ? `${a.zap}?text=${texto}` : `https://wa.me/?text=${texto}`;
  return (
    <div className="fila-acoes">
      <a className="fila-acao" href={href} target="_blank" rel="noopener" onClick={() => lembrar(it)}
        aria-label={a.zap ? `Lembrar ${nome} pelo WhatsApp (abre fora do sistema)` : `Lembrar ${nome} pelo WhatsApp, escolhendo a conversa (abre fora do sistema)`}>
        <IconeConversa />{a.zap ? 'Lembrar' : 'Lembrar (escolher contato)'}
      </a>
      {st.podeDesfazer && (
        <button type="button" className="fila-acao leve" disabled={st.ocupado} onClick={() => desfazer(it)} aria-label={`Desfazer o lembrete de ${nome}: não enviei`}>Não enviei</button>
      )}
      {aviso}
    </div>
  );
}

function Fila({ id, titulo, itens, total, vazio, agora, falta, todas, mais, lado, ...acoes }) {
  const falhou = falta.length === todas;
  const { lembrados } = acoes;
  return (
    <section className="fila" aria-labelledby={id}>
      <h2 id={id}>
        {titulo}
        {!falhou && <><span className={`fila-cont${total ? ' tem' : ''}`} aria-hidden="true">{cap(total)}</span><span className="sr">{` (${total})`}</span></>}
      </h2>
      {falhou ? (
        <p className="fila-vazio erro">Não foi possível carregar esta lista.</p>
      ) : (
        <>
          {falta.length > 0 && <p className="fila-incompleta">Lista incompleta: {lista(falta)} não {falta.length === 1 ? 'carregou' : 'carregaram'}.</p>}
          {itens.length === 0 ? (
            <p className="fila-vazio">{falta.length ? 'Nada aqui entre o que carregou.' : vazio}</p>
          ) : (
            <ul>
              {itens.map((it) => {
                const dias = diasDesde(it.quando, agora);
                const venc = prazo(it.vence, agora);
                // um lembrete antigo (de antes de reenviar) não conta; o desta sessão (ou desfeito) manda
                const lembOrig = it.lembradoEm && Date.parse(it.lembradoEm) >= (Date.parse(it.quando) || 0) ? it.lembradoEm : null;
                const lemb = it.chave in lembrados ? lembrados[it.chave] : lembOrig;
                const dl = lemb ? diasDesde(lemb, agora) : null;
                const recente = lemb && dl <= 7;
                const parado = dias >= 7 && !recente && !it.adiadoAte;
                const quandoLemb = dl === 0 ? 'hoje' : dl === 1 ? 'ontem' : `há ${dl} dias`;
                const estado = { ...acoes.estado, [it.chave]: { ...(acoes.estado[it.chave] || {}), podeDesfazer: !!lemb && dl === 0 } };
                return (
                  <li key={it.chave} className={it.acao ? 'com-acao' : undefined}>
                    <Link href={it.href} className="fila-item">
                      <span className="fila-tipo">{it.tipo}</span>
                      {dias < 7 && <span className="fila-quando">{haQuanto(it.quando, agora)}</span>}
                      <span className="fila-nome">{it.nome || 'Sem nome'}<Chevron /></span>
                      {it.detalhe && <span className="fila-det">{it.detalhe}</span>}
                      {(parado || venc || recente || it.adiadoAte) && (
                        <span className="fila-alertas" role="status">
                          {it.adiadoAte && <span className="fila-tag">Adiado até {ddmm(it.adiadoAte)}</span>}
                          {recente && <span className="fila-tag">Lembrado {quandoLemb}</span>}
                          {parado && (
                            <span className={`fila-alerta${dias >= 21 ? ' forte' : ''}`} title={lado === 'cliente' ? 'Sem resposta do cliente há 7 dias ou mais (escurece a partir de 21)' : 'Sem mexer há 7 dias ou mais (escurece a partir de 21)'}>
                              {lado === 'cliente' ? 'Sem resposta' : 'Sem mexer'} há {dias} dias{lemb ? `, lembrado ${quandoLemb}` : ''}
                            </span>
                          )}
                          {venc && <span className={`fila-alerta${venc.forte ? ' forte' : ''}`}>{venc.txt}</span>}
                        </span>
                      )}
                    </Link>
                    <Acoes it={it} agora={agora} {...acoes} estado={estado} />
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
      {!falhou && total > itens.length && (
        <p className="fila-mais">
          <span>Ver todos:</span>
          {mais.filter((m) => m.total > 0).map((m) => (
            <Link key={m.href} href={m.href}>{m.txt(m.total)}<Chevron /></Link>
          ))}
        </p>
      )}
    </section>
  );
}

// Busca: cliente, número, equipamento ou telefone. Todas as palavras precisam aparecer.
function Resultados({ termo, busca }) {
  const palavras = normal(termo).split(/\s+/).filter(Boolean);
  const achados = busca.filter((b) => palavras.every((p) => b.txt.includes(p)));
  const mostrar = achados.slice(0, 12);
  return (
    <section className="fila resultados" aria-labelledby="h-busca">
      <h2 id="h-busca">Resultados<span className="fila-cont tem" aria-hidden="true">{cap(achados.length)}</span></h2>
      <p className="sr" role="status">{achados.length ? pl(achados.length, 'resultado', 'resultados') : 'Nada encontrado'}</p>
      {mostrar.length === 0 ? (
        <p className="fila-vazio">Nada encontrado para “{termo.trim()}”. Tente o nome do cliente, o número ou o equipamento.</p>
      ) : (
        <ul>
          {mostrar.map((b) => (
            <li key={b.chave}>
              <Link href={b.href} className="fila-item">
                <span className="fila-tipo">{b.tipo}</span>
                <span className="fila-nome">{b.nome || 'Sem nome'}<Chevron /></span>
                {b.detalhe && <span className="fila-det">{b.detalhe}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {achados.length > mostrar.length && <p className="fila-vazio">Mostrando os 12 primeiros. Escreva mais para filtrar.</p>}
    </section>
  );
}

// Página inicial: para onde você vai, o que está esperando por você e pelos clientes
export default function Inicio({ geradoEm, saudacao, dia, atualizado, visitas, laudos, propostas, financeiro, clientes, atendidos = 0, proximas = [], proximasTotal = 0, comVoce, comVoceTotal, comVoceAdiados = 0, comCliente, comClienteTotal, busca = [], faltaVoce = [], faltaCliente = [], falhou, falhas = [] }) {
  const router = useRouter();
  const campo = useRef(null);
  const [agora, setAgora] = useState(null);
  const [origem, setOrigem] = useState('');
  const [mac, setMac] = useState(false);
  const [termo, setTermo] = useState('');
  const [lembrados, setLembrados] = useState({});
  const [estado, setEstado] = useState({}); // por item: { ocupado, armado, erro }
  // começa oculto: o valor só aparece depois de ler a preferência, para não piscar na frente de um cliente
  const [oculto, setOculto] = useState(true);

  useEffect(() => {
    setAgora(new Date());
    setOrigem(window.location.origin);
    setMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent));
    try { setOculto(localStorage.getItem('lt_ocultar_valores') === '1'); } catch { setOculto(false); }
  }, [geradoEm]);

  // voltou para a aba depois de um tempo: busca os números de novo
  useEffect(() => {
    let saiu = 0;
    const ver = () => {
      if (document.hidden) { saiu = Date.now(); return; }
      if (saiu && Date.now() - saiu > 60000) router.refresh();
    };
    document.addEventListener('visibilitychange', ver);
    return () => document.removeEventListener('visibilitychange', ver);
  }, [router]);

  // atalhos: Alt+N = novo laudo ou orçamento, Alt+P = nova proposta, "/" = buscar
  useEffect(() => {
    const tecla = (e) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.repeat) return;
      const alvo = e.target;
      if (alvo?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(alvo?.tagName || '')) return;
      if (e.key === '/' && !e.altKey) { e.preventDefault(); campo.current?.focus(); return; }
      if (!e.altKey || e.shiftKey) return;
      const destino = e.code === 'KeyN' ? '/laudos?novo=1' : e.code === 'KeyP' ? '/propostas?nova=1' : '';
      if (!destino) return;
      e.preventDefault();
      router.push(destino);
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [router]);

  function alternarValores() {
    setOculto((o) => {
      try { localStorage.setItem('lt_ocultar_valores', o ? '0' : '1'); } catch {}
      return !o;
    });
  }

  const marcar = (chave, v) => setEstado((s) => ({ ...s, [chave]: { ...(s[chave] || {}), ...v } }));

  // grava a data do lembrete; se falhar, o WhatsApp abre do mesmo jeito e a tela avisa
  function lembrar(it) {
    marcar(it.chave, { erro: '' });
    postar('/api/lembrete', { tipo: it.acao.tipo, id: it.acao.id })
      .then((j) => setLembrados((l) => ({ ...l, [it.chave]: j.lembradoEm })))
      .catch(() => marcar(it.chave, { erro: 'O WhatsApp abriu, mas o lembrete não foi registrado.' }));
  }
  function desfazer(it) {
    marcar(it.chave, { ocupado: true, erro: '' });
    postar('/api/lembrete', { tipo: it.acao.tipo, id: it.acao.id }, 'DELETE')
      .then((j) => setLembrados((l) => ({ ...l, [it.chave]: j.lembradoEm || null })))
      .catch((e) => marcar(it.chave, { erro: e.message }))
      .finally(() => marcar(it.chave, { ocupado: false }));
  }
  function adiar(it, dias) {
    marcar(it.chave, { ocupado: true, erro: '' });
    postar('/api/adiar', { tipo: it.acao.fonte, id: it.acao.id, dias })
      .then(() => router.refresh())
      .catch((e) => marcar(it.chave, { erro: e.message }))
      .finally(() => marcar(it.chave, { ocupado: false }));
  }
  // excluir pede um segundo toque em até 4 segundos
  function excluir(it) {
    if (!estado[it.chave]?.armado) {
      marcar(it.chave, { armado: true, erro: '' });
      setTimeout(() => marcar(it.chave, { armado: false }), 4000);
      return;
    }
    marcar(it.chave, { ocupado: true, armado: false });
    const url = it.acao.fonte === 'proposta' ? `/api/propostas/${it.acao.id}` : `/api/relatorios/${it.acao.id}`;
    postar(url, null, 'DELETE')
      .then(() => router.refresh())
      .catch((e) => marcar(it.chave, { erro: e.message, ocupado: false }));
  }

  // o título é o estado do dia; a saudação vai para a linha de baixo. Rascunhos adiados não contam.
  const precisam = comVoceTotal - comVoceAdiados;
  const tudoFalhou = faltaVoce.length === 3;
  const parcial = faltaVoce.length > 0;
  const semCliente = faltaCliente.length === 2;
  const txtCliente = semCliente ? ''
    : comClienteTotal ? `${pl(comClienteTotal, 'item espera', 'itens esperam')} resposta do cliente.`
      : 'Nenhum item esperando resposta do cliente.';
  let titulo, sub;
  if (tudoFalhou) { titulo = 'Os dados não carregaram'; sub = 'Nada do que você salvou foi perdido. Tente de novo em instantes.'; }
  else if (precisam) { titulo = `${parcial ? 'Pelo menos ' : ''}${pl(precisam, 'item precisa', 'itens precisam')} de você`; sub = txtCliente; }
  else if (parcial) { titulo = 'Parte dos dados não carregou'; sub = txtCliente; }
  else if (comClienteTotal || semCliente) { titulo = 'Nada esperando por você'; sub = txtCliente; }
  else { titulo = 'Tudo em dia'; sub = 'Nada esperando por você nem pelos clientes.'; }

  const tecla = (k) => (mac ? `⌥${k}` : `Alt+${k}`);
  const soma = (...xs) => xs.reduce((a, x) => a + (x || 0), 0);
  const acoes = { origem, lembrados, estado, lembrar, desfazer, adiar, excluir };
  const buscando = termo.trim().length > 0;

  return (
    <>
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <header className="topo">
        <div className="topo-in">
          <Logo escuro altura={34} />
          <span className="sp" />
          <button className="btn ghost ini-sair" type="button" onClick={sair}>Sair</button>
        </div>
      </header>

      <main className="inicio" id="conteudo" tabIndex={-1}>
        <div className="ini-cabeca">
          <div className="ini-ola">
            <h1 className={tudoFalhou ? 'erro' : undefined}>{titulo}<span className="ponto">.</span></h1>
            {sub && <p className="ini-sub">{sub}</p>}
            <p className="ini-meta">
              {saudacao}.{dia && <> {dia}</>}
              {atualizado && <> · Atualizado às {atualizado}</>}
            </p>
          </div>
          <div className="ini-acoes">
            <Link className="btn primary" href="/laudos?novo=1" aria-keyshortcuts="Alt+N">
              Novo laudo ou orçamento<kbd className="atalho" aria-hidden="true">{tecla('N')}</kbd>
            </Link>
            <Link className="btn" href="/propostas?nova=1" aria-keyshortcuts="Alt+P">
              Nova proposta<kbd className="atalho" aria-hidden="true">{tecla('P')}</kbd>
            </Link>
          </div>
        </div>

        <search className="ini-busca" role="search">
          <label htmlFor="busca" className="sr">Buscar cliente, número, equipamento ou telefone</label>
          <IconeBusca />
          <input
            id="busca" ref={campo} type="search" value={termo} autoComplete="off" enterKeyHint="search"
            placeholder="Buscar cliente, nº ou equipamento" aria-keyshortcuts="/"
            onChange={(e) => setTermo(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape') setTermo(''); }}
          />
          <kbd className="atalho" aria-hidden="true">/</kbd>
        </search>

        {falhou && (
          <div className="ini-aviso" role="alert">
            <span>
              Não foi possível carregar {lista(falhas)}. Onde aparece “—”, o número está faltando, não é zero.
            </span>
            <button className="btn" type="button" onClick={() => router.refresh()}>Tentar de novo</button>
          </div>
        )}

        {buscando ? <Resultados termo={termo} busca={busca} /> : (
          <>
            <Proximas itens={proximas} total={proximasTotal} agora={agora} />

            <div className="filas">
              <Fila
                id="h-voce" titulo="Com você" itens={comVoce} total={comVoceTotal} agora={agora}
                falta={faltaVoce} todas={3} lado="voce" {...acoes}
                mais={[
                  { total: visitas?.novas, txt: (n) => pl(n, 'visita nova', 'visitas novas'), href: '/solicitacoes?status=nova' },
                  { total: laudos?.rascunho, txt: (n) => pl(n, 'laudo em rascunho', 'laudos em rascunho'), href: '/laudos?status=rascunho' },
                  { total: propostas?.rascunho, txt: (n) => pl(n, 'proposta em rascunho', 'propostas em rascunho'), href: '/propostas?status=rascunho' },
                ]}
                vazio="Nenhuma visita nova nem rascunho parado."
              />
              <Fila
                id="h-cliente" titulo="Com o cliente" itens={comCliente} total={comClienteTotal} agora={agora}
                falta={faltaCliente} todas={2} lado="cliente" {...acoes}
                mais={[
                  { total: laudos?.aguardando, txt: (n) => pl(n, 'laudo aguardando', 'laudos aguardando'), href: '/laudos?status=aguardando' },
                  { total: propostas?.enviadas, txt: (n) => pl(n, 'proposta enviada', 'propostas enviadas'), href: '/propostas?status=enviada' },
                ]}
                vazio="Nenhum orçamento ou proposta esperando resposta."
              />
            </div>
          </>
        )}

        <nav className="ini-atalhos" aria-label="Seções do sistema">
          <ul>
            <li><Link href="/solicitacoes">Visitas<Chevron /></Link><span>{!visitas ? '—' : `${soma(visitas.novas, visitas.agendadas)} em andamento`}</span></li>
            <li><Link href="/laudos">Laudos e orçamentos<Chevron /></Link><span>{!laudos ? '—' : `${soma(laudos.rascunho, laudos.aguardando)} em andamento`}</span></li>
            <li><Link href="/propostas">Propostas<Chevron /></Link><span>{!propostas ? '—' : `${soma(propostas.rascunho, propostas.enviadas)} em andamento`}</span></li>
            <li>
              <Link href="/financeiro">Concluídos no mês<Chevron /></Link>
              <span>
                {!financeiro ? '—'
                  : financeiro.servicos ? <>{financeiro.servicos} · <span className="ini-valor">{oculto ? 'R$ ••••' : `R$ ${brl(financeiro.total)}`}</span></>
                    : 'nenhum ainda'}
              </span>
              {financeiro?.servicos > 0 && (
                <button type="button" className="ini-olho" onClick={alternarValores}>
                  {oculto ? 'Mostrar valor' : 'Ocultar valor'}
                </button>
              )}
            </li>
            <li>
              <Link href="/clientes">Clientes<Chevron /></Link>
              <span>
                {clientes == null ? '—'
                  : clientes > 0 ? `${clientes} no cadastro`
                    : atendidos ? `${atendidos} nos atendimentos, nenhum no cadastro ainda` : 'nenhum ainda'}
              </span>
            </li>
          </ul>
        </nav>
      </main>
    </>
  );
}
