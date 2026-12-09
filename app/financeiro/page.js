import Financeiro from '@/components/Financeiro';
import { listarRelatorios } from '@/lib/store';
import { exigirDono } from '@/lib/sessao';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Financeiro', manifest: '/manifest.webmanifest' };

export default async function Pagina() {
  await exigirDono();
  const lista = await listarRelatorios();
  // concluídas e aprovadas: o que foi feito e o que ainda vai ser cobrado
  return <Financeiro inicial={lista.filter((r) => r.status === 'concluido' || r.status === 'aprovado')} />;
}
