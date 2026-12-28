'use client';
import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Logo, Simbolo } from './Marca';
import { RAMOS, ORDEM_RAMOS, modeloDoRamo } from '@/lib/ramos';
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
function Folha({ paga = false }) {
  return (
    <div className={'fx vd-fx' + (paga ? ' vd-fx-paga' : '')} aria-hidden="true">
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
      {paga && (
        <div className="vd-fx-carimbos">
          <div className="fx-carimbo"><small>STATUS</small><span>{Ico.ok} EXECUTADO</span></div>
          <div className="fx-carimbo"><small>PAGO</small><span>PIX · 09/12</span></div>
        </div>
      )}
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
// QR Code de demonstração: lido no celular, mostra só um texto (não é um PIX de verdade)
function QrExemplo() {
  const [src, setSrc] = useState('');
  useEffect(() => {
    QRCode.toDataURL('Exemplo do sistema de ordens de serviço LigorioTec. Este código não é um PIX.', { margin: 0, width: 220, color: { dark: '#0B0F0D', light: '#ffffff' } })
      .then(setSrc).catch(() => {});
  }, []);
  return (
    <span className="vd-qr-box">
      {src ? <img className="vd-qr" src={src} alt="" width="110" height="110" /> : <span className="vd-qr vd-qr-falta">QR Code</span>}
      <span className="vd-qr-selo">Exemplo</span>
    </span>
  );
}

// etapas que o status da OS percorre ao rolar a página
const ETAPAS = [
  { id: 'abrir', rotulo: 'Aberta' },
  { id: 'orcar', rotulo: 'Orçamento enviado' },
  { id: 'aprovar', rotulo: 'Aprovada e assinada' },
  { id: 'receber', rotulo: 'Paga no PIX' },
  { id: 'baixa', rotulo: 'Baixa no financeiro' },
];

function Parada({ id, titulo, children, peca, lado, descricao }) {
  return (
    <section className={'vd-parada' + (lado ? ' vd-inv' : '')} id={`p-${id}`} data-etapa={id} aria-labelledby={`t-${id}`}>
      <div className="vd-parada-txt">
        <h3 id={`t-${id}`}>{titulo}</h3>
        {children}
      </div>
      <div className="vd-parada-peca">{peca}{descricao && <p className="sr">{descricao}</p>}</div>
    </section>
  );
}

// o técnico faz-tudo marca o que ele faz e vê o catálogo se montar
const OFICIOS = ORDEM_RAMOS.filter((k) => k !== 'geral');
function Ramos() {
  const [sel, setSel] = useState(['eletrica', 'ar', 'portao']);
  const alternar = (k) => setSel((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]));
  const grupos = OFICIOS.filter((k) => sel.includes(k)).map((k) => ({ k, nome: RAMOS[k].nome, itens: RAMOS[k].servicos.filter((n) => !/^Visita técnica$|^Diagnóstico técnico/.test(n)).slice(0, 3) }));
  // nomes repetidos entre ramos (como Visita técnica) entram uma vez só
  const total = new Set(OFICIOS.filter((k) => sel.includes(k)).flatMap((k) => [...RAMOS[k].servicos, ...RAMOS[k].pecas])).size;
  return (
    <div className="vd-ramos">
      <div>
        <p className="vd-ramos-pergunta" id="o-que-faz">O que você faz?</p>
        <div className="vd-ramos-lista" role="group" aria-labelledby="o-que-faz">
          {OFICIOS.map((k) => (
            <button key={k} type="button" aria-pressed={sel.includes(k)} className={sel.includes(k) ? 'on' : ''} onClick={() => alternar(k)}>
              <b>{RAMOS[k].nome}</b><span>{RAMOS[k].desc}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="vd-ramo-folha" aria-live="polite">
        <p className="vd-ramo-cab">Seu catálogo · <b>{grupos.length ? `${total} serviços e peças, sem preço` : 'marque o que você faz'}</b></p>
        {grupos.length === 0 && <p className="vd-ramo-vazio">Marque ao lado os serviços que você faz e veja o catálogo se montar.</p>}
        {grupos.map((g) => (
          <div key={g.k} className="vd-ramo-grupo">
            <h3>{g.nome}</h3>
            <p className="vd-chips">{g.itens.map((n) => <span key={n}>{n}</span>)}<span className="vd-chip-mais">e mais {RAMOS[g.k].servicos.length + RAMOS[g.k].pecas.length - g.itens.length}</span></p>
          </div>
        ))}
        <p className="vd-ramo-nota">Os preços são seus. Cada ramo também traz os textos do laudo, como os ensaios do ar-condicionado e os testes do portão.</p>
      </div>
    </div>
  );
}

const PERGUNTAS = [
  ['Preciso instalar alguma coisa?', 'Não. O sistema abre no navegador do celular ou do computador. No celular, dá para colocar na tela inicial e usar como um aplicativo.'],
  ['O meu cliente precisa baixar algo ou criar conta?', 'Não. Ele recebe um link pelo WhatsApp e ali vê a ordem de serviço, as fotos e os vídeos, aprova o orçamento, assina com o dedo e paga pelo PIX.'],
  ['Faço de tudo um pouco. Serve para mim?', 'Serve. Ao criar a conta, escolha Vários serviços (faz-tudo): o catálogo já começa com serviços de elétrica, ar, portão, câmeras e eletrodomésticos. Na tela Modelo, um clique traz a lista completa de serviços e peças de cada ramo.'],
  ['Nem todo serviço tem um aparelho. E aí?', 'Abra uma ordem de serviço sem equipamento: instalação, troca de tomada, passagem de fiação. O laudo técnico fica para quando há um aparelho com defeito.'],
  ['Preciso ter CNPJ?', 'Não. Nos documentos sai o seu CPF ou o seu CNPJ, o que você tiver.'],
  ['E se eu contratar um ajudante?', 'Em Equipe você convida o ajudante com login próprio. Ele vê só as ordens dele; você vê tudo, inclusive o financeiro.'],
  [`O que acontece depois dos ${DIAS_TESTE} dias?`, 'Para continuar criando e editando ordens, você assina. Nada é apagado, e os links que você já mandou continuam abrindo para os seus clientes.'],
  ['Funciona com sinal fraco?', 'Precisa de internet para salvar e para mandar o link ao cliente; o 4G do celular basta. A tela mostra quando a ordem foi salva e avisa antes de fechar se ainda há alteração não salva.'],
  ['Posso cancelar quando quiser?', 'Sim. Não tem fidelidade nem multa: basta não renovar a assinatura no mês seguinte.'],
  ['De quem são os dados?', 'Seus. Os dados de cada empresa ficam separados, você pode baixar uma cópia a qualquer momento e pedir a exclusão da conta quando quiser.'],
  ['Como pago a assinatura?', `Pelo PIX: ${PRECO_MENSAL} por mês no Essencial ou R$ 79,90 no Equipe (até 3 pessoas). No anual, você paga 10 meses e usa 12. Por enquanto a liberação é feita pela nossa equipe: você manda o comprovante pelo WhatsApp e a conta é liberada.`],
];

export default function Vendas() {
  // link de indicação (/conheca?ind=...): guarda para o cadastro
  useEffect(() => {
    try { const ind = new URLSearchParams(window.location.search).get('ind'); if (ind) localStorage.setItem('lt_ind', ind.slice(0, 24)); } catch {}
  }, []);
  const [etapa, setEtapa] = useState(0);
  // celular: botão fixo "Testar grátis" depois que o primeiro botão sai da tela
  const [fixo, setFixo] = useState(false);
  useEffect(() => {
    const alvo = document.querySelector('.vd-btn-g');
    const fim = document.querySelector('.vd-rodape');
    if (!alvo) return;
    let passou = false, noFim = false;
    const ver = () => setFixo(passou && !noFim);
    const io = new IntersectionObserver(([e]) => { passou = !e.isIntersecting && e.boundingClientRect.top < 0; ver(); });
    const io2 = new IntersectionObserver(([e]) => { noFim = e.isIntersecting; ver(); });
    io.observe(alvo);
    if (fim) io2.observe(fim);
    return () => { io.disconnect(); io2.disconnect(); };
  }, []);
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
            <a href="#ramos">Serviços</a>
            <a href="#preco">Preço</a>
          </nav>
          <a href="/login" className="vd-entrar">Entrar</a>
          <a href="/cadastro" className="vd-btn vd-btn-p vd-barra-cta">Testar grátis</a>
        </div>
      </header>

      <main>
        <section className="vd-abre" aria-labelledby="t-abre">
          <div className="vd-abre-txt">
            <h1 id="t-abre">Você resolve de tudo. A papelada, o sistema resolve.</h1>
            <p className="vd-lead">
              Para o técnico que trabalha por conta: ar-condicionado de manhã, portão à tarde, tomada no fim do dia.
              Abra a OS no celular, mande o orçamento com os seus preços, e o cliente aprova, assina e paga pelo PIX.
            </p>
            <div className="vd-acoes">
              <a href="/cadastro" className="vd-btn vd-btn-p vd-btn-g">Testar grátis por {DIAS_TESTE} dias {Ico.seta}</a>
              <a href={linkZap} target="_blank" rel="noopener noreferrer" className="vd-zap">{Ico.zap} Tirar dúvida no WhatsApp<span className="sr"> (abre o WhatsApp)</span></a>
            </div>
            <p className="vd-preco-linha">Sem cartão para testar. Depois, <a href="#preco"><b>{PRECO_MENSAL}</b> por mês</a>.</p>
          </div>
          <div className="vd-abre-demo">
            <Folha />
            <p className="sr">Exemplo: ordem de serviço Nº 0042 de um split que não gela, com orçamento de {brl(TOTAL)}, e o link que o cliente recebe no celular para aprovar e pagar com PIX.</p>
            <Celular className="vd-cel-abre">
              <p className="vd-cel-os">Ordem de serviço <b>Nº 0042</b></p>
              <p className="vd-cel-val"><span>Orçamento</span><b>{brl(TOTAL)}</b></p>
              <span className="vd-cel-btn">Aprovar orçamento</span>
              <span className="vd-cel-btn vd-cel-btn-2">Pagar com PIX</span>
            </Celular>
            <p className="vd-legenda">Exemplo de ordem de serviço e do link que o cliente recebe</p>
          </div>
        </section>

        <section className="vd-percurso" id="percurso" aria-labelledby="t-percurso" ref={percurso}>
          <div className="vd-sec-cab" data-etapa="abrir">
            <h2 id="t-percurso">Uma ordem de serviço, do começo ao fim</h2>
            <p>Hoje é o split da Marina, que liga mas não gela. Amanhã pode ser um portão ou um chuveiro: o caminho é o mesmo. Dados de exemplo.</p>
          </div>

          <div className="vd-status" aria-hidden="true" ref={status}>
            <span className="vd-status-os">OS 0042<em>{etapa + 1}/{ETAPAS.length}</em></span>
            <ol>
              {ETAPAS.map((e, i) => (
                <li key={e.id} className={i < etapa ? 'feito' : i === etapa ? 'agora' : ''}>{e.rotulo}</li>
              ))}
            </ol>
          </div>

          <Parada
            id="abrir" descricao="Exemplo: pedido de visita de Marina Souza, split de 12.000 BTUs que liga mas não gela, virando a ordem de serviço Nº 0042." titulo="O pedido chega e a OS abre com número"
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
            id="orcar" descricao="Exemplo: busca “capa” no catálogo encontra o capacitor de 35 µF por R$ 85,00; o orçamento soma capacitor, carga de gás e mão de obra, total de R$ 480,00." lado titulo="O orçamento sai com os seus preços"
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
            id="aprovar" descricao="Exemplo: no celular, a cliente digita o nome, assina com o dedo e o orçamento fica aprovado em 09/12 às 14:32." titulo="O cliente aprova e assina pelo link"
            peca={(
              <Celular className="vd-cel-assina vd-assinar">
                <p className="vd-cel-os">Aprovar orçamento · <b>{brl(TOTAL)}</b></p>
                <span className="vd-cel-campo">Marina Souza</span>
                <span className="vd-cel-assin"><span>Marina Souza</span></span>
                <span className="vd-cel-ok">{Ico.ok} Aprovado em 09/12 às 14:32</span>
              </Celular>
            )}
          >
            <p>Sem ligação, sem papel. Ele abre o link no WhatsApp, vê fotos, vídeos e o orçamento, e aprova com o nome e a assinatura. A OS muda sozinha para aprovada, e a assinatura vai para a folha.</p>
          </Parada>

          <Parada
            id="receber" descricao="Exemplo: QR Code e botão para copiar o código PIX, com o valor de R$ 480,00 já preenchido." lado titulo="O PIX já vem com o valor"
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
            id="baixa" descricao="Exemplo: financeiro de dezembro com R$ 800,00 recebidos e R$ 1.250,00 a receber, listando cada ordem." titulo="Você dá baixa e vê o mês"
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
            <h2 id="t-ramos">Tudo o que você faz, num catálogo só</h2>
            <p>Elétrica, ar, portão, câmeras, eletrodomésticos: os serviços e peças de cada um já vêm escritos. Você só coloca o seu preço.</p>
          </div>
          <Ramos />
        </section>

        <section className="vd-dia" aria-labelledby="t-dia">
          <div className="vd-dia-txt">
            <h2 id="t-dia">Um dia, quatro serviços diferentes. Uma tela só.</h2>
            <p>Os pedidos de visita chegam pelo seu link e entram na agenda. No Início você vê para onde vai agora, quem está esperando orçamento e o que já dá para cobrar.</p>
            <p className="vd-dia-mais">Também no sistema: laudo técnico em A4 com ensaios e fotos da peça, propostas para instalações maiores, clientes com o histórico de cada atendimento e a sua logo em cada documento.</p>
          </div>
          <div className="vd-papel vd-dia-tela">
            <p className="vd-papel-cab">Próximas visitas · quinta-feira</p>
            <ul>
              <li><time>08:00</time><span><b>Troca de disjuntor</b><small>Seu Antônio · Boa Vista</small></span></li>
              <li><time>10:30</time><span><b>Limpeza de split</b><small>Marina Souza · Água Verde</small></span></li>
              <li><time>14:00</time><span><b>Portão não fecha</b><small>Condomínio Jardim · Portão</small></span></li>
              <li><time>16:30</time><span><b>Câmera sem imagem</b><small>Padaria Bom Pão · Centro</small></span></li>
            </ul>
            <p className="sr">Exemplo: agenda de quinta-feira com troca de disjuntor às 8h, limpeza de split às 10h30, portão que não fecha às 14h e câmera sem imagem às 16h30.</p>
          </div>
        </section>

        <section className="vd-preco" id="preco" aria-labelledby="t-preco">
          <div className="vd-preco-folha">
            <h2 id="t-preco">Preço simples, tudo incluído</h2>
            <p className="vd-preco-val"><b>{PRECO_MENSAL}</b><span>por mês no plano Essencial, para quem trabalha sozinho. Com CPF ou CNPJ.</span></p>
            <ul>
              <li>Ordens de serviço e laudos sem limite</li>
              <li>Link do cliente com aprovação, assinatura, opcionais e PIX</li>
              <li>Sinal antes do serviço, garantia, lembretes de manutenção e relatórios</li>
              <li>Tem técnicos? Plano Equipe: R$ 79,90 por mês para até 3 pessoas</li>
              <li>No anual, 12 meses pelo preço de 10</li>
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
          <div className="vd-fecha-txt">
            <h2 id="t-fecha">A OS da Marina terminou assim: aprovada, assinada e paga.</h2>
            <p>A sua próxima pode sair do mesmo jeito, ainda hoje.</p>
            <div className="vd-acoes">
              <a href="/cadastro" className="vd-btn vd-btn-p vd-btn-g">Testar grátis por {DIAS_TESTE} dias {Ico.seta}</a>
              <a href={linkZap} target="_blank" rel="noopener noreferrer" className="vd-zap">{Ico.zap} Chamar no WhatsApp · {FORNECEDOR.zap}<span className="sr"> (abre o WhatsApp)</span></a>
            </div>
          </div>
          <div className="vd-fecha-folha">
            <Folha paga />
            <p className="sr">Exemplo: a ordem de serviço Nº 0042 pronta, com as duas assinaturas e os carimbos de executado e pago por PIX em 09/12.</p>
          </div>
        </section>
      </main>

      <a href="/cadastro" className={'vd-fixo' + (fixo ? ' on' : '')} aria-hidden={!fixo} tabIndex={fixo ? 0 : -1}>
        Testar grátis por {DIAS_TESTE} dias
      </a>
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
