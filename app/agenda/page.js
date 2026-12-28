import Agenda from '@/components/Agenda';
import { listarVisitas, listarRelatorios } from '@/lib/store';
import { exigirLogin } from '@/lib/sessao';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Agenda', manifest: '/manifest.webmanifest' };

// Agenda: visitas marcadas e manutenções previstas, por semana ou por mês
export default async function Pagina() {
  await exigirLogin();
  const [vis, rel] = await Promise.all([listarVisitas().catch(() => []), listarRelatorios().catch(() => [])]);
  const eventos = [
    ...vis.filter((v) => v.agendaDia && v.status !== 'cancelada').map((v) => ({
      id: `v${v.id}`, dia: v.agendaDia, hora: v.agendaHora || '', tipo: v.status === 'realizada' ? 'feita' : 'visita',
      titulo: v.nome || 'Visita', det: [v.equipamento, v.bairro].filter(Boolean).join(' · '), href: `/solicitacoes?id=${encodeURIComponent(v.id)}`,
      confirmada: !!v.confirmadoEm,
    })),
    ...rel.filter((r) => r.manutencaoEm).map((r) => ({
      id: `m${r.id}`, dia: r.manutencaoEm, hora: '', tipo: 'manutencao', titulo: r.cliente || 'Cliente', det: `Manutenção: ${r.equip || ''}`.trim(), href: `/r/${r.id}`,
    })),
  ];
  return <Agenda eventos={eventos} />;
}
