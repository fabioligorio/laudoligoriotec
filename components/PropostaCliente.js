'use client';
import { useState } from 'react';
import PropostaDoc, { FolhasProposta } from './PropostaDoc';
import { MarcaEmpresa, useEmpresa } from './Empresa';
import { CreditoSistema } from './Credito';
import { linkZap, zapVisivel } from '@/lib/empresa';
import { brl, fdate } from '@/lib/format';
import { totalProposta, validaAte, vencida, numeroProposta } from '@/lib/propostas';

// 00.000.000/0000-00 ou 000.000.000-00
function mascaraDoc(v) {
  const d = v.replace(/\D/g, '').slice(0, 14);
  if (d.length <= 11) return d.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  return d.replace(/^(\d{2})(\d)/, '$1.$2').replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/\.(\d{3})(\d)/, '.$1/$2').replace(/(\d{4})(\d)/, '$1-$2');
}
const mascaraCpf = (v) => mascaraDoc(v.replace(/\D/g, '').slice(0, 11));

export default function PropostaCliente({ p: inicial, token }) {
  const [p, setP] = useState(inicial);
  const [nome, setNome] = useState('');
  const [aceite, setAceite] = useState(false);
  const [ct, setCt] = useState({ razao: inicial.cliente || '', documento: '', endereco: '', cpf: '' });
  const temContrato = !!String(inicial.contrato || '').trim();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const num = numeroProposta(p);
  const total = totalProposta(p);
  const venceu = vencida(p);
  const e = useEmpresa();
  const zap = (t) => linkZap(e, t);
  const assunto = `${p.titulo || 'proposta'}${p.cliente ? ` (${p.cliente})` : ''}`;

  async function aprovar(e) {
    e.preventDefault();
    setErro('');
    if (nome.trim().length < 3) { setErro('Digite o seu nome completo.'); return; }
    if (temContrato) {
      const dig = (v) => v.replace(/\D/g, '');
      if (ct.razao.trim().length < 3) { setErro('Informe a razão social ou o nome do contratante.'); return; }
      if (![11, 14].includes(dig(ct.documento).length)) { setErro('Informe o CNPJ (ou CPF) do contratante.'); return; }
      if (ct.endereco.trim().length < 8) { setErro('Informe o endereço completo.'); return; }
      if (dig(ct.cpf).length !== 11) { setErro('Informe o seu CPF.'); return; }
    }
    if (!aceite) { setErro(temContrato ? 'Marque a caixa confirmando que leu e aceita a proposta e o contrato.' : 'Marque a caixa confirmando que leu e aprova a proposta.'); return; }
    setEnviando(true);
    try {
      const res = await fetch('/api/proposta/aprovar', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ token, nome, ...(temContrato ? { contratante: ct } : {}) }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.erro || 'Não foi possível aprovar.');
      setP((x) => ({ ...x, status: 'aprovada', aprovacao: j.aprovacao }));
    } catch (err) {
      setErro(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="cli-pagina prop-pagina">
      <header className="cli-topo no-print">
        <div className="cli-topo-in">
          <MarcaEmpresa escuro altura={32} e={e} />
          {e.slogan && <span className="cli-assin">{e.slogan}</span>}
        </div>
      </header>

      <div className="prop-barra no-print">
        <div>
          <span className="marcador">Proposta nº {num}</span>
          <b>R$ {brl(total)}</b>
          {p.status === 'aprovada' ? <small className="ok">✓ Aprovada</small>
            : venceu ? <small className="venc">Validade encerrada em {fdate(validaAte(p))}</small>
            : validaAte(p) ? <small>Válida até {fdate(validaAte(p))}</small> : null}
        </div>
        <div className="prop-barra-acoes">
          <button type="button" className="btn" onClick={() => window.print()}>Baixar PDF</button>
          {temContrato && <a className="btn so-desktop" href="#contrato">Contrato</a>}
          {p.status !== 'aprovada' && !venceu && p.status !== 'recusada' && <a className="btn primary" href="#aprovar">{temContrato ? 'Aceitar' : 'Aprovar'}</a>}
        </div>
      </div>

      <main className="prop-main">
        <FolhasProposta><PropostaDoc p={p} /></FolhasProposta>

        <section id="aprovar" className="prop-acao no-print">
          {p.status === 'aprovada' ? (
            <div className="prop-ok">
              <span className="vis-ok-ic" aria-hidden="true">✓</span>
              <h2>{temContrato ? 'Proposta e contrato aceitos!' : 'Proposta aprovada!'}</h2>
              <p>
                {temContrato ? 'Aceitos' : 'Aprovada'} por <b>{p.aprovacao?.nome}</b> em {new Date(p.aprovacao?.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.
                {temContrato
                  ? ' Obrigado pela confiança. O trabalho começa após o pagamento da 1ª parcela, conforme o contrato; vamos falar com você para combinar o início.'
                  : ' Obrigado pela confiança. Vamos falar com você para combinar os próximos passos.'}
              </p>
              <div className="cli-acoes">
                <a className="btn primary" href={zap(temContrato ? `Olá! Acabei de aceitar a proposta nº ${num} e o contrato – ${assunto}.` : `Olá! Acabei de aprovar a proposta nº ${num} – ${assunto}.`)} target="_blank" rel="noopener">Avisar pelo WhatsApp</a>
                <button type="button" className="btn" onClick={() => window.print()}>{temContrato ? 'Baixar PDF com o contrato' : 'Baixar PDF aprovado'}</button>
              </div>
            </div>
          ) : venceu || p.status === 'recusada' ? (
            <div className="prop-ok">
              <h2>{venceu ? 'A validade desta proposta terminou' : 'Proposta encerrada'}</h2>
              <p>Fale com a gente para atualizar os valores e as condições.</p>
              <a className="btn primary" href={zap(`Olá! Gostaria de atualizar a proposta nº ${num} – ${assunto}.`)} target="_blank" rel="noopener">Falar no WhatsApp</a>
            </div>
          ) : (
            <form className="prop-form" onSubmit={aprovar} noValidate>
              <h2>{temContrato ? 'Aceitar a proposta e o contrato' : 'Aprovar a proposta'}</h2>
              <p>
                {temContrato
                  ? 'Confira a proposta e o contrato acima. Preencha os dados do contratante: eles entram no contrato, e o aceite vale como assinatura.'
                  : 'Confira os itens e as condições acima. Para aprovar, digite o seu nome e confirme.'}
              </p>
              {temContrato && (
                <>
                  <label>Razão social ou nome do contratante
                    <input value={ct.razao} onChange={(e) => setCt({ ...ct, razao: e.target.value })} autoComplete="organization" maxLength={160} />
                  </label>
                  <label>CNPJ (ou CPF, se for pessoa física)
                    <input inputMode="numeric" value={ct.documento} onChange={(e) => setCt({ ...ct, documento: mascaraDoc(e.target.value) })} placeholder="00.000.000/0000-00" />
                  </label>
                  <label>Endereço completo
                    <input value={ct.endereco} onChange={(e) => setCt({ ...ct, endereco: e.target.value })} autoComplete="street-address" maxLength={250} placeholder="Rua, número, bairro, cidade/UF" />
                  </label>
                </>
              )}
              <label>{temContrato ? 'Seu nome completo (responsável)' : 'Seu nome completo'}
                <input value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" maxLength={120} />
              </label>
              {temContrato && (
                <label>Seu CPF
                  <input inputMode="numeric" value={ct.cpf} onChange={(e) => setCt({ ...ct, cpf: mascaraCpf(e.target.value) })} placeholder="000.000.000-00" />
                </label>
              )}
              <label className="prop-check">
                <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} />
                {temContrato
                  ? <span>Li e aceito a proposta nº {num}, no valor de <b>R$ {brl(total)}</b>, e o <a href="#contrato">Contrato de Prestação de Serviços</a>, como representante do contratante.</span>
                  : <span>Li e aprovo a proposta nº {num}{p.cliente ? `, em nome de ${p.cliente}` : ''}, no valor de <b>R$ {brl(total)}</b>.</span>}
              </label>
              {erro && <p className="estado erro" role="alert">{erro}</p>}
              <button type="submit" className="btn primary vis-enviar" disabled={enviando}>{enviando ? 'Enviando…' : temContrato ? 'Aceitar proposta e contrato' : 'Aprovar proposta'}</button>
              <a className="btn" href={zap(`Olá! Tenho uma dúvida sobre a proposta nº ${num} – ${assunto}.`)} target="_blank" rel="noopener">Tirar uma dúvida no WhatsApp</a>
            </form>
          )}
        </section>
      </main>

      <footer className="cli-rodape no-print">
        <MarcaEmpresa escuro altura={26} e={e} />
        <p>
          {e.site && <span>{e.site}</span>}
          {zapVisivel(e) && <span>WhatsApp {zapVisivel(e)}</span>}
        </p>
        <CreditoSistema />
      </footer>
    </div>
  );
}
