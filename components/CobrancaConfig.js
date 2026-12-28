'use client';
import { useState } from 'react';
import Link from 'next/link';

// Ligar a cobrança automática: a empresa cola a chave da API da própria conta Asaas
export default function CobrancaConfig({ inicial }) {
  const [st, setSt] = useState(inicial);
  const [chave, setChave] = useState('');
  const [ambiente, setAmbiente] = useState(inicial.ambiente || 'producao');
  const [aviso, setAviso] = useState({ tipo: '', msg: '' });
  const [ocupado, setOcupado] = useState(false);

  async function chamar(metodo, corpo) {
    setOcupado(true); setAviso({ tipo: '', msg: '' });
    try {
      const res = await fetch('/api/cobranca', { method: metodo, headers: { 'content-type': 'application/json' }, body: corpo ? JSON.stringify(corpo) : undefined });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.erro || 'Não foi possível salvar.');
      setSt(j); setChave('');
      setAviso({ tipo: 'ok', msg: j.ativo ? 'Cobrança automática ligada. No link do cliente aparece “Pagar online”, e o pagamento é marcado sozinho.' : 'Cobrança automática desligada.' });
    } catch (e) {
      setAviso({ tipo: 'erro', msg: e.message });
    } finally { setOcupado(false); }
  }

  return (
    <div className="empresa">
      <div className="emp-cab">
        <div className="lista-titulo">
          <h2>Cobrança automática</h2>
          <p className="hint">O cliente paga pelo link do serviço com PIX, cartão de crédito ou boleto. Quando o dinheiro cai, a ordem fica como paga sozinha (o sinal também). Usa a sua conta no <a href="https://www.asaas.com" target="_blank" rel="noopener noreferrer">Asaas</a>: as taxas são as do Asaas, e o dinheiro vai direto para você.</p>
        </div>
      </div>
      {aviso.msg && <p className={'eq-aviso' + (aviso.tipo === 'erro' ? ' erro' : '')} role={aviso.tipo === 'erro' ? 'alert' : 'status'}>{aviso.msg}</p>}

      <section className="bloco">
        <p><b>Situação:</b> {st.ativo ? <span className="pill concluido">Ligada</span> : <span className="pill rascunho">Desligada</span>}{st.ativo && st.ambiente === 'sandbox' ? ' · modo de teste (sandbox)' : ''}{st.desde ? ` · desde ${new Date(st.desde).toLocaleDateString('pt-BR')}` : ''}</p>
        <form className="cob-form" onSubmit={(e) => { e.preventDefault(); chamar('PUT', { chave, ambiente }); }}>
          <ol className="cob-passos">
            <li>Crie a sua conta no Asaas (com CPF ou CNPJ) e cadastre a sua chave PIX lá.</li>
            <li>No Asaas, vá em <b>Integrações → Chaves de API</b> e gere uma chave.</li>
            <li>Cole a chave aqui e toque em Ligar. O sistema confere a chave e cria o aviso de pagamento sozinho.</li>
          </ol>
          <label htmlFor="cob-chave"><span>Chave da API do Asaas</span>
            <input id="cob-chave" type="password" autoComplete="off" spellCheck={false} placeholder="$aact_…" value={chave} onChange={(e) => setChave(e.target.value.trim())} />
          </label>
          <label htmlFor="cob-amb"><span>Ambiente</span>
            <select id="cob-amb" value={ambiente} onChange={(e) => setAmbiente(e.target.value)}>
              <option value="producao">Produção (cobranças de verdade)</option>
              <option value="sandbox">Sandbox (teste, sem dinheiro de verdade)</option>
            </select>
          </label>
          <p className="hint">A chave fica guardada só no servidor e nunca aparece de novo nesta tela. Para trocar, cole uma nova.</p>
          <div className="ed-assin-bts">
            <button type="submit" className="btn primary" disabled={ocupado || chave.length < 20}>{ocupado ? 'Conferindo…' : st.ativo ? 'Trocar a chave' : 'Ligar'}</button>
            {st.ativo && <button type="button" className="btn warn" disabled={ocupado} onClick={() => chamar('DELETE')}>Desligar</button>}
          </div>
        </form>
      </section>
      <p className="hint">O PIX com a sua chave, que já aparece no link do cliente, continua funcionando para quem preferir. Aquele pagamento você marca à mão, como antes. <Link href="/configuracoes">Voltar para Configurações</Link></p>
    </div>
  );
}
