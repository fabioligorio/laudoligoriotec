'use client';
import { useRef, useState } from 'react';
import { Logo, Simbolo } from '@/components/Marca';

// WhatsApp comercial da LigorioTec (desenvolvedora do sistema): recebe os pedidos de teste
const ZAP_COMERCIAL = '5541936186432';
const ZAP_VISIVEL = '(41) 93618-6432';
const MSG_TESTE = 'Olá! Conheci o sistema de ordens de serviço da LigorioTec e quero fazer um teste.';
const linkTeste = `https://wa.me/${ZAP_COMERCIAL}?text=${encodeURIComponent(MSG_TESTE)}`;
// Enquanto não há e-mail automático, a nova senha é combinada pelo suporte
const linkEsqueci = (email) => `https://wa.me/${ZAP_COMERCIAL}?text=${encodeURIComponent(`Olá! Esqueci a senha do sistema de ordens de serviço${email.trim() ? ` (e-mail ${email.trim()})` : ''}. Pode me ajudar?`)}`;

// Balão de conversa, no mesmo traço dos ícones do sistema
const Conversa = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4.5 19.5 5.8 15.6A7.5 7.5 0 1 1 8.6 18.3z" />
    <path d="M9 10.5h6M9 13.5h3.5" />
  </svg>
);

// Folha de exemplo: a ordem de serviço que o cliente recebe (dados de demonstração)
function FolhaExemplo() {
  return (
    <figure className="ent-folha">
      <div className="fx" aria-hidden="true">
        <div className="fx-topo">
          <Simbolo tamanho={22} />
          <b>ORDEM DE<br />SERVIÇO</b>
          <span className="fx-num">Nº 2026-1209-OS<br /><em>09/12/2026</em></span>
        </div>
        <div className="fx-sec">1. Dados do cliente</div>
        <div className="fx-kv fx-l"><span>Cliente</span><b>Condomínio Jardim</b></div>
        <div className="fx-kv fx-l"><span>Local</span><b>Rua das Flores, 100</b></div>
        <div className="fx-sec">2. Serviço solicitado</div>
        <div className="fx-kv fx-l"><span>Serviço</span><b>Instalação de 4 câmeras</b></div>
        <div className="fx-cols">
          <div>
            <div className="fx-sec">3. Atividades</div>
            <ul className="fx-lista">
              <li className="fx-l">Avaliação do local</li>
              <li className="fx-l">Passagem de cabos</li>
              <li className="fx-l">Acesso pelo celular</li>
            </ul>
          </div>
          <div>
            <div className="fx-sec">4. Verificações</div>
            <div className="fx-tab">
              <div className="fx-l"><span>Gravação</span><b>OK</b></div>
              <div className="fx-l"><span>Acesso remoto</span><b>OK</b></div>
              <div className="fx-l"><span>Visão noturna</span><b>OK</b></div>
            </div>
          </div>
        </div>
        <div className="fx-sec">5. Conclusão</div>
        <div className="fx-fim">
          <p className="fx-l">Câmeras instaladas, testadas e configuradas no celular do síndico.</p>
          <div className="fx-carimbo">
            <small>STATUS</small>
            <span>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5 10 17.5 19 7.5" /></svg>
              EXECUTADO
            </span>
          </div>
        </div>
        <div className="fx-sig">
          <div><span className="fx-assin">Fábio de Ligorio</span><i />Técnico responsável</div>
          <div><span className="fx-assin" /><i />Assinatura do cliente</div>
        </div>
      </div>
      <figcaption>Exemplo de ordem de serviço gerada pelo sistema</figcaption>
    </figure>
  );
}

export default function Login() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [codigo, setCodigo] = useState('');
  const [pedeCodigo, setPedeCodigo] = useState(false);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const campo = useRef(null);
  const campoEmail = useRef(null);

  async function entrar(e) {
    e.preventDefault();
    if (!email.trim()) {
      setErro('Digite o seu e-mail.');
      campoEmail.current?.focus();
      return;
    }
    if (!senha) {
      setErro('Digite a senha.');
      campo.current?.focus();
      return;
    }
    setErro('');
    setEnviando(true);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email, senha, ...(pedeCodigo ? { codigo } : {}) }),
      });
      if (res.ok) {
        window.location.href = '/';
        return;
      }
      const j = await res.json().catch(() => ({}));
      if (j.precisaCodigo) { setPedeCodigo(true); setTimeout(() => document.getElementById('codigo')?.focus(), 30); }
      setErro(j.erro || 'Não foi possível entrar.');
    } catch {
      setErro('Sem conexão. Confira a internet e tente de novo.');
    }
    setEnviando(false);
    campo.current?.focus();
  }

  return (
    <main className="entrada">
      <section className="ent-texto" aria-labelledby="t-titulo">
        <div className="ent-topo-movel">
          <Logo escuro altura={30} />
          <a href="#email">Já usa? Entrar</a>
        </div>
        <h1 id="t-titulo">Ordem de serviço com cara de <em>empresa</em>, feita no celular.</h1>
        <p className="ent-lead">
          Para técnicos e assistências: abra a OS do equipamento ou do serviço, monte o laudo e o orçamento,
          e mande um link para o cliente aprovar pelo WhatsApp.
        </p>
        <ul className="ent-itens">
          <li><b>Laudo técnico ou ordem de serviço</b> em folha A4, pronta para PDF.</li>
          <li><b>Orçamento com peças, fotos e garantia</b>, somado sozinho.</li>
          <li><b>Link do cliente</b> com fotos, vídeos, orçamento e PIX.</li>
        </ul>
        <a className="ent-cta" href="/cadastro">
          Testar grátis por 14 dias
        </a>
        <p className="ent-num">
          Sem cartão de crédito. Prefere conversar antes? <a href={linkTeste} target="_blank" rel="noopener noreferrer"><Conversa /> {ZAP_VISIVEL}</a>
        </p>
      </section>

      <section className="ent-porta" aria-labelledby="t-entrar">
        <div className="ent-logo"><Logo escuro altura={38} /></div>
        <form onSubmit={entrar} className="ent-form" id="entrar">
          <h2 id="t-entrar">Entrar</h2>
          <p className="ent-form-sub">Para quem já usa o sistema.</p>
          <label htmlFor="email">E-mail</label>
          <input
            ref={campoEmail} id="email" type="email" autoComplete="username" inputMode="email"
            value={email} onChange={(e) => setEmail(e.target.value)}
            aria-invalid={erro ? 'true' : undefined} aria-describedby={erro ? 'erro-login' : undefined}
          />
          <label htmlFor="senha">Senha</label>
          <input
            ref={campo} id="senha" type="password" autoComplete="current-password"
            value={senha} onChange={(e) => setSenha(e.target.value)}
            aria-invalid={erro ? 'true' : undefined} aria-describedby={erro ? 'erro-login' : undefined}
          />
          {pedeCodigo && (
            <>
              <label htmlFor="codigo">Código de verificação</label>
              <input id="codigo" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={7} placeholder="000000"
                value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))} />
            </>
          )}
          {erro && <p className="ent-erro" id="erro-login" role="alert">{erro}</p>}
          <button className="ent-entrar" type="submit" disabled={enviando}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>
          <p className="ent-esqueci">
            <a href={linkEsqueci(email)} target="_blank" rel="noopener noreferrer">Esqueci minha senha</a>
          </p>
          <p className="ent-novo">Ainda não tem conta? <a href="/cadastro">Criar conta grátis</a></p>
          <p className="ent-novo ent-so-movel"><a href="/conheca">Conhecer o sistema</a></p>
        </form>
        <p className="ent-credito">
          Sistema desenvolvido pela <b>LigorioTec</b>
          <span>Tecnologia que conecta.</span>
          <span className="ent-legal"><a href="/termos">Termos de uso</a> · <a href="/privacidade">Privacidade</a></span>
        </p>
      </section>

      <FolhaExemplo />
    </main>
  );
}
