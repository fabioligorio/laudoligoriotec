import Relatorios from '@/components/Relatorios';
import { listarRelatorios, usuariosDaConta } from '@/lib/store';
import { exigirDono } from '@/lib/sessao';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Relatórios', manifest: '/manifest.webmanifest' };

export default async function Pagina() {
  const s = await exigirDono();
  const [lista, pessoas] = await Promise.all([listarRelatorios(), usuariosDaConta(s.conta).catch(() => [])]);
  const equipe = Object.fromEntries((pessoas || []).map((p) => [p.id, p.nome]));
  return <Relatorios inicial={lista} equipe={equipe} />;
}
