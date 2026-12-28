'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import { MarcaEmpresa, useEmpresa } from './Empresa';
import { fdate } from '@/lib/format';
import { zapVisivel } from '@/lib/empresa';

const FORMATOS = {
  termica: { nome: 'Uma etiqueta (impressora de etiquetas 60 × 40 mm)', qtd: 1 },
  a4: { nome: 'Folha A4 com 10 etiquetas (papel adesivo)', qtd: 10 },
};

function Uma({ qr, num, titulo, serie, data, garantia }) {
  const e = useEmpresa();
  return (
    <div className="etq">
      <div className="etq-txt">
        <MarcaEmpresa altura={13} />
        <b className="etq-tit">{titulo || 'Equipamento'}</b>
        <span>OS nº {num}</span>
        {serie && <span>Série {serie}</span>}
        <span>Atendido em {fdate(data)}</span>
        {garantia && <span className="etq-gar">Garantia até {fdate(garantia)}</span>}
        {zapVisivel(e) && <span className="etq-zap">WhatsApp {zapVisivel(e)}</span>}
      </div>
      <div className="etq-qr">
        {qr ? <img src={qr} alt="QR Code do atendimento" /> : <span />}
        <small>Escaneie para ver o serviço e chamar o técnico</small>
      </div>
    </div>
  );
}

export default function Etiqueta({ id, token, ...dados }) {
  const [qr, setQr] = useState('');
  const [formato, setFormato] = useState('termica');
  useEffect(() => {
    if (!token) return;
    QRCode.toDataURL(`${window.location.origin}/c/${token}`, { width: 320, margin: 0, errorCorrectionLevel: 'M' }).then(setQr).catch(() => setQr(''));
  }, [token]);

  if (!token) {
    return (
      <main className="lista etq-pagina">
        <h2>Etiqueta do equipamento</h2>
        <p className="estado erro">O link do cliente desta ordem está desativado. A etiqueta leva o cliente a esse link.</p>
        <p><Link className="btn primary" href={`/r/${id}#cliente`}>Ativar o link na aba Cliente</Link></p>
      </main>
    );
  }
  const f = FORMATOS[formato];
  return (
    <main className={`etq-pagina etq-${formato}`}>
      <div className="etq-controles no-print">
        <Link href={`/r/${id}`} className="btn ghost">← Voltar para a ordem</Link>
        <h2>Etiqueta do equipamento</h2>
        <p className="hint">Cole no aparelho. O cliente escaneia com a câmera do celular e abre o atendimento: laudo, garantia, fotos e o botão para chamar você de novo.</p>
        <label>Formato
          <select value={formato} onChange={(e) => setFormato(e.target.value)}>
            {Object.entries(FORMATOS).map(([k, x]) => <option key={k} value={k}>{x.nome}</option>)}
          </select>
        </label>
        <button type="button" className="btn primary" onClick={() => window.print()} disabled={!qr}>Imprimir</button>
      </div>
      <div className="etq-folha">
        {Array.from({ length: f.qtd }, (_, i) => <Uma key={i} qr={qr} {...dados} />)}
      </div>
    </main>
  );
}
