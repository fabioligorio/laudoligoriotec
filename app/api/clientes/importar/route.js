import { NextResponse } from 'next/server';
import { tratarErros } from '@/lib/erros';
import { listarClientes, gravarCliente, gravarLinkCliente } from '@/lib/store';
import { validarCliente, novoTokenCliente, parecido } from '@/lib/clientes';
import { semDono } from '@/lib/sessao';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;
const MAX = 1000;

// Importa vários clientes de uma vez (da planilha). Quem já existe (mesmo nome ou WhatsApp) é pulado.
// body: { clientes: [{ nome, whatsapp, obs }] }
async function _POST(req) {
  const negado = await semDono();
  if (negado) return negado;
  const corpo = await req.json().catch(() => ({}));
  const lista = (Array.isArray(corpo?.clientes) ? corpo.clientes : []).slice(0, MAX);
  if (!lista.length) return NextResponse.json({ erro: 'Nenhum cliente na planilha.' }, { status: 400 });
  const existentes = await listarClientes();
  const ja = [...existentes];
  let criados = 0, repetidos = 0;
  const invalidos = [];
  for (const b of lista) {
    const { dados, erro } = validarCliente(b);
    if (erro) { invalidos.push(`${String(b?.nome || '?').slice(0, 40)}: ${erro}`); continue; }
    if (ja.some((c) => parecido(c, dados.nome, dados.whatsapp))) { repetidos++; continue; }
    const agora = new Date().toISOString();
    const c = { id: crypto.randomUUID(), ...dados, token: novoTokenCliente(), linkAtivo: true, criadoEm: agora, atualizadoEm: agora, origem: 'planilha' };
    await gravarCliente(c);
    await gravarLinkCliente(c.token, c.id);
    ja.push(c);
    criados++;
  }
  return NextResponse.json({ criados, repetidos, invalidos: invalidos.slice(0, 20), totalInvalidos: invalidos.length });
}

export const POST = tratarErros(_POST);
