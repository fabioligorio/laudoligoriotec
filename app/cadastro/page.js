'use client';
import { useRef, useState } from 'react';
import { Logo } from '@/components/Marca';
import { RAMOS, ORDEM_RAMOS } from '@/lib/ramos';

const CAMPOS = ['empresa', 'ramo', 'nome', 'zap', 'email', 'senha', 'aceite'];

// (41) 99999-9999 enquanto digita
function mascara(v) {
  const d = String(v).replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export default function Cadastro() {
  const [verSenha, setVerSenha] = useState(false);
  const [f, setF] = useState({ empresa: '', ramo: '', nome: '', zap: '', email: '', senha: '', site: '', aceite: false });
  const [erro, setErro] = useState({ msg: '', campo: '' });
  const [enviando, setEnviando] = useState(false);
  const refs = useRef({});
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: k === 'zap' ? mascara(e.target.value) : e.target.value }));

  function falha(msg, campo) {
    setErro({ msg, campo });
    refs.current[campo]?.focus();
  }

  async function criar(e) {
    e.preventDefault();
    if (f.empresa.trim().length < 2) return falha('Informe o nome da sua empresa.', 'empresa');
    if (!f.ramo) return falha('Escolha o seu ramo: o sistema já começa com os textos e serviços dele.', 'ramo');
    if (f.nome.trim().length < 2) return falha('Informe o seu nome.', 'nome');
    if (f.zap.replace(/\D/g, '').length < 10) return falha('Informe o WhatsApp com DDD.', 'zap');
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return falha('Confira o e-mail: ele será o seu login.', 'email');
    if (f.senha.length < 8) return falha('A senha precisa ter pelo menos 8 caracteres.', 'senha');
    if (!f.aceite) return falha('Para criar a conta, aceite os Termos de uso e a Política de privacidade.', 'aceite');
    setErro({ msg: '', campo: '' });
    setEnviando(true);
    try {
      const res = await fetch('/api/cadastro', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...f, ind: (() => { try { return new URLSearchParams(window.location.search).get('ind') || localStorage.getItem('lt_ind') || ''; } catch { return ''; } })() }),
      });
      if (res.ok) {
        try { localStorage.removeItem('lt_ind'); } catch {}
        window.location.href = '/empresa?bemvindo=1';
        return;
      }
      const j = await res.json().catch(() => ({}));
      falha(j.erro || 'Não foi possível criar a conta.', CAMPOS.includes(j.campo) ? j.campo : '');
    } catch {
      falha('Sem conexão. Confira a internet e tente de novo.', '');
    }
    setEnviando(false);
  }

  const campo = (k, rotulo, props = {}) => (
    <>
      <label htmlFor={`cad-${k}`}>{rotulo}</label>
      <input
        ref={(el) => { refs.current[k] = el; }} id={`cad-${k}`} value={f[k]} onChange={set(k)}
        aria-invalid={erro.campo === k ? 'true' : undefined}
        aria-describedby={erro.campo === k ? 'erro-cad' : props['aria-describedby']}
        {...props}
      />
    </>
  );

  return (
    <main className="cadastro">
      <div className="cad-topo">
        <Logo escuro altura={30} />
        <span>Já tem conta? <a href="/login#email">Entrar</a></span>
      </div>
      <form onSubmit={criar} className="ent-form" noValidate>
        <h1>Criar conta grátis</h1>
        <p className="ent-form-sub">14 dias para testar tudo, sem cartão de crédito.</p>

        {campo('empresa', 'Nome da empresa', { autoComplete: 'organization', 'aria-describedby': 'dica-empresa' })}
        <p className="dica" id="dica-empresa">Como o seu cliente conhece você. Sai nas ordens e orçamentos.</p>
        <label htmlFor="cad-ramo">Seu ramo</label>
        <select
          ref={(el) => { refs.current.ramo = el; }} id="cad-ramo" value={f.ramo} onChange={set('ramo')}
          aria-invalid={erro.campo === 'ramo' ? 'true' : undefined} aria-describedby={erro.campo === 'ramo' ? 'erro-cad' : 'dica-ramo'}
        >
          <option value="" disabled>Escolha…</option>
          {ORDEM_RAMOS.map((k) => <option key={k} value={k}>{RAMOS[k].nome} · {RAMOS[k].desc}</option>)}
        </select>
        <p className="dica" id="dica-ramo">O sistema já começa com os textos do laudo e uma lista de serviços e peças do seu ramo. Dá para mudar tudo depois.</p>
        <div className="cad-par">
          <div>{campo('nome', 'Seu nome', { autoComplete: 'name' })}</div>
          <div>{campo('zap', 'WhatsApp', { type: 'tel', inputMode: 'tel', autoComplete: 'tel-national', placeholder: '(00) 00000-0000' })}</div>
        </div>
        {campo('email', 'E-mail', { type: 'email', inputMode: 'email', autoComplete: 'email', 'aria-describedby': 'dica-email' })}
        <p className="dica" id="dica-email">É com ele que você entra no sistema.</p>
        {campo('senha', 'Senha', { type: verSenha ? 'text' : 'password', autoComplete: 'new-password', 'aria-describedby': 'dica-senha' })}
        <p className="dica cad-senha-dica" id="dica-senha">
          Pelo menos 8 caracteres.
          <button type="button" className="cad-ver" onClick={() => setVerSenha((v) => !v)} aria-pressed={verSenha}>{verSenha ? 'Esconder senha' : 'Mostrar senha'}</button>
        </p>

        <div className="cad-robo" aria-hidden="true">
          <label htmlFor="cad-site">Deixe em branco</label>
          <input id="cad-site" tabIndex={-1} autoComplete="off" value={f.site} onChange={set('site')} />
        </div>

        <label className="cad-aceite" htmlFor="cad-aceite">
          <input
            ref={(el) => { refs.current.aceite = el; }} id="cad-aceite" type="checkbox" checked={f.aceite}
            onChange={(e) => setF((x) => ({ ...x, aceite: e.target.checked }))}
            aria-invalid={erro.campo === 'aceite' ? 'true' : undefined} aria-describedby={erro.campo === 'aceite' ? 'erro-cad' : undefined}
          />
          <span>
            Li e aceito os <a href="/termos" target="_blank" rel="noopener">Termos de uso</a> e a{' '}
            <a href="/privacidade" target="_blank" rel="noopener">Política de privacidade</a>.
          </span>
        </label>

        {erro.msg && <p className="ent-erro" id="erro-cad" role="alert">{erro.msg}</p>}
        <button className="ent-entrar" type="submit" disabled={enviando}>
          {enviando ? 'Criando a sua conta…' : 'Criar conta e começar'}
        </button>
        <p className="cad-depois">Depois de criar, você entra direto e já pode abrir a primeira ordem de serviço.</p>
        <p className="cad-termos">Os dados que você cadastrar são só seus: cada empresa vê apenas as próprias ordens, clientes e orçamentos.</p>
      </form>
      <p className="ent-credito">Sistema desenvolvido pela <b>LigorioTec</b></p>
    </main>
  );
}
