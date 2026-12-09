import { NextResponse } from 'next/server';
import { tratarErros } from '@/lib/erros';
import { put } from '@vercel/blob';
import { ehFoto } from '@/lib/seguranca';
import { semLogin } from '@/lib/sessao';

export const runtime = 'nodejs';

// Recebe uma foto já comprimida pelo navegador e devolve o endereço dela.
async function _POST(req) {
  const negado = await semLogin();
  if (negado) return negado;
  const fd = await req.formData().catch(() => null);
  const foto = fd?.get('foto');
  if (!foto || typeof foto === 'string') {
    return NextResponse.json({ erro: 'Nenhuma foto recebida.' }, { status: 400 });
  }
  if (foto.size > 4 * 1024 * 1024) {
    return NextResponse.json({ erro: 'Foto grande demais (máximo 4 MB).' }, { status: 413 });
  }

  const bytes = new Uint8Array(await foto.arrayBuffer());
  if (!ehFoto(bytes)) {
    return NextResponse.json({ erro: 'O arquivo enviado não é uma foto (JPG, PNG ou WebP).' }, { status: 415 });
  }
  // PNG e WebP mantêm o tipo (o logo da empresa pode ter fundo transparente)
  const tipo = bytes[0] === 0x89 ? { mime: 'image/png', ext: 'png' } : bytes[0] === 0x52 ? { mime: 'image/webp', ext: 'webp' } : { mime: 'image/jpeg', ext: 'jpg' };

  // Sem Blob configurado (uso local): guarda a foto dentro do próprio relatório.
  // Na Vercel, o Blob conectado cria BLOB_STORE_ID (login automático por OIDC);
  // projetos antigos usam BLOB_READ_WRITE_TOKEN.
  const temBlob = process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID;
  if (!temBlob) {
    if (process.env.VERCEL) {
      return NextResponse.json(
        { erro: 'O envio de fotos ainda não está ativo neste sistema. Fale com o suporte.' },
        { status: 500 }
      );
    }
    const b64 = Buffer.from(bytes).toString('base64');
    return NextResponse.json({ url: `data:${tipo.mime};base64,${b64}` });
  }

  try {
    const blob = await put(`fotos/${crypto.randomUUID()}.${tipo.ext}`, Buffer.from(bytes), {
      access: 'public',
      contentType: tipo.mime,
    });
    return NextResponse.json({ url: blob.url });
  } catch (e) {
    if (e?.status === 402) throw e; // conta bloqueada: resposta clara (tratarErros)
    console.error('upload', e);
    return NextResponse.json({ erro: 'Não foi possível gravar a foto. Tente de novo.' }, { status: 500 });
  }
}

export const POST = tratarErros(_POST);
