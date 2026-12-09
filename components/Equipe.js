'use client';
import { useState } from 'react';
import { Texto } from './Campos';

const PAPEIS = { dono: 'Dono', tecnico: 'Técnico' };
const VAZIO = { nome: '', email: '', senha: '', papel: 'tecnico' };

async function chamar(metodo, corpo) {
  const res = await fetch('/api/equipe', {
    method: metodo, headers: { 'content-type': 'application/json' }, body: JSON.stringify(corpo),
  });
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(j.erro || 'Não foi possível salvar.');
  return j.pessoas;
}

// Equipe: quem mais entra na conta. Só o dono vê esta tela.
export default function Equipe({ inicial, eu }) {
  const [pessoas, setPessoas] = useState(inicial);
  const [nova, setNova] = useState(VAZIO);
  const [aviso, setAviso] = useState({ tipo: '', msg: '' });
  const [ocupado, setOcupado] = useState('');
  const [senhaDe, setSenhaDe] = useState(''); // id de quem está recebendo senha nova
  const [senhaNova, setSenhaNova] = useState('');

  async function fazer(chave, metodo, corpo, ok) {
    setOcupado(chave);
    setAviso({ tipo: '', msg: '' });
    try {
      setPessoas(await chamar(metodo, corpo));
      setAviso({ tipo: 'ok', msg: ok });
      return true;
    } catch (err) {
      setAviso({ tipo: 'erro', msg: err.message });
      return false;
    } finally {
      setOcupado('');
    }
  }

  async function adicionar(ev) {
    ev.preventDefault();
    const nome = nova.nome.trim();
    if (await fazer('nova', 'POST', nova, `${nome} já pode entrar com o e-mail ${nova.email.trim()} e a senha provisória.`)) setNova(VAZIO);
  }

  async function definirSenha(ev, p) {
    ev.preventDefault();
    if (await fazer(p.id, 'PATCH', { id: p.id, acao: 'senha', senha: senhaNova }, `Senha nova de ${p.nome} salva. Passe para a pessoa.`)) {
      setSenhaDe('');
      setSenhaNova('');
    }
  }

  return (
    <div className="empresa equipe">
      <div className="emp-cab">
        <div className="lista-titulo">
          <h2>Equipe</h2>
          <p className="hint">Quem mais entra nesta conta. O técnico abre visitas, ordens de serviço, propostas e clientes. O dono também mexe em Minha empresa, no modelo, no financeiro e na equipe.</p>
        </div>
      </div>

      {aviso.msg && <p className={'eq-aviso' + (aviso.tipo === 'erro' ? ' erro' : '')} role={aviso.tipo === 'erro' ? 'alert' : 'status'}>{aviso.msg}</p>}

      <section className="bloco" aria-labelledby="eq-lista">
        <h3 id="eq-lista" className="eq-tit">Com acesso ({pessoas.filter((p) => p.ativo !== false).length})</h3>
        {eu.admin && (
          <p className="hint">Você entrou com a senha original do sistema. Em <a href="/conta">Minha conta</a>, crie o seu acesso com e-mail.</p>
        )}
        {pessoas.length === 0 ? (
          <p className="hint">Ninguém além de você ainda. Adicione um técnico abaixo.</p>
        ) : (
          <ul className="eq-pessoas">
            {pessoas.map((p) => {
              const souEu = p.id === eu.usuario;
              const inativo = p.ativo === false;
              return (
                <li key={p.id} className={inativo ? 'inativo' : undefined}>
                  <div className="eq-quem">
                    <b>{p.nome}{souEu && <span className="eq-eu"> (você)</span>}</b>
                    <span>{p.email}</span>
                  </div>
                  <span className={'eq-papel ' + p.papel}>{inativo ? 'Sem acesso' : PAPEIS[p.papel] || 'Técnico'}</span>
                  {!souEu && (
                    <div className="eq-acoes">
                      {!inativo && (
                        <label className="eq-sel">
                          <span className="sr">Papel de {p.nome}</span>
                          <select
                            value={p.papel} disabled={!!ocupado}
                            onChange={(ev) => fazer(p.id, 'PATCH', { id: p.id, acao: 'papel', papel: ev.target.value }, `${p.nome} agora é ${PAPEIS[ev.target.value].toLowerCase()}.`)}
                          >
                            <option value="tecnico">Técnico</option>
                            <option value="dono">Dono</option>
                          </select>
                        </label>
                      )}
                      {!inativo && (
                        <button type="button" className="btn" disabled={!!ocupado} aria-expanded={senhaDe === p.id}
                          onClick={() => { setSenhaDe(senhaDe === p.id ? '' : p.id); setSenhaNova(''); }}>
                          Nova senha
                        </button>
                      )}
                      <button type="button" className={'btn' + (inativo ? '' : ' warn')} disabled={!!ocupado}
                        onClick={() => fazer(p.id, 'PATCH', { id: p.id, acao: inativo ? 'ativar' : 'desativar' }, inativo ? `${p.nome} voltou a ter acesso.` : `${p.nome} não entra mais no sistema.`)}>
                        {inativo ? 'Devolver acesso' : 'Tirar acesso'}
                      </button>
                    </div>
                  )}
                  {senhaDe === p.id && (
                    <form className="eq-senha" onSubmit={(ev) => definirSenha(ev, p)}>
                      <Texto id={`eq-s-${p.id}`} rotulo={`Senha nova de ${p.nome}`} dica="pelo menos 8 caracteres" valor={senhaNova} onChange={setSenhaNova} />
                      <button className="btn primary" type="submit" disabled={ocupado === p.id}>Salvar senha</button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="bloco">
        <form onSubmit={adicionar}>
          <fieldset>
            <legend>Adicionar pessoa</legend>
            <div className="row">
              <Texto id="eq-nome" rotulo="Nome" valor={nova.nome} onChange={(v) => setNova((x) => ({ ...x, nome: v }))} />
              <Texto id="eq-email" rotulo="E-mail" dica="é o login dela" tipo="email" valor={nova.email} onChange={(v) => setNova((x) => ({ ...x, email: v }))} />
            </div>
            <div className="row">
              <Texto id="eq-senha" rotulo="Senha provisória" dica="pelo menos 8 caracteres; a pessoa troca em Minha conta" valor={nova.senha} onChange={(v) => setNova((x) => ({ ...x, senha: v }))} />
              <label htmlFor="eq-papel">
                <span>Papel</span>
                <select id="eq-papel" value={nova.papel} onChange={(ev) => setNova((x) => ({ ...x, papel: ev.target.value }))}>
                  <option value="tecnico">Técnico</option>
                  <option value="dono">Dono</option>
                </select>
              </label>
            </div>
            <div className="emp-fim">
              <button className="btn primary" type="submit" disabled={ocupado === 'nova'}>{ocupado === 'nova' ? 'Adicionando…' : 'Adicionar'}</button>
            </div>
          </fieldset>
        </form>
      </section>
    </div>
  );
}
