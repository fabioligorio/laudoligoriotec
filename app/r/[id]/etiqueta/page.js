import { notFound } from 'next/navigation';
import Etiqueta from '@/components/Etiqueta';
import { lerRelatorio } from '@/lib/store';
import { exigirLogin } from '@/lib/sessao';
import { garantiaAte, numero, tituloDe } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Etiqueta do equipamento' };

// Etiqueta com QR para colar no equipamento: leva ao link do cliente (histórico, garantia, chamar o técnico)
export default async function Pagina({ params }) {
  params = await params;
  await exigirLogin();
  if (!/^[\w-]{8,64}$/.test(params.id || '')) notFound();
  const r = await lerRelatorio(params.id);
  if (!r) notFound();
  const token = r.compartilhar?.ativo ? r.compartilhar.token : '';
  return (
    <Etiqueta
      id={r.id} token={token} num={numero(r)} titulo={tituloDe(r)} serie={r.serie || ''}
      data={r.concluidoEm ? r.concluidoEm.slice(0, 10) : r.data} garantia={garantiaAte(r)}
    />
  );
}
