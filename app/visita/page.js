import { notFound } from 'next/navigation';
import VisitaForm from '@/components/VisitaForm';
import { EmpresaProvider } from '@/components/Empresa';
import { empresaDaConta } from '@/lib/empresaServidor';
import { lerConta, contaValida } from '@/lib/store';
import { LEGADO } from '@/lib/auth';

// lê os dados da empresa a cada acesso (nome, logo e WhatsApp mudam em Minha empresa)
export const dynamic = 'force-dynamic';

// Formulário público de pedido de visita. Cada empresa tem o seu: /visita?c=<conta>.
// Sem o "c", é o da LigorioTec (endereço que já circula desde antes das contas).
async function contaDoFormulario(searchParams) {
  const c = String((await searchParams)?.c || '');
  if (!c) return LEGADO;
  return contaValida(c) && (await lerConta(c)) ? c : null;
}

export async function generateMetadata({ searchParams }) {
  const conta = await contaDoFormulario(searchParams);
  if (!conta) return { title: 'Formulário não encontrado' };
  const e = await empresaDaConta(conta);
  return {
    title: { absolute: `Solicitar visita técnica · ${e.nome}` },
    description: `Peça uma visita técnica de avaliação da ${e.nome}.`,
  };
}

export default async function Pagina({ searchParams }) {
  const conta = await contaDoFormulario(searchParams);
  if (!conta) notFound();
  const e = await empresaDaConta(conta);
  return (
    <EmpresaProvider valor={e}>
      <VisitaForm conta={conta === LEGADO ? '' : conta} />
    </EmpresaProvider>
  );
}
