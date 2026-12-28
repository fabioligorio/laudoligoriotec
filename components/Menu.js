'use client';
import { Fragment, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Logo } from './Marca';
import { usePessoa, useEmpresa } from './Empresa';
import { linkAtivar } from '@/lib/plano';
import NovoTrabalho, { abrirNovo } from './NovoTrabalho';

async function sair() {
  await fetch('/api/logout', { method: 'POST' });
  window.location.href = '/login';
}

// Ícones da barra inferior: traço único, 1.8, no mesmo desenho dos ícones da página inicial
const tr = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const Casa = () => <svg {...tr}><path d="M3.5 10.5 12 3.5l8.5 7" /><path d="M5.5 9v11h13V9" /><path d="M10 20v-5.5h4V20" /></svg>;
const Calendario = () => <svg {...tr}><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>;
const Prancheta = () => <svg {...tr}><rect x="5" y="4.5" width="14" height="16.5" rx="2" /><path d="M9 4.5V3h6v1.5M8.5 11h7M8.5 15h5" /></svg>;
const Pasta = () => <svg {...tr}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></svg>;
const Pontos = () => <svg {...tr}><circle cx="5.5" cy="12" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="18.5" cy="12" r="1.2" /></svg>;

const SECOES = [
  { href: '/', nome: 'Início', icone: Casa, fixa: true },
  { href: '/laudos', nome: 'Trabalhos', icone: Prancheta, fixa: true, tambem: ['/propostas', '/r'] },
  { href: '/solicitacoes', nome: 'Visitas', icone: Calendario, fixa: true, tambem: ['/agenda'] },
  { href: '/financeiro', nome: 'Financeiro', dono: true, tambem: ['/relatorios'] },
  { href: '/clientes', nome: 'Clientes' },
  { href: '/configuracoes', nome: 'Configurações', dono: true, tambem: ['/catalogo', '/empresa', '/equipe', '/modelo', '/cobranca'] },
  { href: '/painel', nome: 'Contas', painel: true },
  { href: '/conta', nome: 'Minha conta', so: 'celular' },
];

const dentro = (href, caminho) => caminho === href || caminho.startsWith(href + '/');
const ativa = (href, caminho) => (href === '/' ? caminho === '/' : dentro(href, caminho) || (SECOES.find((s) => s.href === href)?.tambem || []).some((t) => dentro(t, caminho)));

// Menu das telas internas: no computador, as seções no cabeçalho; no celular, barra fixa embaixo
// (Início, Visitas, Ordens de serviço, Propostas e "Mais" com o resto, Minha conta e Sair).
// O técnico não vê as seções só do dono (Financeiro, Minha empresa, Equipe).
export default function Menu() {
  const caminho = usePathname() || '/';
  const pessoa = usePessoa();
  const dono = !pessoa || pessoa.papel === 'dono';
  const SECOES_VISIVEIS = SECOES.filter((s) => (dono || !s.dono) && (!s.painel || pessoa?.painel));
  const empresa = useEmpresa();
  const [mais, setMais] = useState(false);
  const painel = useRef(null);
  const botao = useRef(null);
  const extras = SECOES_VISIVEIS.filter((s) => !s.fixa);
  const emExtra = extras.some((s) => ativa(s.href, caminho));

  useEffect(() => setMais(false), [caminho]);
  useEffect(() => {
    if (!mais) return;
    const fora = (e) => {
      if (!painel.current?.contains(e.target) && !botao.current?.contains(e.target)) setMais(false);
    };
    const tecla = (e) => {
      if (e.key === 'Escape') { setMais(false); botao.current?.focus(); }
    };
    document.addEventListener('pointerdown', fora);
    document.addEventListener('keydown', tecla);
    painel.current?.querySelector('a, button')?.focus();
    return () => {
      document.removeEventListener('pointerdown', fora);
      document.removeEventListener('keydown', tecla);
    };
  }, [mais]);

  const atual = (href) => (ativa(href, caminho) ? 'page' : undefined);

  return (
    <>
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <header className="topo">
        <div className="topo-in">
          <Link className="marca-link" href="/" aria-label="LigorioTec, início"><Logo escuro altura={34} /></Link>
          <nav className="menu-topo so-desktop" aria-label="Seções do sistema">
            {SECOES_VISIVEIS.filter((s) => s.so !== 'celular').map((s) => (
              <Link key={s.href} href={s.href} aria-current={atual(s.href)}>{s.nome}</Link>
            ))}
          </nav>
          <span className="sp" />
          <button type="button" className="btn primary so-desktop topo-novo" onClick={abrirNovo} aria-keyshortcuts="Alt+N">+ Novo</button>
          {/* quem está logado; em Minha conta ficam a senha e o Sair */}
          <Link className="btn ghost so-desktop topo-conta" href="/conta" aria-current={atual('/conta')} title="Minha conta e sair">
            {pessoa?.nome ? pessoa.nome.split(' ')[0] : 'Minha conta'}
          </Link>
        </div>
      </header>

      <NovoTrabalho />
      <AvisoPlano plano={pessoa?.plano} dono={dono} empresa={empresa.nome} />

      <nav className="so-mobile menu-baixo no-print" aria-label="Seções do sistema">
        {mais && (
          <div className="menu-mais" id="menu-mais" ref={painel}>
            {extras.map((s) => (
              <Link key={s.href} href={s.href} aria-current={atual(s.href)}>{s.nome}</Link>
            ))}
            <button type="button" onClick={sair}>Sair</button>
          </div>
        )}
        {SECOES_VISIVEIS.filter((s) => s.fixa).map(({ href, nome, icone: Icone }, i) => (
          <Fragment key={href}>
            {i === 2 && <button type="button" className="menu-novo" onClick={abrirNovo} aria-label="Novo: ordem de serviço, orçamento ou proposta"><b aria-hidden="true">+</b><span>Novo</span></button>}
            <Link href={href} aria-current={atual(href)}><Icone /><span>{nome}</span></Link>
          </Fragment>
        ))}
        <button
          ref={botao}
          type="button"
          aria-expanded={mais}
          aria-controls="menu-mais"
          className={emExtra ? 'ativo' : undefined}
          onClick={() => setMais((m) => !m)}
        >
          <Pontos /><span>Mais</span>
        </button>
      </nav>
    </>
  );
}

// Aviso do período: dias de teste que faltam, ou o sistema só para consulta quando vencer
function AvisoPlano({ plano, dono, empresa }) {
  if (!plano) return null;
  const { situacao, dias } = plano;
  let texto = '';
  // teste grátis: a faixa só aparece nos últimos 5 dias (antes disso, a situação fica em Minha conta)
  if (situacao === 'teste' && dias <= 5) texto = dias <= 1 ? 'Último dia do teste grátis.' : `Teste grátis: faltam ${dias} dias.`;
  else if (situacao === 'ativa' && dias != null && dias <= 5) texto = dias <= 1 ? 'A assinatura vence hoje.' : `A assinatura vence em ${dias} dias.`;
  else if (situacao === 'vencida') texto = 'O período terminou. O sistema está só para consulta: dá para ver tudo, mas não criar nem alterar.';
  else if (situacao === 'suspensa') texto = 'Conta suspensa. O sistema está só para consulta.';
  if (!texto) return null;
  const parado = situacao === 'vencida' || situacao === 'suspensa';
  return (
    <div className={'aviso-plano no-print' + (parado ? ' parado' : '')} role={parado ? 'alert' : 'status'}>
      <div className="aviso-plano-in">
        <span>{texto}</span>
        {dono ? (
          <a href={linkAtivar(empresa)} target="_blank" rel="noopener noreferrer">
            {situacao === 'suspensa' ? 'Falar com o suporte' : 'Ativar assinatura'}
          </a>
        ) : (
          parado && <span className="aviso-plano-dica">Fale com o dono da conta.</span>
        )}
      </div>
    </div>
  );
}
