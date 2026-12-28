// Mensagens prontas para avisar o cliente em cada etapa (WhatsApp)
import { numero, doQue, nomeParaSaudar, totalDoOrcamento, brl } from './format';
import { apresentacao } from './empresa';
import { restante, sinalPendente, valorSinal } from './sinal';

export const ETAPAS_AVISO = [
  { k: 'aprovado', rot: 'Aprovado: vamos começar', quando: (r) => r.status === 'aprovado' },
  { k: 'peca', rot: 'Esperando a peça chegar', quando: (r) => r.status === 'aprovado' },
  { k: 'andamento', rot: 'Serviço em andamento', quando: (r) => r.status === 'aprovado' },
  { k: 'pronto', rot: 'Serviço pronto', quando: (r) => r.status === 'concluido' },
  { k: 'avaliacao', rot: 'Pedir avaliação no Google', quando: (r, e) => r.status === 'concluido' && !!e?.avaliacao },
];

export function mensagemEtapa(k, r, e, url) {
  const ola = `Olá${r.cliente ? `, ${nomeParaSaudar(r.cliente)}` : ''}! ${apresentacao(e)}`;
  const num = ` (ordem nº ${numero(r)})`;
  const link = url ? `\n${url}` : '';
  switch (k) {
    case 'aprovado':
      return `${ola} Recebemos a sua aprovação${num}, obrigado! ${sinalPendente(r) ? `Para começar, o sinal fica em R$ ${brl(valorSinal(r))}: o PIX está no link.` : 'Já vamos dar andamento e aviso quando estiver pronto.'}${link}`;
    case 'peca':
      return `${ola} A peça para o serviço ${doQue(r)} já foi pedida${num}. Assim que chegar, aviso e combinamos o horário.`;
    case 'andamento':
      return `${ola} O serviço ${doQue(r)} está em andamento${num}. Aviso assim que terminar.`;
    case 'pronto': {
      const falta = r.pagamento?.em ? 0 : restante(r);
      return `${ola} O serviço ${doQue(r)} está pronto${num}.${falta > 0 ? ` O valor${r.sinalPago?.em ? ' que falta' : ''} ficou em R$ ${brl(falta)}, e o PIX está no link.` : ''} No link também estão o laudo, as fotos e a garantia.${link}`;
    }
    case 'avaliacao':
      return `${ola} Obrigado por confiar no nosso trabalho! Se puder, deixe uma avaliação no Google: leva um minuto e ajuda muito.\n${e?.avaliacao || ''}`;
    default:
      return `${ola}${link}`;
  }
}
// total para referência nas mensagens
export const totalMsg = (r) => brl(totalDoOrcamento(r));
