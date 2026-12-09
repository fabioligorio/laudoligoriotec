'use client';
import { useEffect, useRef, useState } from 'react';

// Quadro para assinar com o dedo (celular) ou o mouse.
// Devolve um PNG recortado só na área do traço (pequeno, para guardar junto com a ordem), ou null se estiver vazio.
export default function AssinaturaPad({ onChange, rotulo = 'Assine aqui com o dedo', altura = 180 }) {
  const tela = useRef(null);
  const desenhando = useRef(false);
  const ultimo = useRef(null);
  const limites = useRef(null); // { x0, y0, x1, y1 } em pixels da tela
  const [vazio, setVazio] = useState(true);

  // ajusta a resolução ao tamanho real (nitidez em telas de alta densidade)
  useEffect(() => {
    const c = tela.current;
    const ajustar = () => {
      const r = c.getBoundingClientRect();
      const dpr = Math.max(1, window.devicePixelRatio || 1);
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      const ctx = c.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#0B0F0D';
      ctx.lineWidth = 2.4;
      limites.current = null;
      setVazio(true);
      onChange?.(null);
    };
    ajustar();
    // girar o celular muda o tamanho: o quadro recomeça vazio
    let largura = c.getBoundingClientRect().width;
    const ro = new ResizeObserver(() => {
      const w = c.getBoundingClientRect().width;
      if (Math.abs(w - largura) > 2) { largura = w; ajustar(); }
    });
    ro.observe(c);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ponto = (e) => {
    const r = tela.current.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const marcar = ({ x, y }) => {
    const l = limites.current;
    limites.current = l
      ? { x0: Math.min(l.x0, x), y0: Math.min(l.y0, y), x1: Math.max(l.x1, x), y1: Math.max(l.y1, y) }
      : { x0: x, y0: y, x1: x, y1: y };
  };

  function inicio(e) {
    e.preventDefault();
    tela.current.setPointerCapture?.(e.pointerId);
    desenhando.current = true;
    const p = ponto(e);
    ultimo.current = p;
    marcar(p);
    const ctx = tela.current.getContext('2d');
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.2, 0, Math.PI * 2);
    ctx.fillStyle = '#0B0F0D';
    ctx.fill();
  }
  function mover(e) {
    if (!desenhando.current) return;
    e.preventDefault();
    const ctx = tela.current.getContext('2d');
    const p = ponto(e);
    const u = ultimo.current;
    ctx.beginPath();
    ctx.moveTo(u.x, u.y);
    // curva suave entre os pontos
    const mx = (u.x + p.x) / 2, my = (u.y + p.y) / 2;
    ctx.quadraticCurveTo(u.x, u.y, mx, my);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    ultimo.current = p;
    marcar(p);
  }
  function fim() {
    if (!desenhando.current) return;
    desenhando.current = false;
    setVazio(false);
    onChange?.(recortar());
  }

  // PNG só da área assinada, com no máximo 600×200 px
  function recortar() {
    const c = tela.current;
    const l = limites.current;
    if (!l) return null;
    const dpr = c.width / c.getBoundingClientRect().width;
    const folga = 6;
    const x = Math.max(0, (l.x0 - folga) * dpr), y = Math.max(0, (l.y0 - folga) * dpr);
    const w = Math.min(c.width - x, (l.x1 - l.x0 + folga * 2) * dpr);
    const h = Math.min(c.height - y, (l.y1 - l.y0 + folga * 2) * dpr);
    if (w < 4 || h < 4) return null;
    const escala = Math.min(1, 600 / w, 200 / h);
    const s = document.createElement('canvas');
    s.width = Math.max(1, Math.round(w * escala));
    s.height = Math.max(1, Math.round(h * escala));
    s.getContext('2d').drawImage(c, x, y, w, h, 0, 0, s.width, s.height);
    return s.toDataURL('image/png');
  }

  function limpar() {
    const c = tela.current;
    c.getContext('2d').clearRect(0, 0, c.width, c.height);
    limites.current = null;
    setVazio(true);
    onChange?.(null);
  }

  return (
    <div className="assin-pad">
      <div className="assin-quadro" style={{ height: altura }}>
        <canvas
          ref={tela}
          role="img"
          aria-label={vazio ? `${rotulo}: quadro vazio` : 'Assinatura feita'}
          onPointerDown={inicio}
          onPointerMove={mover}
          onPointerUp={fim}
          onPointerCancel={fim}
          onPointerLeave={fim}
        />
        <span className="assin-linha" aria-hidden="true" />
        {vazio && <span className="assin-dica" aria-hidden="true">{rotulo}</span>}
      </div>
      <button type="button" className="btn ghost assin-limpar" onClick={limpar} disabled={vazio}>Limpar e assinar de novo</button>
    </div>
  );
}
