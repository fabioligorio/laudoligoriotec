import Solicitacoes from '@/components/Solicitacoes';
import { listarVisitas } from '@/lib/store';
import { exigirLogin, sessaoAtual } from '@/lib/sessao';
import { LEGADO } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Solicitações de visita', manifest: '/manifest.webmanifest' };

export default async function Pagina() {
  await exigirLogin();
  const { conta } = await sessaoAtual();
  // formulário público de pedido de visita: cada empresa tem o seu
  const formulario = conta === LEGADO ? '/visita' : `/visita?c=${conta}`;
  return <Solicitacoes inicial={await listarVisitas()} formulario={formulario} />;
}
