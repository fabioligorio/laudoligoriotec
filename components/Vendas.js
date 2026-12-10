'use client';
import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Logo, Simbolo } from './Marca';
import { RAMOS, ORDEM_RAMOS, modeloDoRamo } from '@/lib/ramos';
import { codigoPix } from '@/lib/pix';
import { DIAS_TESTE, PRECO_MENSAL, FORNECEDOR } from '@/lib/legal';

// Página de vendas: acompanha uma única ordem de serviço (dados de exemplo) do chamado ao PIX.

const MSG = 'Olá! Vi a página do sistema de ordens de serviço e quero tirar uma dúvida.';
const linkZap = `${FORNECEDOR.zapLink}?text=${encodeURIComponent(MSG)}`;

// ícones de traço, como os do sistema
const Ico = {
  zap: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 19.5 5.8 15.6A7.5 7.5 0 1 1 8.6 18.3z" /><path d="M9 10.5h6M9 13.5h3.5" />
    </svg>
  ),
  seta: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  ),
  ok: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5 10 17.5 19 7.5" />
    </svg>
  ),
  busca: (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" />
    </svg>
  ),
};

const brl = (n) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const ORCAMENTO = [['Capacitor 35 µF', 85], ['Carga de gás R410A', 280], ['Mão de obra de reparo', 115]];
const TOTAL = ORCAMENTO.reduce((s, [, v]) => s + v, 0);

// a folha A4 da OS de exemplo
function Folha() {
  return (
    <div className="fx vd-fx" aria-hidden="true">
      <div className="fx-topo">
        <Simbolo tamanho={22} />
        <b>ORDEM DE<br />SERVIÇO</b>
        <span className="fx-num">Nº 0042<br /><em>09/12/2026</em></span>
      </div>
      <div className="fx-sec">Cliente e equipamento</div>
      <div className="fx-kv fx-l"><span>Cliente</span><b>Marina Souza</b></div>
      <div className="fx-kv fx-l"><span>Aparelho</span><b>Split 12.000 BTUs</b></div>
      <div className="fx-kv fx-l"><span>Defeito</span><b>Liga, mas não gela</b></div>
      <div className="fx-sec">Ensaios</div>
      <div className="fx-tab">
        <div className="fx-l"><span>Pressão de sucção</span><b className="vd-ruim">Baixa</b></div>
        <div className="fx-l"><span>Capacitor</span><b className="vd-ruim">Fora do valor</b></div>
        <div className="fx-l"><span>Dreno</span><b>OK</b></div>
      </div>
      <div className="fx-sec">Orçamento</div>
      <div className="fx-tab vd-orc">
        {ORCAMENTO.map(([n, v]) => <div key={n} className="fx-l"><span>{n}</span><b>{brl(v)}</b></div>)}
        <div className="vd-orc-total"><span>Total</span><b>{brl(TOTAL)}</b></div>
      </div>
      <div className="fx-sig">
        <div><span className="fx-assin">Rafael Torres</span><i />Técnico responsável</div>
        <div><span className="fx-assin">Marina Souza</span><i />Assinatura do cliente</div>
      </div>
    </div>
  );
}

// o celular com o link que o cliente recebe
function Celular({ children, className = '' }) {
  return (
    <div className={'vd-cel ' + className} aria-hidden="true">
      <div className="vd-cel-tela">
        <div className="vd-cel-topo"><b>Frio Certo</b><span>Climatização</span></div>
        {children}
      </div>
    </div>
  );
}

// QR Code de demonstração (chave fictícia de exemplo)
function QrExemplo() {
  const [src, setSrc] = useState('');
  useEffect(() => {
    const codigo = codigoPix({ chave: 'pix@exemplo.com', nome: 'Frio Certo', cidade: 'Curitiba', valor: TOTAL, txid: 'OS0042' });
    QRCode.toDataURL(codigo, { margin: 0, width: 220, color: { dark: '#0B0F0D', light: '#ffffff' } }).then(setSrc).catch(() => {});
  }, []);
  return src ? <img className="vd-qr" src={src} alt="" width="110" height="110" /> : <span className="vd-qr" />;
}

// etapas que o status da OS percorre ao rolar a página
const ETAPAS = [
  { id: 'abrir', rotulo: 'Aberta' },
  { id: 'orcar', rotulo: 'Orçamento enviado' },
  { id: 'aprovar', rotulo: 'Aprovada e assinada' },
  { id: 'receber', rotulo: 'Paga no PIX' },
  { id: 'baixa', rotulo: 'Recebida' },
];

function Parada({ id, titulo, children, peca, lado }) {
  return (
    <section className={'vd-parada' + (lado ? ' vd-inv' : '')} id={`p-${id}`} data-etapa={id} aria-labelledby={`t-${id}`}>
      <div className="vd-parada-txt">
        <h3 id={`t-${id}`}>{titulo}</h3>
        {children}
      </div>
      <div className="vd-parada-peca">{peca}</div>
    </section>
  );
}

function Ramos() {
  const [ramo, setRamo] = useState('ar');
  const r = RAMOS[ramo];
  const m = modeloDoRamo(ramo);
  const proc = m.proc.split('\n').filter(Boolean).slice(0, 5);
  const ens = m.ensaios.split('\n').filter(Boolean).slice(0, 5);
  return (
    <div className="vd-ramos">
      <div className="vd-ramos-lista" role="tablist" aria-label="Ramos">
        {ORDEM_RAMOS.map((k) => (
          <button
            key={k} type="button" role="tab" id={`tab-${k}`} aria-selected={ramo === k} aria-controls="painel-ramo"
            className={ramo === k ? 'on' : ''} onClick={() => setRamo(k)}
          >
            <b>{RAMOS[k].nome}</b><span>{RAMOS[k].desc}</span>
          </button>
        ))}
      </div>
      <div className="vd-ramo-folha" role="tabpanel" id="painel-ramo" aria-labelledby={`tab-${ramo}`} key={ramo}>
        <p className="vd-ramo-cab">Modelo pronto · <b>{r.nome}</b></p>
        <div className="vd-ramo-cols">
          <div>
            <h4>Procedimentos do laudo</h4>
            <ul>{proc.map((l) => <li key={l}>{l}</li>)}</ul>
          </div>
          <div>
            <h4>Ensaios</h4>
            <ul className="vd-ens">{ens.map((l) => <li key={l}>{l}</li>)}</ul>
          </div>
        </div>
        <h4>Já vem no seu catálogo</h4>
        <p className="vd-chips">{[...r.servicos, ...r.pecas].slice(0, 9).map((n) => <span key={n}>{n}</span>)}</p>
      </div>
    </div>
  );
}

const PERGUNTAS = [
  ['Preciso instalar alguma coisa?', 'Não. O sistema abre no navegador do celular ou do computador. No celular, dá para colocar na tela inicial e usar como um aplicativo.'],
  ['O meu cliente precisa baixar algo ou criar conta?', 'Não. Ele recebe um link pelo WhatsApp e ali vê a ordem de serviço, as fotos e os vídeos, aprova o orçamento, assina com o dedo e paga pelo PIX.'],
  ['Serve para o meu ramo?', 'Na hora de criar a conta você escolhe o ramo e o sistema já começa com os textos e uma lista de serviços e peças dele. Se o seu não estiver na lista, escolha Vários serviços. Dá para mudar tudo depois.'],
  ['Posso ter mais de um técnico?', 'Sim. Em Equipe você convida os técnicos, cada um com o próprio login. O técnico vê só as ordens dele; você vê tudo, inclusive o financeiro.'],
  [`O que acontece depois dos ${DIAS_TESTE} dias?`, 'Para continuar criando e editando ordens, você assina. Nada é apagado, e os links que você já mandou continuam abrindo para os seus clientes.'],
  ['Como pago a assinatura?', 'Pelo PIX, todo mês. É só chamar no WhatsApp que a gente libera a sua conta.'],
];

export default function Vendas() {
  const [etapa, setEtapa] = useState(0);
  const percurso = useRef(null);
  const status = useRef(null);

  // no celular a faixa do status rola de lado: mantém a etapa atual à vista
  useEffect(() => {
    const box = status.current;
    const li = box?.querySelector('li.agora');
    if (box && li && box.scrollWidth > box.clientWidth) box.scrollTo({ left: li.offsetLeft - 90, behavior: 'smooth' });
  }, [etapa]);

  // o status da OS avança com a parada que está no meio da tela
  useEffect(() => {
    const els = percurso.current?.querySelectorAll('[data-etapa]') || [];
    const io = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => {
        if (e.isIntersecting) setEtapa(ETAPAS.findIndex((x) => x.id === e.target.dataset.etapa));
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    els.forEach((el) => io.observe(el));
    // a assinatura se desenha quando aparece
    const assin = document.querySelectorAll('.vd-assinar');
    const io2 = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vd-assinado'); io2.unobserve(e.target); } });
    }, { threshold: 0.6 });
    assin.forEach((el) => io2.observe(el));
    return () => { io.disconnect(); io2.disconnect(); };
  }, []);

  return (
    <div className="vd">
      <header className="vd-barra">
        <div className="vd-barra-in">
          <a href="/" className="vd-marca" aria-label="LigorioTec, início"><Logo escuro altura={30} /></a>
          <nav aria-label="Nesta página" className="vd-nav">
            <a href="#percurso">Como funciona</a>
            <a href="#ramos">Ramos</a>
            <a href="#preco">Preço</a>
          </nav>
          <a href="/login" className="vd-entrar">Entrar</a>
          <a href="/cadastro" className="vd-btn vd-btn-p vd-barra-cta">Testar grátis</a>
        </div>
      </header>

      <main>
        <section className="vd-abre" aria-labelledby="t-abre">
          <div className="vd-abre-txt">
            <h1 id="t-abre">Do chamado ao PIX, a ordem de serviço inteira no seu celular.</h1>
            <p className="vd-lead">
              Para técnicos e assistências. Você abre a OS, monta o orçamento com os seus preços e manda um link.
              O cliente aprova, assina com o dedo e paga pelo PIX. No fim do mês, você sabe quanto entrou.
            </p>
            <div className="vd-acoes">
              <a href="/cadastro" className="vd-btn vd-btn-p vd-btn-g">Testar grátis por {DIAS_TESTE} dias {Ico.seta}</a>
              <a href={linkZap} target="_blank" rel="noopener noreferrer" className="vd-zap">{Ico.zap} Tirar dúvida no WhatsApp</a>
            </div>
            <p className="vd-preco-linha">Sem cartão para testar. Depois, <b>{PRECO_MENSAL}</b> por mês.</p>
          </div>
          <div className="vd-abre-demo">
            <Folha />
            <Celular className="vd-cel-abre">
              <p className="vd-cel-os">Ordem de serviço <b>Nº 0042</b></p>
              <p className="vd-cel-val"><span>Orçamento</span><b>{brl(TOTAL)}</b></p>
              <span className="vd-cel-btn">Aprovar orçamento</span>
              <span className="vd-cel-btn vd-cel-btn-2">Pagar com PIX</span>
            </Celular>
          </div>
        </section>

        <section className="vd-percurso" id="percurso" aria-labelledby="t-percurso" ref={percurso}>
          <div className="vd-sec-cab">
            <h2 id="t-percurso">Uma ordem de serviço, do começo ao fim</h2>
            <p>Acompanhe a OS Nº 0042 da Marina, um split que liga mas não gela. Dados de exemplo.</p>
          </div>

          <div className="vd-status" aria-hidden="true" ref={status}>
            <span className="vd-status-os">OS 0042</span>
            <ol>
              {ETAPAS.map((e, i) => (
                <li key={e.id} className={i < etapa ? 'feito' : i === etapa ? 'agora' : ''}>{e.rotulo}</li>
              ))}
            </ol>
          </div>

          <Parada
            id="abrir" titulo="O pedido chega e a OS abre com número"
            peca={(
              <div className="vd-papel vd-pedido">
                <p className="vd-papel-cab">Pedido de visita · pelo seu link</p>
                <dl>
                  <div><dt>Cliente</dt><dd>Marina Souza</dd></div>
                  <div><dt>Aparelho</dt><dd>Split 12.000 BTUs</dd></div>
                  <div><dt>O que acontece</dt><dd>Liga, mas não gela</dd></div>
                  <div><dt>Melhor horário</dt><dd>Amanhã, de manhã</dd></div>
                </dl>
                <span className="vd-papel-acao">Abrir ordem de serviço <b>Nº 0042</b></span>
              </div>
            )}
          >
            <p>O cliente pede a visita por um link seu, ou você abre a OS ali mesmo, na frente dele. A numeração segue sozinha, e as fotos e os vídeos do defeito ficam junto.</p>
          </Parada>

          <Parada
            id="orcar" lado titulo="O orçamento sai com os seus preços"
            peca={(
              <div className="vd-papel vd-orcar">
                <div className="vd-busca">{Ico.busca}<span>capa</span></div>
                <ul className="vd-busca-res">
                  <li className="on"><span>Capacitor 35 µF</span><b>{brl(85)}</b></li>
                  <li><span>Capacitor 45 µF</span><b>{brl(95)}</b></li>
                </ul>
                <div className="vd-orc-linhas">
                  {ORCAMENTO.map(([n, v]) => <p key={n}><span>{n}</span><b>{brl(v)}</b></p>)}
                  <p className="vd-orc-tot"><span>Total</span><b>{brl(TOTAL)}</b></p>
                </div>
              </div>
            )}
          >
            <p>Serviços e peças ficam no seu catálogo, com preço. Digite três letras, escolha, e o total se soma. Garantia, prazo e forma de pagamento já vêm do seu modelo.</p>
          </Parada>

          <Parada
            id="aprovar" titulo="O cliente aprova e assina pelo link"
            peca={(
              <Celular className="vd-cel-assina">
                <p className="vd-cel-os">Aprovar orçamento · <b>{brl(TOTAL)}</b></p>
                <span className="vd-cel-campo">Marina Souza</span>
                <span className="vd-cel-assin vd-assinar"><span>Marina Souza</span></span>
                <span className="vd-cel-ok">{Ico.ok} Aprovado em 09/12 às 14:32</span>
              </Celular>
            )}
          >
            <p>Sem ligação, sem papel. Ele abre o link no WhatsApp, vê fotos, vídeos e o orçamento, e aprova com o nome e a assinatura. A OS muda sozinha para aprovada, e a assinatura vai para a folha.</p>
          </Parada>

          <Parada
            id="receber" lado titulo="O PIX já vem com o valor"
            peca={(
              <div className="vd-papel vd-pix">
                <QrExemplo />
                <div>
                  <p className="vd-papel-cab">Pagar com PIX</p>
                  <p className="vd-pix-val">{brl(TOTAL)}</p>
                  <p className="vd-pix-fav">Frio Certo Climatização</p>
                  <span className="vd-papel-acao">Copiar código PIX</span>
                </div>
              </div>
            )}
          >
            <p>No link do cliente aparecem o QR Code e o copia e cola com o valor do orçamento. Ele paga no app do banco sem digitar chave nem valor, e o dinheiro cai direto na sua conta.</p>
          </Parada>

          <Parada
            id="baixa" titulo="Você dá baixa e vê o mês"
            peca={(
              <div className="vd-papel vd-fin">
                <div className="vd-fin-tot">
                  <p><span>Recebido em dezembro</span><b>{brl(800)}</b></p>
                  <p><span>A receber</span><b>{brl(1250)}</b></p>
                </div>
                <ul>
                  <li><span>Marina Souza<small>Nº 0042</small></span><b>{brl(480)}</b><em className="pago">Recebido 09/12 · PIX</em></li>
                  <li><span>Condomínio Jardim<small>Nº 0041</small></span><b>{brl(1250)}</b><em>A receber</em></li>
                  <li><span>Padaria Bom Pão<small>Nº 0039</small></span><b>{brl(320)}</b><em className="pago">Recebido 08/12 · Dinheiro</em></li>
                </ul>
              </div>
            )}
          >
            <p>Marque como recebido e pronto: o financeiro mostra o que entrou no mês e quem ainda falta pagar, sem planilha.</p>
          </Parada>
        </section>

        <section className="vd-ramos-sec" id="ramos" aria-labelledby="t-ramos">
          <div className="vd-sec-cab">
            <h2 id="t-ramos">Já começa falando a língua do seu ramo</h2>
            <p>Escolha o ramo ao criar a conta: o laudo e o catálogo chegam prontos. Toque num ramo para ver.</p>
          </div>
          <Ramos />
        </section>

        <section className="vd-mais" aria-labelledby="t-mais">
          <h2 id="t-mais">E o resto do dia a dia</h2>
          <ul>
            <li><b>Equipe.</b> Cada técnico com o próprio login, vendo só as ordens dele.</li>
            <li><b>Laudo técnico em A4.</b> Ensaios, resultados e fotos da peça, pronto para PDF.</li>
            <li><b>Propostas comerciais</b> para instalações e contratos maiores.</li>
            <li><b>Clientes</b> com o histórico de tudo o que já foi feito.</li>
            <li><b>Sua marca</b> no topo de cada documento: logo, CNPJ e WhatsApp.</li>
            <li><b>Dados separados por empresa</b>, com Termos de uso e Política de privacidade.</li>
          </ul>
        </section>

        <section className="vd-preco" id="preco" aria-labelledby="t-preco">
          <div className="vd-preco-folha">
            <h2 id="t-preco">Um preço, tudo incluído</h2>
            <p className="vd-preco-val"><b>{PRECO_MENSAL}</b><span>por mês, por empresa</span></p>
            <ul>
              <li>Ordens de serviço e laudos sem limite</li>
              <li>Link do cliente com aprovação, assinatura e PIX</li>
              <li>Catálogo, financeiro e modelos do seu ramo</li>
              <li>Equipe com login para cada técnico</li>
            </ul>
            <a href="/cadastro" className="vd-btn vd-btn-p vd-btn-g vd-preco-cta">Testar grátis por {DIAS_TESTE} dias {Ico.seta}</a>
            <p className="vd-preco-nota">Sem cartão de crédito. No fim do teste, você decide se assina.</p>
          </div>
          <div className="vd-perguntas">
            <h2>Perguntas</h2>
            {PERGUNTAS.map(([p, r]) => (
              <details key={p}>
                <summary>{p}</summary>
                <p>{r}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="vd-fecha" aria-labelledby="t-fecha">
          <h2 id="t-fecha">A próxima ordem de serviço já pode sair assim.</h2>
          <div className="vd-acoes">
            <a href="/cadastro" className="vd-btn vd-btn-p vd-btn-g">Criar minha conta grátis {Ico.seta}</a>
            <a href={linkZap} target="_blank" rel="noopener noreferrer" className="vd-zap">{Ico.zap} {FORNECEDOR.zap}</a>
          </div>
        </section>
      </main>

      <footer className="vd-rodape">
        <Logo escuro altura={24} />
        <span>{FORNECEDOR.razao} · CNPJ {FORNECEDOR.cnpj} · {FORNECEDOR.cidade}</span>
        <nav aria-label="Rodapé">
          <a href="/termos">Termos de uso</a>
          <a href="/privacidade">Privacidade</a>
          <a href="/login">Entrar</a>
        </nav>
      </footer>
    </div>
  );
}
