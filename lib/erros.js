import { NextResponse } from 'next/server';

// Envolve uma rota da API: conta vencida ou suspensa vira uma resposta clara (402)
// em vez de erro 500. Outros erros seguem como antes.
export const tratarErros = (fn) => async (...args) => {
  try {
    return await fn(...args);
  } catch (e) {
    if (e?.status === 402) return NextResponse.json({ erro: e.message, bloqueio: e.situacao }, { status: 402 });
    throw e;
  }
};
