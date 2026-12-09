// Situações de um relatório.
// rascunho, aguardando e aprovado podem ser editados; concluido fica travado.
// aprovado: o cliente aprovou o orçamento (pelo link ou avisou), falta fazer o serviço.
export const STATUS = {
  rascunho: { rotulo: 'Rascunho', curto: 'Rascunho' },
  aguardando: { rotulo: 'Aguardando autorização', curto: 'Aguardando' },
  aprovado: { rotulo: 'Aprovado pelo cliente', curto: 'Aprovado' },
  concluido: { rotulo: 'Concluído', curto: 'Concluído' },
};

export const ORDEM_STATUS = ['rascunho', 'aguardando', 'aprovado', 'concluido'];

export const rotuloStatus = (s) => (STATUS[s] || STATUS.rascunho).rotulo;
export const editavel = (s) => s !== 'concluido';

// Tipo do atendimento: laudo + orçamento (padrão) ou só orçamento
export const TIPOS = {
  laudo: { rotulo: 'Laudo e orçamento', curto: 'Laudo + orçamento' },
  orcamento: { rotulo: 'Somente orçamento', curto: 'Só orçamento' },
};
export const soOrcamento = (r) => r?.tipo === 'orcamento';

// Categoria da ordem de serviço: sobre um equipamento (padrão, inclusive nos antigos)
// ou um serviço que não depende de um equipamento específico (instalação, manutenção de rede etc.)
export const CATEGORIAS = {
  equipamento: { rotulo: 'Equipamento', curto: 'Equipamento', desc: 'Verificar ou consertar um aparelho: máquina de lavar, motor de portão, geladeira…' },
  servico: { rotulo: 'Serviço', curto: 'Serviço', desc: 'Executar um serviço sem um equipamento específico: instalação, passagem de cabos, manutenção…' },
};
export const ehServico = (r) => r?.categoria === 'servico';
export const categoriaDe = (r) => (ehServico(r) ? 'servico' : 'equipamento');

// Nome do documento principal e do conjunto, conforme a categoria e o tipo
export function nomesDoc(r) {
  const serv = ehServico(r);
  const doc = serv ? 'Ordem de serviço' : 'Laudo';
  return {
    doc, // aba e cabeçalho
    docLongo: serv ? 'Ordem de serviço' : 'Laudo técnico',
    conjunto: soOrcamento(r) ? 'Somente orçamento' : `${doc} e orçamento`,
    curto: soOrcamento(r) ? 'Orçamento' : doc,
  };
}
