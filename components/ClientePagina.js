'use client';
import { useEffect, useState } from 'react';
import { Laudo, Orcamento, Escala, useQR } from './Documento';
import { MarcaEmpresa, useEmpresa } from './Empresa';
import { CreditoSistema } from './Credito';
import { ajustarFolhas } from '@/lib/impressao';
import { brl, fdate, numero, tituloDe, totalDoOrcamento, nomeParaSaudar } from '@/lib/format';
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
  const quando = (iso) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

  async function aprovar(ev) {
    ev.preventDefault();
    setErro('');
    if (nome.trim().length < 3) { setErro('Digite o seu nome completo.'); return; }
    if (!aceite) { setErro('Marque a confirmação para aprovar.'); return; }
    setEnviando(true);
    try {
      const res = await fetch('/api/orcamento/aprovar', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token, nome, ...(img ? { assinatura: img } : {}) }),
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
    const avisar = wa(`Olá! Acabei de aprovar o orçamento nº ${num}, no valor de R$ ${brl(total)}.`);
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
      <label>Seu nome completo
        <input value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" maxLength={120} />
      </label>
      <div className="cli-aprov-assin">
        <span>Sua assinatura <small>(opcional)</small></span>
        <AssinaturaPad onChange={setImg} altura={150} />
      </div>
      <label className="prop-check">
        <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} />
        <span>Li e aprovo o orçamento nº {num}{r.cliente ? `, em nome de ${r.cliente}` : ''}, no valor de <b>R$ {brl(total)}</b>.</span>
      </label>
      {erro && <p className="estado erro" role="alert">{erro}</p>}
      <button type="submit" className="btn primary cli-aprovar" disabled={enviando}>{enviando ? 'Enviando…' : 'Aprovar orçamento'}</button>
    </form>
  );
}

export default function ClientePagina({ r: inicial, token, situacao }) {
  // depois de aprovar, a folha mostra a aprovação e a assinatura sem recarregar
  const [r, setR] = useState(inicial);
  const e = useEmpresa();
  // o WhatsApp da empresa recebe as aprovações e dúvidas dos clientes
  const qr = useQR(e.zap, e.site);
  const temPix = !!String(e.pixChave || '').trim();
  const total = totalDoOrcamento(r);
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

  const msgAprovar = `Olá! Aprovo o orçamento nº ${num} (${tituloDe(r) || 'equipamento'}), no valor de R$ ${brl(total)}.`;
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
          <div className="cli-acoes">
            <a className="btn" href={`/c/${token}/imprimir`} target="_blank" rel="noopener">Baixar PDF</a>
            {nfUrl && (
              <a className="btn" href={nfBaixar} target="_blank" rel="noopener noreferrer">Baixar nota fiscal</a>
            )}
            {wa(msgDuvida) && (
              <a className="btn" href={wa(msgDuvida)} target="_blank" rel="noopener">Tirar uma dúvida</a>
            )}
          </div>

          <nav className="cli-ancoras" aria-label="Ir para">
            {vDiag.length > 0 && <a href="#videos-diagnostico">Fotos e vídeos do diagnóstico</a>}
            {!soOrc && <a href="#laudo">{serv ? 'Ordem de serviço' : 'Laudo técnico'}</a>}
            <a href="#orcamento">Orçamento</a>
            {vServ.length > 0 && <a href="#videos-servico">Serviço realizado</a>}
            {vSug.length > 0 && <a href="#sugestoes" className="alerta">Sugestões de melhoria</a>}
            {temPix && <a href="#pagamento">Pagamento (PIX)</a>}
            {nfUrl && <a href="#nota-fiscal">Nota fiscal</a>}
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
            <Escala><Laudo r={r} qr={qr} /></Escala>
          </section>
        )}

        <section id="orcamento" className="cli-sec folha-O">
          <h2><span className="mk" />Orçamento</h2>
          <Escala><Orcamento r={r} qr={qr} /></Escala>
          {situacao ? (
            <AprovarOrcamento r={r} token={token} situacao={situacao} num={num} total={total} wa={wa} msgAprovar={msgAprovar}
              onAprovado={(j) => setR((x) => ({ ...x, aprovacao: j.aprovacao, assinatura: j.assinatura || x.assinatura }))} />
          ) : wa(msgAprovar) && (
            <a className="btn primary cli-aprovar" href={wa(msgAprovar)} target="_blank" rel="noopener">
              Aprovar orçamento pelo WhatsApp
            </a>
          )}
        </section>

        {temPix && (
          <section id="pagamento" className="cli-sec">
            <h2><span className="mk" />Pagamento</h2>
            <p className="cli-pix-dica">
              {total > 0
                ? 'Depois de aprovar, pague pelo app do banco: leia o QR Code ou use o PIX copia e cola, que já vem com o valor. Confira o nome do favorecido e envie o comprovante pelo WhatsApp.'
                : 'Depois de aprovar, pague por PIX com a chave abaixo. Confira o nome do favorecido no app do banco e envie o comprovante pelo WhatsApp.'}
            </p>
            <Pix total={total} e={e} num={num} />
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
