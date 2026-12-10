import { MODELO_PADRAO } from './defaults';

// Modelos prontos por ramo: os textos do laudo e da ordem de serviço, os serviços de sempre
// e um catálogo inicial (sem preço: cada empresa coloca o seu).
// O que não estiver no ramo vem do modelo padrão.

const L = (...linhas) => linhas.join('\n');
const S = (...nomes) => nomes.map((n) => [n, '']);

const COMUM = {
  gar: L('Garantia da peça: 90 dias (conforme fabricante)', 'Garantia da mão de obra: 90 dias'),
  garObs: '*A garantia não cobre mau uso, instalação incorreta ou fatores externos.',
  pag: 'Pagamento à vista, PIX ou cartão',
  prazo: 'a combinar após aprovação do orçamento.',
};

export const RAMOS = {
  geral: {
    nome: 'Vários serviços (faz-tudo)',
    desc: 'Elétrica, ar, portão, câmeras, eletrodomésticos e reparos',
    modelo: {
      icone: 'foto', alim: '',
      proc: L('Inspeção visual do equipamento.', 'Testes de funcionamento.', 'Verificação das conexões e da alimentação.', 'Identificação da causa do defeito.'),
      ensaios: L('Inspeção visual', 'Alimentação elétrica', 'Funcionamento', 'Conexões'),
      servicos: S('Diagnóstico técnico', 'Mão de obra de reparo'),
      servicosServico: S('Visita técnica', 'Mão de obra'),
      tDef: 'Peça atual (defeituosa)', tNew: 'Peça nova (substituição)',
    },
    servicos: ['Visita técnica', 'Diagnóstico técnico', 'Mão de obra de reparo', 'Mão de obra de instalação', 'Hora técnica adicional', 'Troca de tomada ou interruptor', 'Instalação de chuveiro', 'Instalação de luminária', 'Limpeza / higienização de split', 'Lubrificação e regulagem de portão', 'Instalação de câmera', 'Instalação de lavadora'],
    pecas: ['Disjuntor', 'Tomada', 'Resistência de chuveiro', 'Capacitor', 'Controle remoto de portão'],
  },

  'linha-branca': {
    nome: 'Linha branca',
    desc: 'Lavadoras, geladeiras, micro-ondas, fogões',
    modelo: {
      icone: 'lavadora', alim: '127 V / 60 Hz',
      proc: L(
        'Teste de funcionamento em todos os programas e ciclos.',
        'Medição de tensão na tomada e na placa eletrônica.',
        'Teste do motor, do capacitor e da resistência de aquecimento.',
        'Verificação da bomba de drenagem, da válvula de entrada e do pressostato.',
        'Inspeção de borrachas, mangueiras e vedação da porta.',
      ),
      ensaios: L('Alimentação elétrica', 'Placa eletrônica', 'Motor', 'Resistência', 'Bomba de drenagem', 'Vedação da porta'),
      servicos: S('Diagnóstico técnico do equipamento', 'Mão de obra de substituição'),
      tDef: 'Peça atual (defeituosa)', tNew: 'Peça nova (substituição)',
    },
    servicos: ['Visita técnica', 'Diagnóstico técnico do equipamento', 'Mão de obra de substituição', 'Limpeza e revisão geral', 'Instalação de lavadora', 'Recarga de gás da geladeira'],
    pecas: ['Placa eletrônica', 'Motor', 'Capacitor', 'Bomba de drenagem', 'Válvula de entrada de água', 'Correia', 'Termostato', 'Resistência', 'Magnetron', 'Borracha da porta'],
  },

  ar: {
    nome: 'Ar-condicionado e refrigeração',
    desc: 'Split, janela, câmaras frias, refrigeração comercial',
    modelo: {
      icone: 'ar', alim: '220 V / 60 Hz',
      proc: L(
        'Medição das pressões de sucção e descarga.',
        'Medição de corrente do compressor e do ventilador.',
        'Medição da temperatura de insuflamento e de retorno.',
        'Teste do capacitor e da placa eletrônica.',
        'Verificação de vazamentos nas conexões.',
        'Inspeção da limpeza das serpentinas e do dreno.',
      ),
      ensaios: L('Pressão de sucção', 'Pressão de descarga', 'Corrente do compressor', 'Temperatura de insuflamento', 'Capacitor', 'Dreno'),
      servicos: S('Diagnóstico técnico', 'Mão de obra de reparo'),
      procServico: L('Avaliação do local de instalação.', 'Fixação das unidades e passagem da tubulação.', 'Vácuo e teste de estanqueidade.', 'Carga de gás e teste de funcionamento.', 'Orientação ao cliente sobre o uso e a limpeza dos filtros.'),
      ensaiosServico: L('Vácuo', 'Estanqueidade', 'Pressões de trabalho', 'Temperatura de insuflamento', 'Dreno'),
      servicosServico: S('Instalação de split', 'Material de instalação (tubulação e cabos)'),
      tDef: 'Peça atual (defeituosa)', tNew: 'Peça nova (substituição)',
      gar: L('Garantia da peça: 90 dias (conforme fabricante)', 'Garantia da mão de obra e da instalação: 90 dias'),
    },
    servicos: ['Visita técnica', 'Diagnóstico técnico', 'Limpeza / higienização de split', 'Instalação de split até 12.000 BTUs', 'Instalação de split acima de 12.000 BTUs', 'Carga de gás', 'Desinstalação', 'Manutenção preventiva (PMOC)'],
    pecas: ['Capacitor', 'Placa eletrônica', 'Gás refrigerante R410A (kg)', 'Gás refrigerante R22 (kg)', 'Tubulação de cobre (metro)', 'Motor ventilador', 'Sensor de temperatura', 'Controle remoto'],
  },

  portao: {
    nome: 'Portões automáticos',
    desc: 'Motores de portão, interfones, fechaduras',
    modelo: {
      icone: 'foto', alim: '220 V / 60 Hz',
      proc: L(
        'Teste de abertura e fechamento completo.',
        'Verificação da central e do receptor.',
        'Medição de tensão e do capacitor do motor.',
        'Inspeção de cremalheira, engrenagens e roldanas.',
        'Regulagem dos fins de curso e da embreagem.',
      ),
      ensaios: L('Abertura e fechamento', 'Central', 'Capacitor', 'Fins de curso', 'Cremalheira e engrenagens', 'Controles'),
      servicos: S('Diagnóstico técnico', 'Mão de obra de reparo'),
      procServico: L('Avaliação do portão e do local.', 'Instalação do motor e da cremalheira.', 'Ligação e programação da central.', 'Regulagem dos fins de curso.', 'Cadastro dos controles e teste final.'),
      ensaiosServico: L('Abertura e fechamento', 'Fins de curso', 'Controles cadastrados', 'Segurança (reversão)'),
      servicosServico: S('Instalação de motor de portão', 'Material de instalação'),
      tDef: 'Peça atual (defeituosa)', tNew: 'Peça nova (substituição)',
    },
    servicos: ['Visita técnica', 'Diagnóstico técnico', 'Manutenção preventiva', 'Lubrificação e regulagem', 'Instalação de motor deslizante', 'Instalação de motor basculante', 'Cadastro de controles'],
    pecas: ['Central', 'Capacitor', 'Cremalheira (metro)', 'Engrenagem', 'Controle remoto', 'Fim de curso', 'Motor completo', 'Receptor'],
  },

  cftv: {
    nome: 'Câmeras e segurança',
    desc: 'CFTV, alarmes, cerca elétrica, controle de acesso',
    modelo: {
      icone: 'foto', alim: '12 V (fonte)',
      proc: L('Verificação das imagens de todas as câmeras.', 'Teste da fonte e da alimentação.', 'Inspeção de conectores e cabeamento.', 'Verificação da gravação e do disco do DVR/NVR.', 'Teste do acesso remoto pelo celular.'),
      ensaios: L('Imagem das câmeras', 'Fonte de alimentação', 'Conectores', 'Gravação / HD', 'Acesso remoto'),
      servicos: S('Diagnóstico técnico', 'Mão de obra de reparo'),
      procServico: L('Levantamento dos pontos com o cliente.', 'Passagem de cabos e fixação das câmeras.', 'Instalação e configuração do DVR/NVR.', 'Configuração do acesso pelo celular.', 'Teste de imagem e gravação com o cliente.'),
      ensaiosServico: L('Imagem das câmeras', 'Gravação', 'Acesso remoto', 'Organização dos cabos'),
      servicosServico: S('Instalação por câmera', 'Configuração do DVR e acesso remoto', 'Material (cabos e conectores)'),
      tDef: 'Situação encontrada', tNew: 'Equipamentos e materiais',
      tDefServico: 'Situação encontrada no local', tNewServico: 'Equipamentos e materiais',
    },
    servicos: ['Visita técnica', 'Instalação por câmera', 'Configuração de DVR/NVR', 'Configuração de acesso remoto', 'Manutenção preventiva', 'Instalação de alarme', 'Instalação de cerca elétrica'],
    pecas: ['Câmera', 'DVR / NVR', 'HD para DVR', 'Fonte 12 V', 'Cabo coaxial (metro)', 'Conector BNC', 'Balun', 'Caixa de passagem', 'Sensor de alarme', 'Bateria'],
  },

  eletrica: {
    nome: 'Elétrica',
    desc: 'Instalações e manutenção elétrica residencial e predial',
    modelo: {
      icone: 'foto', alim: '127 / 220 V',
      proc: L('Medição de tensão nos circuitos.', 'Teste de isolamento e de continuidade.', 'Verificação de disjuntores e do quadro de distribuição.', 'Inspeção de emendas, tomadas e interruptores.', 'Teste do aterramento e do DR.'),
      ensaios: L('Tensão', 'Isolamento', 'Disjuntores', 'Aterramento', 'Dispositivo DR'),
      servicos: S('Diagnóstico técnico', 'Mão de obra'),
      procServico: L('Avaliação do local e da carga prevista.', 'Execução da instalação conforme a NBR 5410.', 'Identificação dos circuitos no quadro.', 'Testes de funcionamento e de segurança.', 'Orientação ao cliente.'),
      ensaiosServico: L('Tensão', 'Disjuntores', 'Aterramento', 'Funcionamento', 'Identificação no quadro'),
      servicosServico: S('Visita técnica', 'Mão de obra', 'Material elétrico'),
      tDef: 'Situação encontrada', tNew: 'Materiais utilizados',
      tDefServico: 'Situação encontrada no local', tNewServico: 'Materiais utilizados',
    },
    servicos: ['Visita técnica', 'Troca de tomada ou interruptor', 'Instalação de chuveiro', 'Instalação de luminária', 'Troca de disjuntor', 'Montagem de quadro de distribuição', 'Instalação de DR', 'Passagem de fiação (ponto)'],
    pecas: ['Disjuntor', 'Dispositivo DR', 'Tomada', 'Interruptor', 'Cabo flexível 2,5 mm² (metro)', 'Cabo flexível 4 mm² (metro)', 'Resistência de chuveiro', 'Luminária LED'],
  },

  informatica: {
    nome: 'Informática e celulares',
    desc: 'Computadores, notebooks, celulares, redes',
    modelo: {
      icone: 'foto', alim: 'Fonte original',
      proc: L('Teste de ligar e da fonte de alimentação.', 'Diagnóstico de hardware (memória, armazenamento, tela).', 'Verificação do sistema e de vírus.', 'Teste de bateria e de carregamento.', 'Backup dos dados, quando possível.'),
      ensaios: L('Alimentação', 'Memória', 'Armazenamento', 'Tela', 'Bateria', 'Sistema'),
      servicos: S('Diagnóstico técnico', 'Mão de obra'),
      procServico: L('Levantamento do que o cliente precisa.', 'Instalação e configuração.', 'Testes de funcionamento.', 'Orientação ao cliente.'),
      ensaiosServico: L('Funcionamento', 'Conexão com a internet', 'Configuração'),
      servicosServico: S('Visita técnica', 'Configuração de rede / Wi-Fi'),
      tDef: 'Peça atual (defeituosa)', tNew: 'Peça nova (substituição)',
      gar: L('Garantia da peça: 90 dias (conforme fabricante)', 'Garantia do serviço: 90 dias', 'Dados: faça backup; não nos responsabilizamos por perda de dados.'),
    },
    servicos: ['Diagnóstico técnico', 'Formatação com backup', 'Limpeza interna', 'Troca de tela', 'Troca de bateria', 'Troca de conector de carga', 'Configuração de rede / Wi-Fi', 'Remoção de vírus'],
    pecas: ['SSD', 'Memória RAM', 'Tela', 'Bateria', 'Conector de carga', 'Fonte / carregador', 'Teclado', 'Pasta térmica'],
  },
};

export const ORDEM_RAMOS = ['geral', 'linha-branca', 'ar', 'portao', 'cftv', 'eletrica', 'informatica'];
export const ramoValido = (r) => (RAMOS[r] ? r : 'geral');

// Modelo completo do ramo (os campos que faltarem vêm do padrão)
export function modeloDoRamo(ramo) {
  const r = RAMOS[ramoValido(ramo)];
  return { ...MODELO_PADRAO, ...COMUM, ...r.modelo };
}

// Catálogo inicial do ramo: nomes sem preço
export function catalogoDoRamo(ramo) {
  const r = RAMOS[ramoValido(ramo)];
  const id = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
  return [
    ...r.servicos.map((nome) => ({ id: id(), tipo: 'servico', nome, valor: '' })),
    ...r.pecas.map((nome) => ({ id: id(), tipo: 'peca', nome, valor: '' })),
  ];
}

// Campos de texto que o ramo traz (o resto do modelo, como técnico e WhatsApp, é da empresa)
export const CAMPOS_DO_RAMO = ['icone', 'alim', 'proc', 'ensaios', 'servicos', 'tDef', 'tNew', 'gar', 'garObs', 'pag', 'prazo', 'procServico', 'ensaiosServico', 'servicosServico', 'tDefServico', 'tNewServico'];
