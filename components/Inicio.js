'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { brl } from '@/lib/format';
import Menu from './Menu';
import { abrirNovo } from './NovoTrabalho';
import { useEmpresa } from './Empresa';
import { apresentacao } from '@/lib/empresa';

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
  // até 3 dias é o que mais pesa: o mesmo limite que põe a proposta no topo da fila
  return dias <= 7 ? { txt: `Vence em ${dias} dias`, forte: dias <= 3 } : null;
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
function mensagemLembrete(it, origem, agora, empresa) {
  const a = it.acao;
  // nome inteiro: aqui o cliente costuma ser uma empresa ou condomínio
  const ola = `Olá${it.nome ? `, ${String(it.nome).trim()}` : ''}! ${apresentacao(empresa)}`;
  const num = a.num ? ` (nº ${a.num})` : '';
  if (a.tipo === 'manutencao') {
    const link = a.token && origem ? `\n${origem}/c/${a.token}` : '';
    const doQue = a.servico ? (a.equip && a.equip !== 'Serviço' ? `do serviço de ${noMeio(String(a.equip).trim())}` : 'do serviço') : `do seu ${a.equip ? noMeio(String(a.equip).trim()) : 'equipamento'}`;
    return `${ola} Está chegando a hora da manutenção ${doQue}${num}. A manutenção em dia evita defeitos maiores. Quer agendar um horário?${link}`;
  }
  if (a.tipo === 'laudo') {
    const link = a.token && origem ? `\n${origem}/c/${a.token}` : '';
    return `${ola} Passando para lembrar do orçamento ${a.servico ? (a.equip && a.equip !== 'Serviço' ? `do serviço de ${noMeio(String(a.equip).trim())}` : 'do serviço') : `do seu ${a.equip ? noMeio(String(a.equip).trim()) : 'equipamento'}`}${num}. Fico no aguardo da sua autorização para seguir com o serviço.${link}`;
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
const IconeFeito = () => (
  <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m3.5 8.5 3 3 6-7" /></svg>
);
const IconeBusca = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></svg>
);

// Próximas visitas: para onde você vai, com mapa e conversa a um toque
function Proximas({ itens, total, agora, feita, estado }) {
  const empresa = useEmpresa();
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
              {/* a data passou: a ação que importa é fechar a visita, não ir até lá */}
              {v.passou ? (
                <button type="button" className="fila-acao" disabled={estado[`v${v.id}`]?.ocupado} onClick={() => feita(v)} aria-label={`Marcar como feita: visita de ${v.nome}`}>
                  <IconeFeito />Marcar como feita
                </button>
              ) : v.endereco && (
                <a className="fila-acao" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v.endereco)}`} target="_blank" rel="noopener noreferrer" aria-label={`Mapa: endereço de ${v.nome} (abre fora do sistema)`}>
                  <IconeMapa />Mapa
                </a>
              )}
              {v.zap && (agora && !v.passou && diasAte(v.dia, agora) === 0 ? (
                // dia da visita: o aviso que o cliente mais gosta de receber
                <a className="fila-acao" href={`${v.zap}?text=${encodeURIComponent(`Olá, ${primeiroNome(v.nome)}! ${apresentacao(empresa).replace(/\.$/, '')}. Estou a caminho para a visita técnica${v.hora ? ` das ${v.hora}` : ''} e chego em cerca de 30 minutos.`)}`} target="_blank" rel="noopener" aria-label={`Avisar ${v.nome} que está a caminho, pelo WhatsApp (abre fora do sistema)`}>
                  <IconeConversa />Estou a caminho
                </a>
              ) : (
                <a className="fila-acao" href={`${v.zap}?text=${encodeURIComponent(`Olá, ${primeiroNome(v.nome)}! ${apresentacao(empresa).replace(/\.$/, '')}, sobre a visita técnica.`)}`} target="_blank" rel="noopener" aria-label={`Conversar com ${v.nome} pelo WhatsApp (abre fora do sistema)`}>
                  <IconeConversa />Conversar
                </a>
              ))}
              {estado[`v${v.id}`]?.erro && <span className="fila-erro" role="status">{estado[`v${v.id}`].erro}</span>}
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
function Acoes({ it, origem, agora, estado, lembrar, desfazer, adiar }) {
  const empresa = useEmpresa();
  const a = it.acao;
  if (!a) return null;
  const nome = it.nome || 'o cliente';
  const st = estado[it.chave] || {};
  const aviso = st.erro && <span className="fila-erro" role="status">{st.erro}</span>;

  if (a.tipo === 'visita') {
    const msg = `Olá${it.nome ? `, ${primeiroNome(it.nome)}` : ''}! ${apresentacao(empresa).replace(/\.$/, '')}, sobre a visita técnica que você pediu.`;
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

  // rascunho: só adiar ou retomar. Excluir fica na página do próprio rascunho, longe da triagem.
  if (a.tipo === 'rascunho') {
    return (
      <div className="fila-acoes">
        {it.adiadoAte ? (
          <button type="button" className="fila-acao leve" disabled={st.ocupado} onClick={() => adiar(it, 0)} aria-label={`Retomar: rascunho de ${nome}`}>Retomar</button>
        ) : (
          <button type="button" className="fila-acao leve" disabled={st.ocupado} onClick={() => adiar(it, 7)} aria-label={`Adiar 7 dias: rascunho de ${nome}`}>Adiar 7 dias</button>
        )}
        {aviso}
      </div>
    );
  }

  // concluído e não pago: cobrar pelo WhatsApp, com o link onde está o PIX
  if (a.tipo === 'cobrar') {
    const link = a.token && origem ? `\n${origem}/c/${a.token}#pagamento` : '';
    const msg = a.sinal
      ? `Olá${it.nome ? `, ${String(it.nome).trim()}` : ''}! ${apresentacao(empresa)} Obrigado por aprovar${a.num ? ` a ordem nº ${a.num}` : ''}. Para começar o serviço, o sinal fica em R$ ${brl(a.total)}.${link ? ' Você pode pagar pelo PIX neste link:' : ''}${link}`
      : `Olá${it.nome ? `, ${String(it.nome).trim()}` : ''}! ${apresentacao(empresa)} O serviço${a.num ? ` da ordem nº ${a.num}` : ''} foi concluído. O valor ficou em R$ ${brl(a.total)}.${link ? ' Você pode pagar pelo PIX neste link:' : ''}${link}`;
    const hrefC = `${a.zap || 'https://wa.me/'}?text=${encodeURIComponent(msg)}`;
    return (
      <div className="fila-acoes">
        <a className="fila-acao" href={hrefC} target="_blank" rel="noopener" aria-label={`Cobrar ${nome} pelo WhatsApp (abre fora do sistema)`}>
          <IconeConversa />{a.sinal ? (a.zap ? 'Cobrar sinal' : 'Cobrar sinal (escolher contato)') : a.zap ? 'Cobrar' : 'Cobrar (escolher contato)'}
        </a>
        <Link className="fila-acao leve" href={`${it.href}#pagamento`} aria-label={`Registrar o pagamento de ${nome}`}>Registrar pagamento</Link>
      </div>
    );
  }

  const texto = encodeURIComponent(mensagemLembrete(it, origem, agora, empresa));
  // sem telefone (laudo sem cliente cadastrado nem visita): o WhatsApp abre para você escolher a conversa
  const href = a.zap ? `${a.zap}?text=${texto}` : `https://wa.me/?text=${texto}`;
  return (
    <div className="fila-acoes">
      <a className="fila-acao" href={href} target="_blank" rel="noopener" onClick={() => lembrar(it)}
        aria-label={a.zap ? `Lembrar ${nome} pelo WhatsApp (abre fora do sistema)` : `Lembrar (escolher contato): ${nome}, pelo WhatsApp (abre fora do sistema)`}>
        <IconeConversa />{a.tipo === 'manutencao' ? (a.zap ? 'Chamar' : 'Chamar (escolher contato)') : a.zap ? 'Lembrar' : 'Lembrar (escolher contato)'}
      </a>
      {st.podeDesfazer && (
        <button type="button" className="fila-acao leve" disabled={st.ocupado} onClick={() => desfazer(it)} aria-label={`Não enviei: desfazer o lembrete de ${nome}`}>Não enviei</button>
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
                const dias = it.semIdade ? 0 : diasDesde(it.quando, agora);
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
                      {dias < 7 && !it.semIdade && <span className="fila-quando">{haQuanto(it.quando, agora)}</span>}
                      <span className="fila-nome">{it.nome || 'Sem nome'}<Chevron /></span>
                      {it.detalhe && <span className="fila-det">{it.detalhe}</span>}
                      {(parado || venc || recente || it.adiadoAte) && (
                        <span className="fila-alertas">
                          {it.adiadoAte && <span className="fila-tag">Adiado até {ddmm(it.adiadoAte)}</span>}
                          {recente && <span className="fila-tag">Lembrado {quandoLemb}</span>}
                          {/* o prazo vem primeiro: perder a validade é a perda real; o atraso fica mais leve quando há prazo curto */}
                          {venc && <span className={`fila-alerta${venc.forte ? ' forte' : ''}`}>{venc.txt}</span>}
                          {parado && (
                            <span className={`fila-alerta${dias >= 21 && !venc?.forte ? ' forte' : ''}`}>
                              {lado === 'cliente' ? 'Sem resposta' : lado === 'receber' ? 'Sem pagamento' : 'Parado'} há {dias} dias{lemb ? `, lembrado ${quandoLemb}` : ''}
                            </span>
                          )}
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
// Um termo só de números (telefone colado, nº do laudo) compara só os dígitos: "(41) 99999-1234" acha "41999991234".
function casa(b, termos) {
  return termos.every((t) => {
    if (t.dig) return b.dig.includes(t.dig) || (t.dig.startsWith('55') && t.dig.length >= 12 && b.dig.includes(t.dig.slice(2)));
    return b.txt.includes(t.txt);
  });
}
function termosDe(q) {
  const n = normal(q).trim();
  // a busca inteira parece um telefone ou número: vira um termo só de dígitos
  if (/^[\d\s().+\-/]+$/.test(n) && n.replace(/\D/g, '').length >= 3) return [{ dig: n.replace(/\D/g, '') }];
  return n.split(/\s+/).filter(Boolean).map((p) => (/^[\d().+\-/]+$/.test(p) && /\d/.test(p) ? { dig: p.replace(/\D/g, '') } : { txt: p }));
}

function Resultados({ termo, busca }) {
  const empresa = useEmpresa();
  const termos = termosDe(termo);
  const achados = busca.filter((b) => casa(b, termos));
  const mostrar = achados.slice(0, 12);
  return (
    <section className="fila resultados" aria-labelledby="h-busca">
      <h2 id="h-busca">Resultados<span className={`fila-cont${achados.length ? ' tem' : ''}`} aria-hidden="true">{cap(achados.length)}</span></h2>
      <p className="sr" role="status">{achados.length ? pl(achados.length, 'resultado', 'resultados') : 'Nada encontrado'}</p>
      {mostrar.length === 0 ? (
        <p className="fila-vazio">Nada encontrado para “{termo.trim()}”. Tente o nome do cliente, o número ou o equipamento.</p>
      ) : (
        <ul>
          {mostrar.map((b) => (
            <li key={b.chave} className={b.zap || b.endereco ? 'com-acao' : undefined}>
              <Link href={b.href} className="fila-item">
                <span className="fila-tipo">{b.tipo}</span>
                <span className="fila-nome">{b.nome || 'Sem nome'}<Chevron /></span>
                {b.detalhe && <span className="fila-det">{b.detalhe}</span>}
              </Link>
              {/* o cliente ligou: falar com ele direto do resultado */}
              {(b.zap || b.endereco) && (
                <div className="fila-acoes">
                  {b.zap && (
                    <a className="fila-acao" href={`${b.zap}?text=${encodeURIComponent(`Olá${b.nome ? `, ${primeiroNome(b.nome)}` : ''}! ${apresentacao(empresa)}`)}`} target="_blank" rel="noopener" aria-label={`Conversar com ${b.nome || 'o cliente'} pelo WhatsApp (abre fora do sistema)`}>
                      <IconeConversa />Conversar
                    </a>
                  )}
                  {b.endereco && (
                    <a className="fila-acao" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.endereco)}`} target="_blank" rel="noopener noreferrer" aria-label={`Mapa: endereço de ${b.nome || 'o cliente'} (abre fora do sistema)`}>
                      <IconeMapa />Mapa
                    </a>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {achados.length > mostrar.length && <p className="fila-vazio">Mostrando os 12 primeiros. Escreva mais para filtrar.</p>}
    </section>
  );
}

// Página inicial: para onde você vai, o que está esperando por você e pelos clientes
// Primeiros passos da conta nova: quatro tarefas que se marcam sozinhas. Dá para esconder.
function PrimeirosPassos({ passos }) {
  const [oculto, setOculto] = useState(false);
  useEffect(() => { setOculto(localStorage.getItem('passos-ocultos') === '1'); }, []);
  if (oculto) return null;
  const feitos = passos.filter((p) => p.feito).length;
  const proximo = passos.find((p) => !p.feito);
  return (
    <section className="passos" aria-labelledby="t-passos">
      <div className="passos-cab">
        <h2 id="t-passos">Primeiros passos</h2>
        <span className="passos-conta">{feitos} de {passos.length}</span>
        <button type="button" className="passos-fechar" onClick={() => { localStorage.setItem('passos-ocultos', '1'); setOculto(true); }}>Esconder</button>
      </div>
      <div className="passos-barra" aria-hidden="true"><i style={{ width: `${(feitos / passos.length) * 100}%` }} /></div>
      <ol>
        {passos.map((p) => (
          <li key={p.id} className={p.feito ? 'feito' : p === proximo ? 'agora' : ''}>
            <span className="passos-marca" aria-hidden="true">
              {p.feito && <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5 10 17.5 19 7.5" /></svg>}
            </span>
            <div>
              {p.feito
                ? <><b>{p.titulo}</b><span className="sr"> (feito)</span></>
                : <Link href={p.href}><b>{p.titulo}</b></Link>}
              {!p.feito && <p>{p.texto}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function Inicio({ passos, geradoEm, saudacao, dia, atualizado, visitas, laudos, propostas, financeiro, clientes, atendidos = 0, proximas = [], proximasTotal = 0, comVoce, comVoceTotal, comVoceAdiados = 0, comCliente, comClienteTotal, aReceber = [], aReceberQtd = 0, aReceberTotal = 0, busca = [], faltaVoce = [], faltaCliente = [], falhou, falhas = [], estoque = null }) {
  const router = useRouter();
  const campo = useRef(null);
  const [agora, setAgora] = useState(null);
  const [origem, setOrigem] = useState('');
  const [mac, setMac] = useState(false);
  const [termo, setTermo] = useState('');
  const [lembrados, setLembrados] = useState({});
  const [estado, setEstado] = useState({}); // por item: { ocupado, erro }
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
      const destino = e.code === 'KeyP' ? '/propostas?nova=1' : ''; // Alt+N: o "+ Novo" do menu cuida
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
      .catch(() => marcar(it.chave, { erro: 'Não deu para desfazer o lembrete. Tente de novo.' }))
      .finally(() => marcar(it.chave, { ocupado: false }));
  }
  function adiar(it, dias) {
    marcar(it.chave, { ocupado: true, erro: '' });
    postar('/api/adiar', { tipo: it.acao.fonte, id: it.acao.id, dias })
      .then(() => router.refresh())
      .catch(() => marcar(it.chave, { erro: dias ? 'Não deu para adiar o rascunho. Tente de novo.' : 'Não deu para retomar o rascunho. Tente de novo.' }))
      .finally(() => marcar(it.chave, { ocupado: false }));
  }
  // visita cuja data passou: marcar como feita aqui mesmo (com link ativo, avisa que ele será desativado)
  function feita(v) {
    const chave = `v${v.id}`;
    if (v.link && !window.confirm(`Marcar a visita de ${v.nome} como feita? O link do cliente será desativado.`)) return;
    marcar(chave, { ocupado: true, erro: '' });
    postar(`/api/solicitacoes/${v.id}`, { status: 'realizada' }, 'PUT')
      .then(() => router.refresh())
      .catch(() => marcar(chave, { erro: 'Não deu para marcar a visita como feita. Tente de novo.', ocupado: false }));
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
  const acoes = { origem, lembrados, estado, lembrar, desfazer, adiar };
  const buscando = termo.trim().length > 0;

  return (
    <>
      <Menu />

      <main className="inicio" id="conteudo" tabIndex={-1}>
        <div className="ini-ola">
          <h1 className={tudoFalhou ? 'erro' : undefined}>{titulo}<span className="ponto">.</span></h1>
          {sub && <p className="ini-sub">{sub}</p>}
          <p className="ini-meta">
            {saudacao}.{dia && <> {dia}</>}
            {atualizado && <> · Atualizado às {atualizado}</>}
          </p>
        </div>

        {falhou && (
          <div className="ini-aviso" role="alert">
            <span>
              Não foi possível carregar {lista(falhas)}. Onde aparece “—”, o número está faltando, não é zero.
            </span>
            <button className="btn" type="button" onClick={() => router.refresh()}>Tentar de novo</button>
          </div>
        )}

        {/* entre um serviço e outro, a próxima visita vem antes de tudo (no desktop os botões ficam ao lado do título) */}
        <Proximas itens={proximas} total={proximasTotal} agora={agora} feita={feita} estado={estado} />

        {passos && <PrimeirosPassos passos={passos} />}

        {estoque?.qtd > 0 && (
          <Link href="/catalogo" className="ini-estoque">
            <b>{estoque.qtd === 1 ? '1 peça com estoque baixo' : `${estoque.qtd} peças com estoque baixo`}</b>
            <span>{estoque.nomes.join(' · ')}{estoque.qtd > estoque.nomes.length ? ' …' : ''}</span>
          </Link>
        )}

        <div className="ini-acoes">
          <button className="btn primary ini-novo so-desktop" type="button" onClick={abrirNovo} aria-keyshortcuts="Alt+N">
            + Novo trabalho<kbd className="atalho" aria-hidden="true">{tecla('N')}</kbd>
          </button>
        </div>

        <search className="ini-busca" role="search">
          <label htmlFor="busca" className="sr">Buscar cliente, número, equipamento ou telefone</label>
          <IconeBusca />
          <input
            id="busca" ref={campo} type="search" value={termo} autoComplete="off" enterKeyHint="search"
            placeholder="Buscar cliente, nº ou telefone" aria-keyshortcuts="/"
            onChange={(e) => setTermo(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape') setTermo(''); }}
          />
          <kbd className="atalho" aria-hidden="true">/</kbd>
        </search>

        {buscando ? <Resultados termo={termo} busca={busca} /> : (
          <div className={`filas${aReceberQtd != null ? ' tres' : ''}`}>
            <Fila
              id="h-voce" titulo="Com você" itens={comVoce} total={comVoceTotal} agora={agora}
              falta={faltaVoce} todas={3} lado="voce" {...acoes}
              mais={[
                { total: visitas?.novas, txt: (n) => pl(n, 'visita nova', 'visitas novas'), href: '/solicitacoes?status=nova' },
                { total: laudos?.aprovados, txt: (n) => pl(n, 'aprovado para executar', 'aprovados para executar'), href: '/laudos?status=aprovado' },
                { total: laudos?.rascunho, txt: (n) => pl(n, 'ordem em rascunho', 'ordens em rascunho'), href: '/laudos?status=rascunho' },
                { total: propostas?.rascunho, txt: (n) => pl(n, 'proposta em rascunho', 'propostas em rascunho'), href: '/laudos?status=rascunho&tipo=propostas' },
              ]}
              vazio="Nenhuma visita nova nem rascunho parado."
            />
            <Fila
              id="h-cliente" titulo="Com o cliente" itens={comCliente} total={comClienteTotal} agora={agora}
              falta={faltaCliente} todas={2} lado="cliente" {...acoes}
              mais={[
                { total: laudos?.aguardando, txt: (n) => pl(n, 'ordem com o cliente', 'ordens com o cliente'), href: '/laudos?status=aguardando' },
                { total: propostas?.enviadas, txt: (n) => pl(n, 'proposta enviada', 'propostas enviadas'), href: '/laudos?status=cliente&tipo=propostas' },
              ]}
              vazio="Nenhum orçamento ou proposta esperando resposta."
            />
            {aReceberQtd != null && (
              <Fila
                id="h-receber" titulo="A receber" itens={aReceber} total={aReceberQtd} agora={agora}
                falta={[]} todas={1} lado="receber" {...acoes}
                mais={[{ total: aReceberQtd, txt: (n) => `${pl(n, 'serviço', 'serviços')} no financeiro`, href: '/financeiro' }]}
                vazio="Nenhum serviço concluído esperando pagamento."
              />
            )}
          </div>
        )}

        <nav className="ini-atalhos" aria-label="Resumo das seções">
          <ul>
            <li>
              <Link href="/solicitacoes"><span className="ini-at-rot">Visitas<Chevron /></span>
                <b className="ini-at-num">{!visitas ? '—' : soma(visitas.novas, visitas.agendadas)}</b>
                <span className="ini-at-sub">{!visitas ? 'não carregou' : `${pl(visitas.novas || 0, 'nova', 'novas')} · ${visitas.agendadas || 0} agendada${visitas.agendadas === 1 ? '' : 's'}`}</span>
              </Link>
            </li>
            <li>
              <Link href="/laudos"><span className="ini-at-rot">Trabalhos<Chevron /></span>
                <b className="ini-at-num">{!laudos ? '—' : soma(laudos.rascunho, laudos.aguardando, laudos.aprovados, propostas?.rascunho, propostas?.enviadas)}</b>
                <span className="ini-at-sub">em andamento</span>
              </Link>
            </li>
            <li className="ini-at-fin">
              <Link href="/financeiro"><span className="ini-at-rot">Financeiro<Chevron /></span>
                <b className="ini-at-num ini-valor">{!financeiro ? '—' : oculto ? 'R$ ••••' : `R$ ${brl(financeiro.total)}`}</b>
                <span className="ini-at-sub">
                  {!financeiro ? 'não carregou' : `${pl(financeiro.servicos, 'concluído', 'concluídos')} no mês`}
                  {aReceberTotal > 0 && <> · a receber {oculto ? 'R$ ••••' : `R$ ${brl(aReceberTotal)}`}</>}
                </span>
              </Link>
              {(financeiro?.servicos > 0 || aReceberTotal > 0) && (
                <button type="button" className="ini-olho" onClick={alternarValores}>
                  {oculto ? 'Mostrar valores' : 'Ocultar valores'}
                </button>
              )}
            </li>
            <li>
              <Link href="/clientes"><span className="ini-at-rot">Clientes<Chevron /></span>
                <b className="ini-at-num">{clientes == null ? '—' : clientes}</b>
                <span className="ini-at-sub">
                  {clientes == null ? 'não carregou' : clientes > 0 ? 'no cadastro' : atendidos ? `${atendidos} aparecem nos atendimentos` : 'nenhum cadastrado ainda'}
                </span>
              </Link>
            </li>
          </ul>
        </nav>
      </main>

    </>
  );
}
