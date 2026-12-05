import Lista from '@/components/Lista';
import { listarRelatorios } from '@/lib/store';
import { exigirLogin } from '@/lib/sessao';

export const dynamic = 'force-dynamic';
// só as telas internas podem ser instaladas como app (a página do cliente abre direto no navegador)
export const metadata = { title: 'Laudos e orçamentos', manifest: '/manifest.webmanifest' };

export default async function Laudos() {
  await exigirLogin();
  const relatorios = await listarRelatorios();
  return <Lista inicial={relatorios} />;
}
