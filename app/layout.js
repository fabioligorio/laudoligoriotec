import './globals.css';
import { Inter, Space_Grotesk, Allura } from 'next/font/google';
import { EmpresaProvider, PessoaProvider } from '@/components/Empresa';
import { sessaoAtual } from '@/lib/sessao';
import { lerConta } from '@/lib/store';
import { estadoConta } from '@/lib/plano';
import { LEGADO } from '@/lib/auth';
import { empresaAtual } from '@/lib/empresaServidor';

// Fontes servidas pelo próprio sistema (mais rápido no 4G e sem mandar o endereço dos visitantes ao Google)
const fonteUi = Inter({ subsets: ['latin'], weight: ['400', '500', '600', '700'], display: 'swap', variable: '--fonte-ui' });
const fonteDisp = Space_Grotesk({ subsets: ['latin'], weight: ['500', '700'], display: 'swap', variable: '--fonte-disp' });
const fonteAssin = Allura({ subsets: ['latin'], weight: '400', display: 'swap', variable: '--fonte-assin' });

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
    <html lang="pt-BR" className={`${fonteUi.variable} ${fonteDisp.variable} ${fonteAssin.variable}`}>
      <body><PessoaProvider valor={pessoa}><EmpresaProvider valor={empresa}>{children}</EmpresaProvider></PessoaProvider></body>
    </html>
  );
}
