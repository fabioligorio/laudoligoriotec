import Lista from '@/components/Lista';
import { listarRelatorios, listarPropostas } from '@/lib/store';
import { resumoProposta } from '@/lib/propostas';
import { exigirLogin } from '@/lib/sessao';

export const dynamic = 'force-dynamic';
// só as telas internas podem ser instaladas como app (a página do cliente abre direto no navegador)
export const metadata = { title: 'Trabalhos', manifest: '/manifest.webmanifest' };

// Uma lista só: ordens de serviço, orçamentos e propostas, separados pela etapa do trabalho
export default async function Laudos() {
  await exigirLogin();
  const [relatorios, propostas] = await Promise.all([
    listarRelatorios(),
    listarPropostas().then((l) => l.map(resumoProposta)).catch(() => []),
  ]);
  return <Lista inicial={relatorios} propostas={propostas} />;
}
