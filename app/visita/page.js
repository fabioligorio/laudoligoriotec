import VisitaForm from '@/components/VisitaForm';

import { empresaAtual } from '@/lib/empresaServidor';

// lê os dados da empresa a cada acesso (nome, logo e WhatsApp mudam em Minha empresa)
export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  const e = await empresaAtual();
  return {
    title: { absolute: `Solicitar visita técnica · ${e.nome}` },
    description: `Peça uma visita técnica de avaliação da ${e.nome}.`,
  };
}

export default function Pagina() {
  return <VisitaForm />;
}
