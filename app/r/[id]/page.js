import { notFound } from 'next/navigation';
import Editor from '@/components/Editor';
import { lerRelatorio, usuariosDaConta } from '@/lib/store';
import { exigirLogin } from '@/lib/sessao';

export const dynamic = 'force-dynamic';
// só as telas internas podem ser instaladas como app (a página do cliente abre direto no navegador)
export const metadata = { manifest: '/manifest.webmanifest' };

export default async function PaginaRelatorio({ params }) {
  params = await params;
  const s = await exigirLogin();
  if (!/^[\w-]{8,64}$/.test(params.id || '')) notFound();
  const r = await lerRelatorio(params.id);
  if (!r) notFound();
  // key força recarregar o editor ao trocar de relatório (ex.: depois de duplicar)
  // o dono escolhe quem atende: pessoas ativas da equipe (e ele mesmo, se entrou com a senha original)
  let equipe = null;
  if (s.papel === 'dono') {
    const pessoas = (await usuariosDaConta(s.conta)).filter((p) => p.ativo !== false);
    equipe = [
      ...(s.admin ? [{ id: 'admin', nome: 'Você (senha original)', papel: 'dono', voce: true }] : []),
      ...pessoas.map((p) => ({ id: p.id, nome: p.nome, papel: p.papel, voce: p.id === s.usuario })),
    ];
  }
  return <Editor key={r.id} inicial={r} equipe={equipe} />;
}
