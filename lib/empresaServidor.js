import { cache } from 'react';
import { lerEmpresa } from './store';
import { completa } from './empresa';

// Dados da empresa lidos uma vez por requisição. Se o banco falhar, valem os padrões:
// a página do cliente nunca cai por causa disso.
export const empresaAtual = cache(async () => {
  try {
    return completa(await lerEmpresa());
  } catch (e) {
    console.error('empresa', e);
    return completa(null);
  }
});
