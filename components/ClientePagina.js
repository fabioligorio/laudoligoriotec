'use client';
import { useEffect, useState } from 'react';
import { Laudo, Orcamento, Escala, useQR } from './Documento';
import { MarcaEmpresa, useEmpresa } from './Empresa';
import { CreditoSistema } from './Credito';
import { ajustarFolhas } from '@/lib/impressao';
import { brl, fdate, numero, tituloDe, totalDoOrcamento, nomeParaSaudar } from '@/lib/format';
import { linkZap, zapVisivel, pixParaCopiar } from '@/lib/empresa';
import { linkSeguro, fotoSegura } from '@/lib/seguranca';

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

// PIX da empresa (tela "Minha empresa")
function Pix({ total, e }) {
  const [copiado, setCopiado] = useState(false);
  const chave = pixParaCopiar(e);
  async function copiar() {
    try {
      await navigator.clipboard.writeText(chave);
    } catch {
      // navegadores antigos: copia por um campo escondido
      const t = document.createElement('textarea');
      t.value = chave;
      document.body.appendChild(t);
      t.select();
      try { document.execCommand('copy'); } catch {}
      t.remove();
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  }
  return (
    <div className="cli-pix">
      <span className="cli-pix-ic" aria-hidden="true">PIX</span>
      <div className="cli-pix-txt">
        <small>Chave PIX · {e.pixTipo}</small>
        <b>{e.pixChave}</b>
        <small>Favorecido: <strong>{e.razao || e.nome}</strong></small>
        {total > 0 && <small>Valor do orçamento: <strong>R$ {brl(total)}</strong></small>}
      </div>
      <button type="button" className="btn primary cli-pix-btn" onClick={copiar} aria-live="polite">
        {copiado ? 'Chave copiada' : 'Copiar chave'}
      </button>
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

export default function ClientePagina({ r, token }) {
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
          {wa(msgAprovar) && (
            <a className="btn primary cli-aprovar" href={wa(msgAprovar)} target="_blank" rel="noopener">
              Aprovar orçamento pelo WhatsApp
            </a>
          )}
        </section>

        {temPix && (
          <section id="pagamento" className="cli-sec">
            <h2><span className="mk" />Pagamento</h2>
            <p className="cli-pix-dica">Depois de aprovar, pague por PIX com a chave abaixo. Confira o nome do favorecido no app do banco e envie o comprovante pelo WhatsApp.</p>
            <Pix total={total} e={e} />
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
