import './globals.css';
import { EmpresaProvider, PessoaProvider } from '@/components/Empresa';
import { sessaoAtual } from '@/lib/sessao';
import { lerConta } from '@/lib/store';
import { estadoConta } from '@/lib/plano';
import { LEGADO } from '@/lib/auth';
import { empresaAtual } from '@/lib/empresaServidor';

export const metadata = {
  title: { default: 'LigorioTec · Sistema', template: '%s · LigorioTec' },
  robots: { index: false, follow: false },
};

export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#0B0F0D' };

export default async function RootLayout({ children }) {
  const [empresa, s] = await Promise.all([empresaAtual(), sessaoAtual().catch(() => null)]);
  // situação da conta (teste, ativa, vencida): aparece no aviso do topo das telas internas
  const plano = s && s.conta !== LEGADO ? estadoConta(await lerConta(s.conta).catch(() => null)) : null;
  const pessoa = s ? { nome: s.nome, papel: s.papel, admin: !!s.admin, plano, painel: s.conta === LEGADO && s.papel === 'dono' } : null;
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;700&family=Inter:wght@400;500;600;700&family=Allura&display=swap"
        />
      </head>
      <body><PessoaProvider valor={pessoa}><EmpresaProvider valor={empresa}>{children}</EmpresaProvider></PessoaProvider></body>
    </html>
  );
}
