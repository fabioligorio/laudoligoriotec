import Menu from '@/components/Menu';
import MinhaConta from '@/components/MinhaConta';
import { exigirLogin } from '@/lib/sessao';
import { empresaAtual } from '@/lib/empresaServidor';
import { lerConta, usuariosDaConta, lerUsuarioPorId } from '@/lib/store';
import { planoDa, codigoIndicacao } from '@/lib/plano';
import { LEGADO } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Minha conta', manifest: '/manifest.webmanifest' };

export default async function Pagina() {
  const s = await exigirLogin();
  const e = await empresaAtual();
  // assinatura e indicação: só o dono de uma conta cadastrada vê
  let assinatura = null;
  if (s.papel === 'dono' && s.conta !== LEGADO) {
    const [c, pessoas] = await Promise.all([lerConta(s.conta).catch(() => null), usuariosDaConta(s.conta).catch(() => [])]);
    if (c) assinatura = { plano: planoDa(c), pessoas: pessoas.filter((p) => p.ativo !== false).length, indicacoes: (c.indicacoes || []).length, codigo: codigoIndicacao(c.id) };
  }
  const u = s.admin ? null : await lerUsuarioPorId(s.usuario).catch(() => null);
  return (
    <>
      <Menu />
      <main id="conteudo" className="lista" tabIndex={-1}>
        <MinhaConta eu={{ nome: s.nome || '', email: s.email || '', papel: s.papel, admin: !!s.admin }} empresa={e.nome} assinatura={assinatura} doisFatores={u ? !!u.totp?.ativo : null} />
      </main>
    </>
  );
}
