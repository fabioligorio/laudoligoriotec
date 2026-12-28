'use client';
import { useEffect, useState } from 'react';
import { Laudo, Orcamento, Escala, useQR } from './Documento';
import { LaudoCelular, OrcamentoCelular } from './DocCelular';
import { MarcaEmpresa, useEmpresa } from './Empresa';
import { CreditoSistema } from './Credito';
import { ajustarFolhas } from '@/lib/impressao';
import { brl, fdate, numero, tituloDe, totalDoOrcamento, totalOriginal, nomeParaSaudar, opcionaisDe, somaOpcionais } from '@/lib/format';
import { subtotalAditivo } from '@/lib/aditivos';
import { pctSinal, valorSinal, restante } from '@/lib/sinal';
import { linkZap, zapVisivel, pixParaCopiar, favorecidoPix } from '@/lib/empresa';
import { linkSeguro, fotoSegura } from '@/lib/seguranca';
import { codigoPix } from '@/lib/pix';
import QRCode from 'qrcode';
import AssinaturaPad from './AssinaturaPad';

// Transforma links do YouTube em vídeo incorporado; outros links viram botão
function embedYoutube(url) {
  try {
    const u = new URL(url);
    let id = '';
    if (u.hostname.includes('youtu.be')) id = u.pathname.slice(1);
    else if (u.hostname.includes('youtube.com')) id = u.searchParams.get('v') || u.pathname.split('/').filter(Boolean).pop();
    return /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : '';
  } catch {
    return '';
  }
}

function Video({ v }) {
  if (v.tipo === 'foto') {
    // toque abre a foto inteira numa aba nova
    return (
      <a className="cli-foto" href={v.url} target="_blank" rel="noopener noreferrer" aria-label={v.titulo || 'Abrir foto'}>
        <img src={v.url} alt={v.titulo || 'Foto do serviço'} loading="lazy" />
      </a>
    );
  }
  if (v.tipo === 'arquivo') {
    return <video src={v.url} controls playsInline preload="metadata" />;
  }
  const yt = embedYoutube(v.url);
  if (yt) {
    return (
      <iframe
        src={yt}
        title={v.titulo || 'Vídeo do serviço'}
        allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        loading="lazy"
      />
    );
  }
  return (
    <a className="video-externo" href={v.url} target="_blank" rel="noopener noreferrer">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" /></svg> Abrir vídeo
    </a>
  );
}

// copia um texto (com reserva para navegadores antigos)
async function copiarTexto(txt) {
  try {
    await navigator.clipboard.writeText(txt);
  } catch {
    const t = document.createElement('textarea');
    t.value = txt;
    document.body.appendChild(t);
    t.select();
    try { document.execCommand('copy'); } catch {}
    t.remove();
  }
}

// PIX da empresa (tela "Minha empresa"): QR Code e copia e cola já com o valor do orçamento
function Pix({ total, e, num }) {
  const [copiado, setCopiado] = useState('');
  const [qr, setQr] = useState('');
  const chave = pixParaCopiar(e);
  const codigo = total > 0 ? codigoPix({ chave, nome: favorecidoPix(e), cidade: e.cidade, valor: total, txid: `OS${num}` }) : '';

  useEffect(() => {
    if (!codigo) { setQr(''); return; }
    let vivo = true;
    QRCode.toDataURL(codigo, { width: 360, margin: 1, errorCorrectionLevel: 'M' })
      .then((u) => vivo && setQr(u))
      .catch(() => vivo && setQr(''));
    return () => { vivo = false; };
  }, [codigo]);

  async function copiar(qual, txt) {
    await copiarTexto(txt);
    setCopiado(qual);
    setTimeout(() => setCopiado(''), 2500);
  }

  return (
    <div className={'cli-pix' + (codigo ? ' com-qr' : '')}>
      {codigo && qr ? (
        <img className="cli-pix-qr" src={qr} alt={`QR Code PIX de R$ ${brl(total)}`} width={180} height={180} />
      ) : (
        <span className="cli-pix-ic" aria-hidden="true">PIX</span>
      )}
      <div className="cli-pix-txt">
        {codigo ? (
          <>
            <small>Valor a pagar</small>
            <b>R$ {brl(total)}</b>
            <small>Favorecido: <strong>{favorecidoPix(e)}</strong></small>
            <small>Chave PIX ({e.pixTipo}): {e.pixChave}</small>
          </>
        ) : (
          <>
            <small>Chave PIX · {e.pixTipo}</small>
            <b>{e.pixChave}</b>
            <small>Favorecido: <strong>{favorecidoPix(e)}</strong></small>
          </>
        )}
        <div className="cli-pix-bts" aria-live="polite">
          {codigo && (
            <button type="button" className="btn primary cli-pix-btn" onClick={() => copiar('codigo', codigo)}>
              {copiado === 'codigo' ? 'Código copiado' : 'Copiar código PIX'}
            </button>
          )}
          <button type="button" className={'btn cli-pix-btn' + (codigo ? '' : ' primary')} onClick={() => copiar('chave', chave)}>
            {copiado === 'chave' ? 'Chave copiada' : 'Copiar só a chave'}
          </button>
        </div>
      </div>
    </div>
  );
}

// "a, b e c"
const juntar = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`);

function Videos({ lista }) {
  return (
    <div className="cli-videos">
      {lista.map((v, i) => (
        <figure key={i}>
          <div className={v.tipo === 'foto' ? 'cli-video foto' : 'cli-video'}><Video v={v} /></div>
          {v.titulo && <figcaption>{v.titulo}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

// O cliente aprova o orçamento aqui mesmo: digita o nome e confirma (fica registrado quem e quando)
function AprovarOrcamento({ r, token, situacao, num, total, wa, msgAprovar, onAprovado }) {
  const [aprovacao, setAprovacao] = useState(r.aprovacao || null);
  const [sit, setSit] = useState(situacao);
  const [nome, setNome] = useState('');
  const [aceite, setAceite] = useState(false);
  const [img, setImg] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  // opcionais que o cliente marcou: o total muda na hora
  const opcs = opcionaisDe(r);
  const [marcados, setMarcados] = useState([]);
  const marcar = (i, sim) => setMarcados((m) => (sim ? [...new Set([...m, i])] : m.filter((x) => x !== i)));
  const totalComOpc = total + somaOpcionais(opcs.filter((o) => marcados.includes(o.i)));
  const quando = (iso) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

  async function aprovar(ev) {
    ev.preventDefault();
    setErro('');
    if (nome.trim().length < 3) { setErro('Digite o seu nome completo.'); return; }
    if (!aceite) { setErro('Marque a confirmação para aprovar.'); return; }
    setEnviando(true);
    try {
      const res = await fetch('/api/orcamento/aprovar', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, nome, opcionais: marcados, ...(img ? { assinatura: img } : {}) }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.erro || 'Não foi possível aprovar.');
      setAprovacao(j.aprovacao);
      setSit('aprovado');
      onAprovado?.(j);
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  if (aprovacao && (sit === 'aprovado' || sit === 'concluido')) {
    const avisar = wa(`Olá! Acabei de aprovar o orçamento nº ${num}, no valor de R$ ${brl(totalDoOrcamento(r))}.`);
    return (
      <div className="cli-aprov ok" role="status">
        <span className="vis-ok-ic" aria-hidden="true">✓</span>
        <div>
          <h3>Orçamento aprovado</h3>
          <p>Aprovado por <b>{aprovacao.nome}</b> em {quando(aprovacao.em)}. Obrigado pela confiança: vamos falar com você para combinar o serviço.</p>
          {sit === 'aprovado' && avisar && <a className="btn" href={avisar} target="_blank" rel="noopener">Avisar pelo WhatsApp</a>}
        </div>
      </div>
    );
  }
  if (sit === 'rascunho') {
    // ainda não liberado para aprovar pelo link: continua o aviso pelo WhatsApp
    return wa(msgAprovar) ? <a className="btn primary cli-aprovar" href={wa(msgAprovar)} target="_blank" rel="noopener">Aprovar orçamento pelo WhatsApp</a> : null;
  }
  if (sit !== 'aguardando') return null; // concluído: nada a aprovar
  return (
    <form className="cli-aprov" onSubmit={aprovar} noValidate>
      <h3>Aprovar o orçamento</h3>
      <p>Confira os itens acima. Para aprovar, digite o seu nome e confirme: a aprovação chega na hora para a gente.</p>
      {opcs.length > 0 && (
        <fieldset className="cli-opc">
          <legend>Quer incluir algum opcional?</legend>
          {opcs.map((o) => (
            <label key={o.i} className={'cli-opc-item' + (marcados.includes(o.i) ? ' on' : '')}>
              <input type="checkbox" checked={marcados.includes(o.i)} onChange={(e) => marcar(o.i, e.target.checked)} />
              <span>{o.desc}</span>
              <b>+ R$ {brl(o.valor)}</b>
            </label>
          ))}
          <div className="cli-opc-tot"><span>Total {marcados.length ? 'com os opcionais' : 'do orçamento'}</span><b>R$ {brl(totalComOpc)}</b></div>
        </fieldset>
      )}
      <label>Seu nome completo
        <input value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" maxLength={120} />
      </label>
      <div className="cli-aprov-assin">
        <span>Sua assinatura <small>(opcional)</small></span>
        <AssinaturaPad onChange={setImg} altura={150} />
      </div>
      <label className="prop-check">
        <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} />
        <span>Li e aprovo o orçamento nº {num}{r.cliente ? `, em nome de ${r.cliente}` : ''}, no valor de <b>R$ {brl(totalComOpc)}</b>{marcados.length ? `, com ${marcados.length === 1 ? '1 opcional' : `${marcados.length} opcionais`}` : ''}{pctSinal(r) ? `, com sinal de ${pctSinal(r)}% para começar` : ''}.</span>
      </label>
      {erro && <p className="estado erro" role="alert">{erro}</p>}
      <button type="submit" className="btn primary cli-aprovar" disabled={enviando}>{enviando ? 'Enviando…' : 'Aprovar orçamento'}</button>
    </form>
  );
}

// Pagar online (Asaas): PIX, cartão ou boleto, com baixa automática. O banco pede o CPF ou CNPJ de quem paga.
function PagarOnline({ token, qual, valor }) {
  const [doc, setDoc] = useState('');
  const [estado, setEstado] = useState({ ocupado: false, erro: '' });
  async function pagar(e) {
    e.preventDefault();
    setEstado({ ocupado: true, erro: '' });
    try {
      const res = await fetch('/api/orcamento/cobrar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, qual, documento: doc }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.url) throw new Error(j.erro || 'Não deu para abrir o pagamento.');
      window.location.href = j.url;
    } catch (err) {
      setEstado({ ocupado: false, erro: err.message });
    }
  }
  return (
    <form className="cli-online" onSubmit={pagar} noValidate>
      <b>Pagar online: R$ {brl(valor)}</b>
      <span>PIX, cartão de crédito ou boleto. A confirmação chega para a gente na hora.</span>
      <label>CPF ou CNPJ de quem paga
        <input type="text" inputMode="numeric" autoComplete="off" value={doc} onChange={(e) => setDoc(e.target.value.replace(/[^\d./-]/g, '').slice(0, 18))} placeholder="000.000.000-00" />
      </label>
      {estado.erro && <p className="estado erro" role="alert">{estado.erro}</p>}
      <button type="submit" className="btn primary" disabled={estado.ocupado || doc.replace(/\D/g, '').length < 11}>{estado.ocupado ? 'Abrindo…' : 'Ir para o pagamento'}</button>
    </form>
  );
}

// Em que pé está o serviço: o cliente vê sem precisar perguntar
const ETAPAS_CLI = ['Orçamento', 'Aprovado', 'Serviço feito', 'Pago'];
function Andamento({ situacao, pago }) {
  if (!situacao) return null;
  const at = pago ? 4 : situacao === 'concluido' ? 2 : situacao === 'aprovado' ? 1 : 0;
  return (
    <ol className="cli-etapas" aria-label="Andamento do serviço">
      {ETAPAS_CLI.map((t, i) => (
        <li key={t} className={i < at ? 'feita' : i === at ? 'atual' : ''} aria-current={i === at ? 'step' : undefined}>
          <span className="cli-etapa-bola" aria-hidden="true">{i < at ? '✓' : i + 1}</span>
          <span>{t}</span>
        </li>
      ))}
    </ol>
  );
}

// Garantia, próxima manutenção e avaliação: o que o cliente usa depois do serviço
function DepoisDoServico({ r, situacao, num, wa, e }) {
  if (situacao !== 'concluido') return null;
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  const ga = r.garantiaAte;
  const vale = ga && ga >= hoje;
  const me = r.manutencaoEm;
  const mesAno = me ? new Date(`${me}T12:00:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) : '';
  const aval = linkSeguro(e.avaliacao);
  if (!ga && !me && !aval) return null;
  const titulo = tituloDe(r) || 'equipamento';
  return (
    <section id="depois" className="cli-sec cli-depois">
      <h2><span className="mk" />Depois do serviço</h2>
      <div className="cli-depois-grade">
        {ga && (
          <div className={'cli-depois-card' + (vale ? ' ok' : '')}>
            <span className="cli-depois-ic" aria-hidden="true">{vale ? '✓' : '!'}</span>
            <div>
              <b>{vale ? `Garantia válida até ${fdate(ga)}` : `Garantia encerrada em ${fdate(ga)}`}</b>
              <p>{vale ? 'Se algo não estiver certo, fale com a gente e informe o número da ordem.' : 'Precisa de ajuda de novo? Chame a gente que avaliamos.'}</p>
              {wa('x') && <a className="btn" href={wa(vale ? `Olá! Quero acionar a garantia da ordem nº ${num} (${titulo}).` : `Olá! Preciso de ajuda de novo com o ${titulo} (ordem nº ${num}).`)} target="_blank" rel="noopener">{vale ? 'Acionar a garantia' : 'Chamar no WhatsApp'}</a>}
            </div>
          </div>
        )}
        {me && (
          <div className="cli-depois-card">
            <span className="cli-depois-ic" aria-hidden="true">↻</span>
            <div>
              <b>Próxima manutenção: {mesAno}</b>
              <p>A manutenção em dia evita defeitos maiores e aumenta a vida útil.</p>
              {wa('x') && <a className="btn" href={wa(`Olá! Quero agendar a manutenção do ${titulo} (ordem nº ${num}).`)} target="_blank" rel="noopener">Agendar manutenção</a>}
            </div>
          </div>
        )}
        {aval && (
          <div className="cli-depois-card estrela">
            <span className="cli-depois-ic" aria-hidden="true">★</span>
            <div>
              <b>Gostou do atendimento?</b>
              <p>Sua avaliação no Google leva um minuto e ajuda muito a {e.nome} a ser encontrada.</p>
              <a className="btn primary" href={aval} target="_blank" rel="noopener noreferrer">Avaliar no Google</a>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

// Aditivo: valor a mais lançado depois da aprovação. O cliente vê os itens, o motivo e confirma.
function Aditivos({ r, token, num, wa, onMudou }) {
  const lista = (r.aditivos || []).filter((a) => a.status !== 'cancelado');
  const pend = lista.find((a) => a.status === 'pendente');
  const [nome, setNome] = useState('');
  const [aceite, setAceite] = useState(false);
  const [obs, setObs] = useState('');
  const [recusar, setRecusar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const quando = (iso) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  if (!lista.length) return null;
  const base = totalOriginal(r);
  const aceitos = lista.filter((a) => a.status === 'aceito').reduce((s, a) => s + subtotalAditivo(a), 0);

  async function responder(acao) {
    setErro('');
    if (nome.trim().length < 3) { setErro('Digite o seu nome completo.'); return; }
    if (acao === 'aceitar' && !aceite) { setErro('Marque a confirmação para aceitar o aditivo.'); return; }
    setEnviando(true);
    try {
      const res = await fetch('/api/orcamento/aditivo', {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token, id: pend.id, acao, nome, ...(obs.trim() ? { obs } : {}) }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.erro || 'Não foi possível enviar.');
      setRecusar(false);
      onMudou?.(j.aditivos);
    } catch (e) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  const Itens = ({ a }) => (
    <table className="cli-adit-tab">
      <tbody>
        {a.itens.map(([d, v], i) => <tr key={i}><td>{d}</td><td>R$ {brl(v)}</td></tr>)}
        <tr className="tot"><td>Valor do aditivo</td><td>R$ {brl(subtotalAditivo(a))}</td></tr>
      </tbody>
    </table>
  );

  return (
    <section id="aditivo" className={'cli-sec cli-adit' + (pend ? ' pend' : '')}>
      <h2><span className="mk" />{pend ? 'Aditivo para sua confirmação' : 'Aditivos ao orçamento'}</h2>
      {pend && (
        <div className="cli-aprov cli-adit-box">
          <p>Durante o serviço surgiu um valor a mais, além do orçamento aprovado. Ele <b>só entra na conta se você confirmar</b>.</p>
          <Itens a={pend} />
          {pend.motivo && (
            <div className="cli-adit-motivo">
              <b>Por que este adicional</b>
              {pend.motivo.split('\n').filter((l) => l.trim()).map((l, i) => <p key={i}>{l}</p>)}
            </div>
          )}
          <dl className="cli-adit-conta">
            <div><dt>Orçamento aprovado</dt><dd>R$ {brl(base)}</dd></div>
            {aceitos > 0 && <div><dt>Aditivos já confirmados</dt><dd>R$ {brl(aceitos)}</dd></div>}
            <div><dt>Este aditivo</dt><dd>+ R$ {brl(subtotalAditivo(pend))}</dd></div>
            <div className="novo"><dt>Novo total</dt><dd>R$ {brl(base + aceitos + subtotalAditivo(pend))}</dd></div>
          </dl>
          <label>Seu nome completo
            <input value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" maxLength={120} />
          </label>
          {!recusar ? (
            <>
              <label className="prop-check">
                <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} />
                <span>Li e confirmo o aditivo de <b>R$ {brl(subtotalAditivo(pend))}</b> à ordem nº {num}{r.cliente ? `, em nome de ${r.cliente}` : ''}. O total passa a ser <b>R$ {brl(base + aceitos + subtotalAditivo(pend))}</b>.</span>
              </label>
              {erro && <p className="estado erro" role="alert">{erro}</p>}
              <button type="button" className="btn primary cli-aprovar" disabled={enviando} onClick={() => responder('aceitar')}>
                {enviando ? 'Enviando…' : 'Confirmar aditivo'}
              </button>
              <div className="cli-adit-outros">
                {wa(`Olá! Tenho uma dúvida sobre o aditivo da ordem nº ${num}.`) && (
                  <a className="btn ghost" href={wa(`Olá! Tenho uma dúvida sobre o aditivo da ordem nº ${num}.`)} target="_blank" rel="noopener">Tirar dúvida</a>
                )}
                <button type="button" className="btn ghost" onClick={() => { setRecusar(true); setErro(''); }}>Não concordo</button>
              </div>
            </>
          ) : (
            <>
              <label>Conte o motivo <small>(opcional)</small>
                <textarea rows={3} value={obs} maxLength={1000} onChange={(e) => setObs(e.target.value)} />
              </label>
              {erro && <p className="estado erro" role="alert">{erro}</p>}
              <div className="cli-adit-outros">
                <button type="button" className="btn" disabled={enviando} onClick={() => responder('recusar')}>{enviando ? 'Enviando…' : 'Recusar aditivo'}</button>
                <button type="button" className="btn ghost" onClick={() => setRecusar(false)}>Voltar</button>
              </div>
            </>
          )}
        </div>
      )}
      {lista.filter((a) => a.status !== 'pendente').map((a) => (
        <div key={a.id} className={'cli-adit-hist ' + a.status}>
          <p>
            <b>{a.status === 'aceito' ? 'Aditivo confirmado' : 'Aditivo recusado'}</b>
            {a.resposta && <> por {a.resposta.nome} em {quando(a.resposta.em)}</>}
          </p>
          <Itens a={a} />
          {a.motivo && <p className="hint">Motivo: {a.motivo}</p>}
        </div>
      ))}
    </section>
  );
}

export default function ClientePagina({ r: inicial, token, situacao, pago = false, online = false }) {
  // depois de aprovar, a folha mostra a aprovação e a assinatura sem recarregar
  const [r, setR] = useState(inicial);
  const e = useEmpresa();
  // o WhatsApp da empresa recebe as aprovações e dúvidas dos clientes
  const qr = useQR(e.zap, e.site);
  const temPix = !!String(e.pixChave || '').trim();
  const total = totalDoOrcamento(r);
  // PIX completo só depois da aprovação: antes, o valor ainda pode mudar
  const esperaAprovar = situacao === 'aguardando' && !r.aprovacao;
  // só links https (o servidor já filtra; aqui é a segunda barreira)
  const videos = (r.videos || [])
    .map((v) => ({ ...v, url: v.tipo === 'foto' ? fotoSegura(v.url) : linkSeguro(v.url) }))
    .filter((v) => v.url);
  // nota fiscal: arquivo no Vercel Blob (força o download) ou link da prefeitura/emissor
  const nfUrl = linkSeguro(r.notaFiscal?.url);
  const nfBaixar = nfUrl && r.notaFiscal?.tipo === 'arquivo' ? `${nfUrl}${nfUrl.includes('?') ? '&' : '?'}download=1` : nfUrl;
  const vDiag = videos.filter((v) => v.fase !== 'servico' && v.fase !== 'sugestao');
  const vServ = videos.filter((v) => v.fase === 'servico');
  const vSug = videos.filter((v) => v.fase === 'sugestao');
  const num = numero(r);
  const soOrc = r.tipo === 'orcamento';
  const serv = r.categoria === 'servico';
  const partes = [
    !soOrc && (serv ? 'a ordem de serviço' : 'o diagnóstico'),
    videos.length > 0 && 'as fotos e vídeos',
    nfUrl && 'a nota fiscal',
    'o orçamento',
  ].filter(Boolean);

  const msgAprovar = `Olá! Aprovo o orçamento nº ${num} (${tituloDe(r) || 'equipamento'}), no valor de R$ ${brl(totalOriginal(r))}.`;
  const aditPend = (r.aditivos || []).find((a) => a.status === 'pendente');
  const temAditivos = (r.aditivos || []).some((a) => a.status !== 'cancelado');
  const msgDuvida = `Olá! Tenho uma dúvida sobre ${serv ? 'a ordem de serviço' : 'o laudo'}/orçamento nº ${num}.`;
  const wa = (t) => linkZap(e, t);
  const zapRodape = zapVisivel(e);

  useEffect(() => {
    window.addEventListener('beforeprint', ajustarFolhas);
    return () => window.removeEventListener('beforeprint', ajustarFolhas);
  }, []);

  return (
    <div className="cli-pagina">
      <header className="cli-topo">
        <div className="cli-topo-in">
          <MarcaEmpresa escuro altura={32} />
          {e.slogan && <span className="cli-assin">{e.slogan}</span>}
        </div>
      </header>

      <main className="cli-main">
        <section className="cli-hero">
          <h1>Olá{r.cliente ? `, ${nomeParaSaudar(r.cliente)}` : ''}!</h1>
          <p className="cli-num">{soOrc ? 'Orçamento' : serv ? 'Ordem de serviço e orçamento' : 'Laudo e orçamento'} nº <b>{num}</b></p>
          <p className="cli-sub">
            Aqui {partes.length > 1 ? 'estão' : 'está'} {juntar(partes)} {serv ? <>do serviço <b>{tituloDe(r)}</b>, de</> : <>do seu <b>{r.equip || 'equipamento'}</b>,{soOrc ? ' de' : ' inspecionado em'}</>} {fdate(r.data)}.
          </p>
          <Andamento situacao={situacao} pago={pago} />
          <div className="cli-acoes">
            {esperaAprovar && <a className="btn primary" href="#orcamento">Ver o orçamento e aprovar</a>}
            <a className="btn" href={`/c/${token}/imprimir`} target="_blank" rel="noopener">Baixar PDF</a>
            {nfUrl && (
              <a className="btn" href={nfBaixar} target="_blank" rel="noopener noreferrer">Baixar nota fiscal</a>
            )}
            {wa(msgDuvida) && (
              <a className="btn" href={wa(msgDuvida)} target="_blank" rel="noopener">Tirar uma dúvida</a>
            )}
          </div>

          {aditPend && (
            <a className="cli-adit-aviso" href="#aditivo">
              <b>Aditivo esperando a sua confirmação</b>
              <span>+ R$ {brl(subtotalAditivo(aditPend))} · toque para ver o motivo e confirmar</span>
            </a>
          )}

          <nav className="cli-ancoras" aria-label="Ir para">
            {vDiag.length > 0 && <a href="#videos-diagnostico">Fotos e vídeos do diagnóstico</a>}
            {!soOrc && <a href="#laudo">{serv ? 'Ordem de serviço' : 'Laudo técnico'}</a>}
            <a href="#orcamento">Orçamento</a>
            {temAditivos && <a href="#aditivo" className={aditPend ? 'alerta' : ''}>Aditivo</a>}
            {vServ.length > 0 && <a href="#videos-servico">Serviço realizado</a>}
            {vSug.length > 0 && <a href="#sugestoes" className="alerta">Sugestões de melhoria</a>}
            {(temPix || online) && <a href="#pagamento">Pagamento</a>}
            {nfUrl && <a href="#nota-fiscal">Nota fiscal</a>}
            {situacao === 'concluido' && (r.garantiaAte || r.manutencaoEm || linkSeguro(e.avaliacao)) && <a href="#depois">{r.garantiaAte ? 'Garantia' : 'Depois do serviço'}</a>}
          </nav>
        </section>

        {vDiag.length > 0 && (
          <section id="videos-diagnostico" className="cli-sec">
            <h2><span className="mk" />Fotos e vídeos do diagnóstico</h2>
            <Videos lista={vDiag} />
          </section>
        )}

        {!soOrc && (
          <section id="laudo" className="cli-sec folha-L">
            <h2><span className="mk" />{serv ? 'Ordem de serviço' : 'Laudo técnico'}</h2>
            <div className="so-folha"><Escala><Laudo r={r} qr={qr} /></Escala></div>
            <div className="so-celular-doc"><LaudoCelular r={r} /></div>
          </section>
        )}

        <section id="orcamento" className="cli-sec folha-O">
          <h2><span className="mk" />Orçamento</h2>
          <div className="so-folha"><Escala><Orcamento r={r} qr={qr} /></Escala></div>
          <div className="so-celular-doc"><OrcamentoCelular r={r} /></div>
          {situacao ? (
            <AprovarOrcamento r={r} token={token} situacao={situacao} num={num} total={totalOriginal(r)} wa={wa} msgAprovar={msgAprovar}
              onAprovado={(j) => setR((x) => ({ ...x, aprovacao: j.aprovacao, opcEscolha: j.opcEscolha || [], assinatura: j.assinatura || x.assinatura }))} />
          ) : wa(msgAprovar) && (
            <a className="btn primary cli-aprovar" href={wa(msgAprovar)} target="_blank" rel="noopener">
              Aprovar orçamento pelo WhatsApp
            </a>
          )}
        </section>

        <Aditivos r={r} token={token} num={num} wa={wa} onMudou={(aditivos) => setR((x) => ({ ...x, aditivos }))} />

        {(temPix || online) && (
          <section id="pagamento" className="cli-sec">
            <h2><span className="mk" />Pagamento</h2>
            <p className="cli-pix-dica">
              {total > 0
                ? 'Depois de aprovar, pague pelo app do banco: leia o QR Code ou use o PIX copia e cola, que já vem com o valor. Confira o nome do favorecido e envie o comprovante pelo WhatsApp.'
                : 'Depois de aprovar, pague por PIX com a chave abaixo. Confira o nome do favorecido no app do banco e envie o comprovante pelo WhatsApp.'}
            </p>
            {esperaAprovar ? (
              <p className="cli-pix-espera">{pctSinal(r) ? `Combinamos um sinal de ${pctSinal(r)}% (R$ ${brl(valorSinal(r))}) para começar o serviço. O código PIX do sinal aparece aqui depois que você aprovar.` : 'O código PIX aparece aqui depois que você aprovar o orçamento.'}</p>
            ) : pago ? (
              <p className="cli-pix-espera ok">Pagamento recebido. Obrigado!</p>
            ) : pctSinal(r) > 0 && !r.sinalPago?.em ? (
              <>
                <div className="cli-sinal"><b>Sinal para começar o serviço: R$ {brl(valorSinal(r))}</b><span>{pctSinal(r)}% do total de R$ {brl(total)}. O restante, R$ {brl(Math.max(0, total - valorSinal(r)))}, fica para o fim do serviço.</span></div>
                {online && situacao === 'aprovado' && valorSinal(r) >= 5 && <><PagarOnline token={token} qual="sinal" valor={valorSinal(r)} />{temPix && <p className="cli-online-ou">ou pague pelo PIX da chave abaixo e mande o comprovante</p>}</>}
                {temPix && <Pix total={valorSinal(r)} e={e} num={`${num}-SINAL`} />}
              </>
            ) : (
              <>
                {r.sinalPago?.em && <p className="cli-pix-dica"><b>Sinal de R$ {brl(r.sinalPago.valor)} recebido.</b> Abaixo está o valor que falta.</p>}
                {aditPend && <p className="cli-pix-dica"><b>Atenção:</b> há um aditivo esperando a sua confirmação. O valor abaixo ainda não inclui ele.</p>}
                {online && ['aprovado', 'concluido'].includes(situacao) && restante(r) >= 5 && <><PagarOnline token={token} qual="total" valor={restante(r)} />{temPix && <p className="cli-online-ou">ou pague pelo PIX da chave abaixo e mande o comprovante</p>}</>}
                {temPix && <Pix total={restante(r)} e={e} num={num} />}
              </>
            )}
          </section>
        )}
        {vServ.length > 0 && (
          <section id="videos-servico" className="cli-sec">
            <h2><span className="mk" />Fotos e vídeos do serviço realizado</h2>
            <Videos lista={vServ} />
          </section>
        )}
        {vSug.length > 0 && (
          <section id="sugestoes" className="cli-sec cli-sugestoes">
            <h2><span className="mk" />Sugestões e recomendações de melhoria</h2>
            <p className="cli-sug-dica">Pontos que encontramos durante o serviço e que recomendamos melhorar.</p>
            <Videos lista={vSug} />
          </section>
        )}
        <DepoisDoServico r={r} situacao={situacao} num={num} wa={wa} e={e} />
        {nfUrl && (
          <section id="nota-fiscal" className="cli-sec">
            <h2><span className="mk" />Nota fiscal</h2>
            <a className="cli-nf" href={nfBaixar} target="_blank" rel="noopener noreferrer">
              <span className="cli-nf-ic" aria-hidden="true">NF</span>
              <span><b>{r.notaFiscal?.nome || 'Nota fiscal do serviço'}</b><small>Toque para baixar</small></span>
            </a>
          </section>
        )}
      </main>

      <footer className="cli-rodape">
        <MarcaEmpresa escuro altura={26} />
        <p>
          {e.site && <span>{e.site}</span>}
          {zapRodape && <span>WhatsApp {zapRodape}</span>}
        </p>
        <CreditoSistema />
      </footer>
    </div>
  );
}
