'use client';
import { useState } from 'react';
import { Texto } from './Campos';
import { usePessoa } from './Empresa';
import { linkAtivar, NOMES_SITUACAO } from '@/lib/plano';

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

// Minha conta: nome e senha de quem está logado
export default function MinhaConta({ eu, empresa }) {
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
