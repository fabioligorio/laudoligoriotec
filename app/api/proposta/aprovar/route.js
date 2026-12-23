import { NextResponse } from 'next/server';
import { propostaPorToken, gravarProposta, contarTentativa } from '@/lib/store';
import { vencida } from '@/lib/propostas';
import { gerarOrdemDaProposta } from '@/lib/ordemDaProposta';

export const dynamic = 'force-dynamic';

const ipDe = (req) =>
  (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';

// O cliente aprova a proposta pelo link (público, sem senha)
export async function POST(req) {
  const origem = req.headers.get('origin');
  if (origem && origem !== req.nextUrl.origin) {
    return NextResponse.json({ erro: 'Origem não permitida.' }, { status: 403 });
  }
  const ip = ipDe(req);
  const n = await contarTentativa(`proposta-aprovar:${ip}`, 3600).catch(() => 0);
  if (n > 20) return NextResponse.json({ erro: 'Muitas tentativas. Fale com a gente pelo WhatsApp.' }, { status: 429 });

  const { token, nome, contratante: cBruto } = await req.json().catch(() => ({}));
  const p = await propostaPorToken(String(token || ''));
  if (!p) return NextResponse.json({ erro: 'Link inválido.' }, { status: 404 });
  const quem = String(nome || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (quem.length < 3) return NextResponse.json({ erro: 'Digite o seu nome completo para aprovar.' }, { status: 400 });
  if (p.status === 'aprovada') return NextResponse.json({ aprovacao: { nome: p.aprovacao?.nome, em: p.aprovacao?.em, contratante: p.aprovacao?.contratante || null } });
  if (p.status === 'recusada') return NextResponse.json({ erro: 'Esta proposta foi encerrada. Fale com a gente pelo WhatsApp.' }, { status: 409 });
  if (vencida(p)) return NextResponse.json({ erro: 'A validade desta proposta terminou. Fale com a gente para atualizar.' }, { status: 409 });

  // com contrato: o cliente se identifica (vai para as "Partes" do contrato)
  let contratante = null;
  if (String(p.contrato || '').trim()) {
    const t = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
    const dig = (v) => String(v ?? '').replace(/\D/g, '');
    contratante = {
      razao: t(cBruto?.razao, 160), documento: t(cBruto?.documento, 30), endereco: t(cBruto?.endereco, 250),
      responsavel: quem, cpf: t(cBruto?.cpf, 20),
    };
    if (contratante.razao.length < 3) return NextResponse.json({ erro: 'Informe a razão social ou o nome do contratante.' }, { status: 400 });
    if (![11, 14].includes(dig(contratante.documento).length)) return NextResponse.json({ erro: 'Informe um CNPJ (14 números) ou CPF (11 números) válido.' }, { status: 400 });
    if (contratante.endereco.length < 8) return NextResponse.json({ erro: 'Informe o endereço completo do contratante.' }, { status: 400 });
    if (dig(contratante.cpf).length !== 11) return NextResponse.json({ erro: 'Informe o CPF de quem está aceitando (11 números).' }, { status: 400 });
  }

  const agora = new Date().toISOString();
  // fica registrado quem aprovou, quando e de qual endereço de internet
  const aprovacao = { nome: quem, em: agora, ip, navegador: String(req.headers.get('user-agent') || '').slice(0, 200), ...(contratante ? { contratante } : {}) };
  const aprovada = { ...p, status: 'aprovada', aprovacao, atualizadoEm: agora };
  await gravarProposta(aprovada, p.conta);
  // aceita: já vira ordem de serviço para executar (se falhar, dá para gerar depois pelo botão)
  await gerarOrdemDaProposta(aprovada, p.conta).catch((e) => console.error('ordem da proposta', e));
  return NextResponse.json({ aprovacao: { nome: quem, em: agora, contratante } });
}
