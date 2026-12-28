import Menu from '@/components/Menu';
import CobrancaConfig from '@/components/CobrancaConfig';
import { exigirDono } from '@/lib/sessao';
import { lerCobranca } from '@/lib/store';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Cobrança automática', manifest: '/manifest.webmanifest' };

export default async function Pagina() {
  await exigirDono();
  const c = await lerCobranca().catch(() => null);
  return (
    <>
      <Menu />
      <main id="conteudo" className="lista" tabIndex={-1}>
        <CobrancaConfig inicial={{ ativo: !!c?.ativo, ambiente: c?.ambiente || 'producao', desde: c?.desde || null }} />
      </main>
    </>
  );
}
