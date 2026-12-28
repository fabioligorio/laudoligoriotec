'use client';
import { useEffect, useState } from 'react';
import { Texto } from './Campos';
import { usePessoa } from './Empresa';
import { linkAtivar, NOMES_SITUACAO, PLANOS, precoMensal, precoAnual, linkPlano, DIAS_INDICACAO } from '@/lib/plano';
import { brl } from '@/lib/format';
import QRCode from 'qrcode';

async function enviar(corpo) {
  const res = await fetch('/api/conta', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.erro || 'Não foi possível salvar.');
  return j;
}

function Aviso({ a }) {
  if (!a.msg) return null;
  return <p className={'eq-aviso' + (a.tipo === 'erro' ? ' erro' : '')} role={a.tipo === 'erro' ? 'alert' : 'status'}>{a.msg}</p>;
}

// Verificação em duas etapas: senha + código do aplicativo autenticador
function DoisFatores({ ativo: inicial }) {
  const [ativo, setAtivo] = useState(inicial);
  const [cfg, setCfg] = useState(null); // { segredo, qr }
  const [cod, setCod] = useState('');
  const [aviso, setAviso] = useState({ tipo: '', msg: '' });
  const [ocupado, setOcupado] = useState(false);
  async function iniciar() {
    setOcupado(true); setAviso({ tipo: '', msg: '' });
    try {
      const j = await enviar({ acao: '2fa-iniciar' });
      setCfg({ segredo: j.segredo, qr: await QRCode.toDataURL(j.uri, { width: 220, margin: 1 }) });
    } catch (e) { setAviso({ tipo: 'erro', msg: e.message }); } finally { setOcupado(false); }
  }
  async function confirmar(acao) {
    setOcupado(true); setAviso({ tipo: '', msg: '' });
    try {
      const j = await enviar({ acao, codigo: cod });
      setAtivo(j.ativo); setCfg(null); setCod('');
      setAviso({ tipo: 'ok', msg: j.ativo ? 'Verificação em duas etapas ligada. No próximo login, o sistema pede o código do aplicativo.' : 'Verificação em duas etapas desligada.' });
    } catch (e) { setAviso({ tipo: 'erro', msg: e.message }); } finally { setOcupado(false); }
  }
  const campoCod = (
    <label className="df-cod">Código de 6 números
      <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={cod} onChange={(e) => setCod(e.target.value.replace(/\D/g, '').slice(0, 6))} />
    </label>
  );
  return (
    <section className="bloco">
      <h3 className="eq-tit">Verificação em duas etapas {ativo ? <span className="pill concluido">Ligada</span> : <span className="pill rascunho">Desligada</span>}</h3>
      <p className="hint">Além da senha, o login pede um código que muda a cada 30 segundos no seu celular (Google Authenticator, Microsoft Authenticator ou Authy). Se alguém descobrir a sua senha, ainda não entra.</p>
      <Aviso a={aviso} />
      {!ativo && !cfg && <button type="button" className="btn primary" onClick={iniciar} disabled={ocupado}>Ligar a verificação</button>}
      {cfg && (
        <div className="df-cfg">
          <img src={cfg.qr} alt="QR Code para o aplicativo autenticador" width={180} height={180} />
          <div>
            <p>1. No aplicativo autenticador, toque em <b>+</b> e leia este QR Code.<br />Sem câmera? Digite a chave: <code>{cfg.segredo.replace(/(.{4})/g, '$1 ').trim()}</code></p>
            <p>2. Digite o código que aparece no aplicativo:</p>
            {campoCod}
            <div className="ed-assin-bts">
              <button type="button" className="btn primary" onClick={() => confirmar('2fa-confirmar')} disabled={ocupado || cod.length !== 6}>Confirmar e ligar</button>
              <button type="button" className="btn ghost" onClick={() => setCfg(null)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}
      {ativo && (
        <div className="df-cfg">
          <div>
            <p>Para desligar, digite um código do aplicativo.</p>
            {campoCod}
            <button type="button" className="btn warn" onClick={() => confirmar('2fa-desligar')} disabled={ocupado || cod.length !== 6}>Desligar</button>
          </div>
        </div>
      )}
    </section>
  );
}

// Minha conta: nome e senha de quem está logado
function Planos({ a, empresa }) {
  const [origem, setOrigem] = useState('');
  const [copiado, setCopiado] = useState(false);
  useEffect(() => setOrigem(window.location.origin), []);
  const linkInd = origem && a.codigo ? `${origem}/conheca?ind=${a.codigo}` : '';
  const msgInd = `Estou usando um sistema de ordem de serviço e orçamento pelo celular: o cliente aprova pelo link e paga no PIX. Testa grátis por 14 dias: ${linkInd}`;
  return (
    <>
      <section className="bloco">
        <h3 className="eq-tit">Planos</h3>
        <div className="planos">
          {Object.entries(PLANOS).map(([k, p]) => (
            <div key={k} className={'plano' + (a.plano === k ? ' atual' : '')}>
              <b>{p.nome}{a.plano === k ? ' · seu plano' : ''}</b>
              <span className="plano-preco">R$ {brl(precoMensal(k, a.pessoas))}<small>/mês</small></span>
              <small>{p.para}: {k === 'equipe' ? `até ${p.pessoas} pessoas, + R$ ${brl(p.extra)} por pessoa a mais` : '1 pessoa'}.</small>
              <small>Anual: R$ {brl(precoAnual(k, a.pessoas))} (12 meses pelo preço de 10).</small>
              <div className="ed-assin-bts">
                <a className="btn" href={linkPlano(empresa, k, false)} target="_blank" rel="noopener noreferrer">{a.plano === k ? 'Pagar mensal' : 'Quero este'}</a>
                <a className="btn ghost" href={linkPlano(empresa, k, true)} target="_blank" rel="noopener noreferrer">Pagar anual</a>
              </div>
            </div>
          ))}
        </div>
        {a.plano === 'essencial' && a.pessoas > 1 && <p className="hint">Você tem {a.pessoas} pessoas na equipe: depois do teste, o plano certo é o Equipe.</p>}
      </section>
      <section className="bloco">
        <h3 className="eq-tit">Indique e ganhe {DIAS_INDICACAO} dias</h3>
        <p className="hint">Mande o seu link para outro técnico. Quando ele assinar, você ganha {DIAS_INDICACAO} dias grátis.{a.indicacoes ? ` Você já ganhou ${a.indicacoes * DIAS_INDICACAO} dias com ${a.indicacoes} ${a.indicacoes === 1 ? 'indicação' : 'indicações'}.` : ''}</p>
        {linkInd && (
          <div className="ed-assin-bts">
            <input className="ind-link" readOnly value={linkInd} aria-label="Seu link de indicação" onFocus={(e) => e.target.select()} />
            <button type="button" className="btn" onClick={async () => { try { await navigator.clipboard.writeText(linkInd); setCopiado(true); setTimeout(() => setCopiado(false), 2000); } catch {} }}>{copiado ? 'Copiado' : 'Copiar link'}</button>
            <a className="btn primary" href={`https://wa.me/?text=${encodeURIComponent(msgInd)}`} target="_blank" rel="noopener">Mandar no WhatsApp</a>
          </div>
        )}
      </section>
    </>
  );
}

export default function MinhaConta({ eu, empresa, assinatura = null, doisFatores = null }) {
  const plano = usePessoa()?.plano;
  const [nome, setNome] = useState(eu.nome || '');
  const [senhas, setSenhas] = useState({ atual: '', nova: '' });
  const [acesso, setAcesso] = useState({ nome: '', email: '', senha: '' });
  const [aviso, setAviso] = useState({ tipo: '', msg: '' });
  const [ocupado, setOcupado] = useState('');

  async function fazer(chave, corpo, ok, depois) {
    setOcupado(chave);
    setAviso({ tipo: '', msg: '' });
    try {
      await enviar(corpo);
      setAviso({ tipo: 'ok', msg: ok });
      depois?.();
    } catch (err) {
      setAviso({ tipo: 'erro', msg: err.message });
    } finally {
      setOcupado('');
    }
  }

  return (
    <div className="empresa conta">
      <div className="emp-cab">
        <div className="lista-titulo">
          <h2>Minha conta</h2>
          <p className="hint">{eu.admin ? `Você entrou com a senha original do sistema, na conta da ${empresa}.` : `${eu.email} · ${eu.papel === 'dono' ? 'dono' : 'técnico'} da ${empresa}`}</p>
        </div>
      </div>
      <Aviso a={aviso} />
      {plano && eu.papel === 'dono' && (
        <section className="bloco conta-plano">
          <p>
            <b>Assinatura:</b> {NOMES_SITUACAO[plano.situacao] || plano.situacao}
            {plano.dias != null && plano.situacao !== 'vencida' && <> · {plano.dias <= 1 ? 'termina hoje' : `faltam ${plano.dias} dias`}</>}
          </p>
          <a className="btn" href={linkAtivar(empresa)} target="_blank" rel="noopener noreferrer">
            {plano.situacao === 'ativa' ? 'Renovar ou tirar dúvida' : 'Ativar assinatura'}
          </a>
        </section>
      )}

      {assinatura && <Planos a={assinatura} empresa={empresa} />}
      {doisFatores !== null && <DoisFatores ativo={doisFatores} />}

      {eu.admin ? (
        <section className="bloco">
          <form onSubmit={(ev) => { ev.preventDefault(); fazer('acesso', { acao: 'criar-acesso', ...acesso }, 'Acesso criado. Daqui em diante, entre com o seu e-mail e esta senha.', () => window.location.reload()); }}>
            <fieldset>
              <legend>Criar o seu acesso com e-mail</legend>
              <p className="hint">Assim você entra com o seu e-mail, aparece com o seu nome na equipe e pode trocar a senha quando quiser. A senha original continua funcionando.</p>
              <div className="row">
                <Texto id="ca-nome" rotulo="Seu nome" valor={acesso.nome} onChange={(v) => setAcesso((x) => ({ ...x, nome: v }))} />
                <Texto id="ca-email" rotulo="E-mail" tipo="email" valor={acesso.email} onChange={(v) => setAcesso((x) => ({ ...x, email: v }))} />
              </div>
              <Texto id="ca-senha" rotulo="Senha" dica="pelo menos 8 caracteres" tipo="password" valor={acesso.senha} onChange={(v) => setAcesso((x) => ({ ...x, senha: v }))} />
              <div className="emp-fim"><button className="btn primary" type="submit" disabled={ocupado === 'acesso'}>Criar acesso</button></div>
            </fieldset>
          </form>
        </section>
      ) : (
        <>
          <section className="bloco">
            <form onSubmit={(ev) => { ev.preventDefault(); fazer('nome', { acao: 'nome', nome }, 'Nome salvo.'); }}>
              <fieldset>
                <legend>Seu nome</legend>
                <Texto id="mc-nome" rotulo="Nome" valor={nome} onChange={setNome} />
                <div className="emp-fim"><button className="btn primary" type="submit" disabled={ocupado === 'nome'}>Salvar nome</button></div>
              </fieldset>
            </form>
          </section>
          <section className="bloco">
            <form onSubmit={(ev) => { ev.preventDefault(); fazer('senha', { acao: 'senha', ...senhas }, 'Senha trocada.', () => setSenhas({ atual: '', nova: '' })); }}>
              <fieldset>
                <legend>Trocar a senha</legend>
                <div className="row">
                  <Texto id="mc-atual" rotulo="Senha atual" tipo="password" valor={senhas.atual} onChange={(v) => setSenhas((x) => ({ ...x, atual: v }))} />
                  <Texto id="mc-nova" rotulo="Senha nova" dica="pelo menos 8 caracteres" tipo="password" valor={senhas.nova} onChange={(v) => setSenhas((x) => ({ ...x, nova: v }))} />
                </div>
                <div className="emp-fim"><button className="btn primary" type="submit" disabled={ocupado === 'senha'}>Trocar senha</button></div>
              </fieldset>
            </form>
          </section>
        </>
      )}
      <p className="hint conta-legal"><a href="/termos">Termos de uso</a> · <a href="/privacidade">Política de privacidade</a></p>
      <div className="conta-sair">
        <button className="btn" type="button" onClick={async () => { await fetch('/api/logout', { method: 'POST' }); window.location.href = '/login'; }}>Sair do sistema</button>
      </div>
    </div>
  );
}
