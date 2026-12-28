'use client';
import { useEffect, useRef, useState } from 'react';

export function Texto({ id, rotulo, dica, valor, onChange, tipo = 'text', placeholder }) {
  return (
    <label htmlFor={id}>
      <span>{rotulo} {dica && <small>{dica}</small>}</span>
      <input
        id={id}
        type={tipo}
        step={tipo === 'number' ? '0.01' : undefined}
        min={tipo === 'number' ? '0' : undefined}
        value={valor ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(tipo === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)}
      />
    </label>
  );
}

// Ditado: o navegador transforma a fala em texto (Chrome, Edge e Safari; sem custo e sem enviar nada para nós)
const Reconhecedor = () => (typeof window === 'undefined' ? null : window.SpeechRecognition || window.webkitSpeechRecognition || null);

export function Area({ id, rotulo, dica, valor, onChange, linhas = 3, voz = true }) {
  const [pode, setPode] = useState(false);
  const [ouvindo, setOuvindo] = useState(false);
  const [aviso, setAviso] = useState('');
  const rec = useRef(null);
  const atual = useRef(valor);
  atual.current = valor;
  useEffect(() => { setPode(voz && !!Reconhecedor()); return () => rec.current?.abort?.(); }, [voz]);

  function ditar() {
    if (ouvindo) { rec.current?.stop(); return; }
    const SR = Reconhecedor();
    if (!SR) return;
    const r = new SR();
    r.lang = 'pt-BR';
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      let t = '';
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) t += e.results[i][0].transcript;
      const frase = t.trim();
      if (!frase) return;
      // cada trecho falado vira uma frase: maiúscula no começo e ponto no fim
      const f = frase.charAt(0).toUpperCase() + frase.slice(1) + (/[.!?:;]$/.test(frase) ? '' : '.');
      const base = String(atual.current ?? '');
      const novo = base + (base && !/\s$/.test(base) ? ' ' : '') + f;
      atual.current = novo;
      onChange(novo);
    };
    r.onerror = (e) => {
      setAviso(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Libere o microfone para ditar.' : e.error === 'no-speech' ? '' : 'Não deu para ouvir. Tente de novo.');
      setOuvindo(false);
    };
    r.onend = () => setOuvindo(false);
    rec.current = r;
    setAviso('');
    try { r.start(); setOuvindo(true); } catch { setOuvindo(false); }
  }

  return (
    <label htmlFor={id} className={pode ? 'com-voz' : undefined}>
      {(rotulo || dica) && <span>{rotulo} {dica && <small>{dica}</small>}</span>}
      <textarea id={id} rows={linhas} value={valor ?? ''} onChange={(e) => onChange(e.target.value)} />
      {pode && (
        <button type="button" className={'voz' + (ouvindo ? ' on' : '')} onClick={ditar} aria-pressed={ouvindo}
          aria-label={ouvindo ? 'Parar o ditado' : `Ditar${rotulo ? `: ${rotulo}` : ''}`} title={ouvindo ? 'Parar o ditado' : 'Ditar por voz'}>
          <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><rect x="5.5" y="1.5" width="5" height="8.5" rx="2.5" /><path d="M3 7.5a5 5 0 0 0 10 0M8 12.5v2" /></svg>
          <span>{ouvindo ? 'Ouvindo… toque para parar' : 'Ditar'}</span>
        </button>
      )}
      {aviso && <small className="voz-aviso" role="status">{aviso}</small>}
    </label>
  );
}

// Lista de pares [texto, texto|valor] com adicionar/remover
export function Linhas({ id, linhas, onChange, dinheiro, phA, phB, rotuloAdd, rapidos }) {
  const atual = linhas || [];
  const mudar = (i, j, v) => onChange(atual.map((l, k) => (k === i ? (j === 0 ? [v, l[1]] : [l[0], v]) : l)));
  return (
    <>
      <div className="linhas">
        {atual.map((l, i) => (
          <div className={'li' + (dinheiro ? ' money' : '')} key={i}>
            <input id={`${id}-a-${i}`} type="text" aria-label={phA} placeholder={phA} value={l[0] ?? ''} onChange={(e) => mudar(i, 0, e.target.value)} />
            <input
              id={`${id}-b-${i}`}
              type={dinheiro ? 'number' : 'text'}
              step={dinheiro ? '0.01' : undefined}
              min={dinheiro ? '0' : undefined}
              aria-label={phB}
              placeholder={phB}
              value={l[1] ?? ''}
              onChange={(e) => mudar(i, 1, dinheiro ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)}
            />
            {rapidos && (
              <span className="rapidos">
                {rapidos.map((t) => (
                  <button key={t} type="button" className={'rapido' + (l[1] === t ? ' on' : '')} aria-pressed={l[1] === t} onClick={() => mudar(i, 1, l[1] === t ? '' : t)} aria-label={`${t}: ${l[0] || 'linha ' + (i + 1)}`}>{t}</button>
                ))}
              </span>
            )}
            <button type="button" className="icon-btn" aria-label="Remover linha" onClick={() => onChange(atual.filter((_, k) => k !== i))}>×</button>
          </div>
        ))}
      </div>
      <button type="button" className="add" onClick={() => onChange([...atual, ['', '']])}>{rotuloAdd}</button>
    </>
  );
}

// Comprime a foto no navegador e envia para o servidor
// png: mantém a transparência (usado no logo da empresa)
export async function comprimir(arquivo, max = 1000, png = false) {
  const url = URL.createObjectURL(arquivo);
  try {
    const img = await new Promise((ok, erro) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = erro;
      im.src = url;
    });
    const sc = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * sc);
    c.height = Math.round(img.height * sc);
    const ctx = c.getContext('2d');
    // fundo branco: imagens PNG com transparência não ficam pretas no JPEG
    if (!png) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
    }
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((ok) => (png ? c.toBlob(ok, 'image/png') : c.toBlob(ok, 'image/jpeg', 0.85)));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function Foto({ id, src, onChange, bloqueado, rotulo = 'foto', max = 1000 }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  async function escolher(e) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setErro('');
    setEnviando(true);
    try {
      const blob = await comprimir(f, max);
      const fd = new FormData();
      fd.append('foto', blob, 'foto.jpg');
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.erro || `Falha no envio (erro ${res.status}).`);
      onChange(j.url);
    } catch (err) {
      setErro(err.message || 'Falha no envio.');
    } finally {
      setEnviando(false);
    }
  }
  return (
    <div className="ph" title={erro || undefined}>
      {src ? <img src={src} alt="" /> : <span>{enviando ? 'Enviando…' : erro ? 'Erro. Tente de novo' : `+ ${rotulo}`}</span>}
      {!bloqueado && <input id={id} type="file" accept="image/*" aria-label={`Escolher ${rotulo}`} onChange={escolher} disabled={enviando} />}
      {src && !bloqueado && (
        <button type="button" className="x" aria-label="Remover foto" onClick={() => onChange('')}>×</button>
      )}
    </div>
  );
}
