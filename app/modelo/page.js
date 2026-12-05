import ModeloEditor from '@/components/ModeloEditor';
import { lerModelo } from '@/lib/store';
import { MODELO_PADRAO } from '@/lib/defaults';
import { exigirLogin } from '@/lib/sessao';

export const dynamic = 'force-dynamic';
// só as telas internas podem ser instaladas como app (a página do cliente abre direto no navegador)
export const metadata = { title: 'Modelo do laudo', manifest: '/manifest.webmanifest' };

export default async function PaginaModelo() {
  await exigirLogin();
  const modelo = { ...MODELO_PADRAO, ...((await lerModelo()) || {}) };
  return <ModeloEditor inicial={modelo} />;
}
