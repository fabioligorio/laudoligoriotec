import { NextResponse } from 'next/server';
import { semPainel, resumoDasContas } from '@/lib/painel';
import { lerConta, gravarConta, esquecerConta } from '@/lib/store';
import { DIAS_INDICACAO } from '@/lib/plano';

export const dynamic = 'force-dynamic';

const DIA = 86400000;
// soma dias a partir do que for mais tarde: hoje ou o fim atual
const somar = (iso, dias) => new Date(Math.max(Date.now(), Date.parse(iso) || 0) + dias * DIA).toISOString();

export async function GET() {
  const negado = await semPainel();
  if (negado) return negado;
  return NextResponse.json({ contas: await resumoDasContas() });
}

// body: { id, acao: 'estender' | 'pagar' | 'suspender' | 'reativar' | 'plano' | 'obs', dias?, obs?, plano? }
export async function PATCH(req) {
  const negado = await semPainel();
  if (negado) return negado;
  const b = await req.json().catch(() => ({}));
  const c = await lerConta(String(b.id || ''));
  if (!c) return NextResponse.json({ erro: 'Conta não encontrada.' }, { status: 404 });
  const dias = Math.round(Number(b.dias));
  const novo = { ...c, atualizadoEm: new Date().toISOString() };

  if (b.acao === 'estender' || b.acao === 'pagar') {
    if (!(dias >= 1 && dias <= 400)) return NextResponse.json({ erro: 'Informe de 1 a 400 dias.' }, { status: 400 });
    if (b.acao === 'estender') {
      novo.testeAte = somar(c.testeAte, dias);
      if (novo.situacao !== 'ativa') novo.situacao = 'teste';
    } else {
      novo.pagoAte = somar(c.pagoAte, dias);
      novo.situacao = 'ativa';
      novo.pagamentos = [...(c.pagamentos || []), { em: novo.atualizadoEm, dias }].slice(-60);
      // primeiro pagamento de quem veio por indicação: quem indicou ganha 1 mês (uma vez por indicado)
      if (c.indicadoPor && !c.bonusIndicacao && !(c.pagamentos || []).length) {
        const ind = await lerConta(c.indicadoPor).catch(() => null);
        if (ind && ind.id !== c.id) {
          const ativo = Date.parse(ind.pagoAte || '') > Date.now() || ind.situacao === 'ativa';
          const premio = { ...ind, atualizadoEm: novo.atualizadoEm, indicacoes: [...(ind.indicacoes || []), { conta: c.id, nome: c.nome, em: novo.atualizadoEm }].slice(-100) };
          if (ativo) premio.pagoAte = somar(ind.pagoAte, DIAS_INDICACAO); else premio.testeAte = somar(ind.testeAte, DIAS_INDICACAO);
          await gravarConta(premio);
          esquecerConta(ind.id);
          novo.bonusIndicacao = novo.atualizadoEm;
        }
      }
    }
  } else if (b.acao === 'suspender') {
    novo.situacaoAntes = c.situacao === 'suspensa' ? c.situacaoAntes : c.situacao;
    novo.situacao = 'suspensa';
  } else if (b.acao === 'reativar') {
    novo.situacao = c.situacaoAntes && c.situacaoAntes !== 'suspensa' ? c.situacaoAntes : (c.pagoAte ? 'ativa' : 'teste');
  } else if (b.acao === 'plano') {
    novo.plano = b.plano === 'equipe' ? 'equipe' : 'essencial';
  } else if (b.acao === 'obs') {
    novo.obs = String(b.obs ?? '').slice(0, 500);
  } else {
    return NextResponse.json({ erro: 'Ação inválida.' }, { status: 400 });
  }

  await gravarConta(novo);
  esquecerConta(c.id);
  return NextResponse.json({ contas: await resumoDasContas() });
}
