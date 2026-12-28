import Inicio from '@/components/Inicio';
import { listarRelatorios, listarVisitas, listarPropostas, listarClientes, lerCatalogo } from '@/lib/store';
import { estoqueBaixo } from '@/lib/catalogo';
import { empresaAtual } from '@/lib/empresaServidor';
import { resumoProposta, STATUS_PROPOSTA } from '@/lib/propostas';
import { dataDoConcluido, noPeriodo } from '@/lib/periodo';
import { zapDoCliente, STATUS_VISITA } from '@/lib/visitas';
import { rotuloStatus } from '@/lib/status';
import { brl } from '@/lib/format';
import { exigirLogin } from '@/lib/sessao';
import { LEGADO } from '@/lib/auth';

export const dynamic = 'force-dynamic';
// só as telas internas podem ser instaladas como app (a página do cliente abre direto no navegador)
export const metadata = { manifest: '/manifest.webmanifest' };

// Uma fonte que falha vira null (a tela mostra "não foi possível carregar"), nunca uma lista vazia
const seguro = (p) => p.then((v) => v, (e) => { console.error('Início:', e); return null; });
// Saudação, data e hora no horário de Brasília, calculadas aqui: a tela já chega pronta, sem trocar texto
const FUSO = 'America/Sao_Paulo';
function cabecalho(agora) {
  const hora = Number(new Intl.DateTimeFormat('pt-BR', { hour: 'numeric', hourCycle: 'h23', timeZone: FUSO }).format(agora));
  const dia = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: FUSO }).format(agora);
  return {
    saudacao: hora < 5 ? 'Boa noite' : hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite',
    dia: dia.charAt(0).toUpperCase() + dia.slice(1),
    atualizado: new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: FUSO }).format(agora),
  };
}
// data AAAA-MM-DD em Brasília, daqui a N dias
const diaISO = (agora, mais = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: FUSO }).format(new Date(agora.getTime() + mais * 86400000));
// mais antigo primeiro dentro do mesmo grupo de urgência
const porUrgencia = (a, b) => (a.grupo - b.grupo) || String(a.quando || '').localeCompare(String(b.quando || ''));
// busca sem acento e sem maiúsculas
const normal = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const digitos = (s) => String(s || '').replace(/\D/g, '');

export default async function Pagina() {
  const sessao = await exigirLogin();
  const [rel, vis, props, clis] = await Promise.all([
    seguro(listarRelatorios()), seguro(listarVisitas()), seguro(listarPropostas()), seguro(listarClientes()),
  ]);
  const prop = props && props.map(resumoProposta);
  const agora = new Date();
  const hoje = diaISO(agora);

  // ---- primeiros passos da conta nova (só o dono de conta nova vê; some quando tudo estiver feito) ----
  let passos = null;
  if (sessao.papel === 'dono' && sessao.conta !== LEGADO && rel) {
    const [emp, cat] = await Promise.all([empresaAtual().catch(() => null), seguro(lerCatalogo())]);
    passos = [
      { id: 'empresa', feito: !!(emp?.pixChave && (emp?.logo || emp?.documento)), href: '/empresa', titulo: 'Complete os dados da empresa', texto: 'Logo, CNPJ ou CPF e chave PIX: saem no documento e no link do cliente.' },
      { id: 'catalogo', feito: !!cat?.itens?.some((i) => i.valor !== '' && i.valor != null), href: '/catalogo', titulo: 'Coloque os seus preços no Catálogo', texto: 'Os serviços e peças do seu ramo já estão lá. Falta o preço de cada um.' },
      { id: 'ordem', feito: rel.length > 0, href: '/laudos?novo=1', titulo: 'Abra a primeira ordem de serviço', texto: 'Pode ser de teste: um cliente com o seu nome e um equipamento qualquer.' },
      { id: 'link', feito: rel.some((r) => ['aguardando', 'aprovado', 'concluido'].includes(r.status)), href: '/laudos', titulo: 'Mande o link para você mesmo', texto: 'Na aba Cliente, gere o link e envie pelo WhatsApp para o seu número. Veja o que o cliente vê.' },
    ];
    if (passos.every((p) => p.feito)) passos = null;
  }

  // ---- etapas ----
  const laudos = rel && {
    rascunho: rel.filter((r) => r.status === 'rascunho').length,
    aguardando: rel.filter((r) => r.status === 'aguardando').length,
    aprovados: rel.filter((r) => r.status === 'aprovado').length,
  };
  const visitas = vis && {
    novas: vis.filter((v) => v.status === 'nova').length,
    agendadas: vis.filter((v) => v.status === 'agendada').length,
  };
  const propostas = prop && {
    rascunho: prop.filter((p) => p.status === 'rascunho').length,
    enviadas: prop.filter((p) => p.status === 'enviada').length,
    aprovadas: prop.filter((p) => p.status === 'aprovada').length,
  };
  const doMes = rel && rel.filter((r) => r.status === 'concluido' && noPeriodo(dataDoConcluido(r), 'mes'));
  const financeiro = doMes && {
    total: doMes.reduce((a, r) => a + (r.servicos || 0) + (r.produtos || 0), 0),
    servicos: doMes.length,
  };

  // ---- estoque baixo (só o dono cuida do catálogo) ----
  let estoque = null;
  if (sessao.papel === 'dono') {
    const cat = await seguro(lerCatalogo());
    const baixos = (cat?.itens || []).filter(estoqueBaixo);
    if (baixos.length) estoque = { qtd: baixos.length, nomes: baixos.slice(0, 3).map((x) => `${x.nome} (${x.estoque})`) };
  }

  // ---- próximas visitas: para onde você vai (as que já passaram da data aparecem primeiro, para marcar como feitas) ----
  const agendadas = (vis || [])
    .filter((v) => v.status === 'agendada' && v.agendaDia)
    .sort((a, b) => `${a.agendaDia} ${a.agendaHora || ''}`.localeCompare(`${b.agendaDia} ${b.agendaHora || ''}`));
  const proximas = agendadas.slice(0, 4).map((v) => ({
    id: v.id, nome: v.nome, dia: v.agendaDia, hora: v.agendaHora || '', equipamento: v.equipamento,
    bairro: v.bairro, endereco: [v.endereco, v.bairro, v.cidade].filter(Boolean).join(', '),
    zap: zapDoCliente(v.whatsapp), confirmada: !!v.confirmadoEm, passou: v.agendaDia < hoje, link: !!v.token,
  }));

  // ---- o que está esperando: com você / com o cliente ----
  const qual = (r) => (r.tipo === 'orcamento' ? 'Orçamento' : r.categoria === 'servico' ? 'Ordem de serviço' : 'Laudo');
  const adiado = (x) => !!x.adiadoAte && x.adiadoAte >= hoje;
  // telefone do laudo: do cliente cadastrado ou da visita que originou o atendimento
  const zapCli = new Map((clis || []).map((c) => [c.id, c.whatsapp]));
  const zapVis = new Map((vis || []).map((v) => [v.id, v.whatsapp]));
  const zapDoLaudo = (r) => zapDoCliente(zapCli.get(r.clienteId)) || zapDoCliente(zapVis.get(r.visitaId));

  const comVoce = [
    ...(vis || []).filter((v) => v.status === 'nova').map((v) => ({
      chave: `v${v.id}`, grupo: 0, tipo: 'Visita nova', nome: v.nome, detalhe: [v.equipamento, v.bairro].filter(Boolean).join(' · '),
      href: `/solicitacoes?id=${encodeURIComponent(v.id)}`, quando: v.criadoEm,
      acao: { tipo: 'visita', id: v.id, zap: zapDoCliente(v.whatsapp) },
    })),
    // o cliente aprovou: agora é fazer o serviço (vai para o topo)
    ...(rel || []).filter((r) => r.status === 'aprovado').map((r) => ({
      chave: `r${r.id}`, grupo: 0, tipo: `${qual(r)} · Aprovado: executar`, nome: r.cliente, detalhe: r.equip, href: `/r/${r.id}`,
      quando: r.aprovacao?.em || r.atualizadoEm,
    })),
    // o cliente recusou um aditivo: precisa conversar ou cancelar
    ...(rel || []).filter((r) => r.aditivo?.status === 'recusado' && !r.pagamento).map((r) => ({
      chave: `ar${r.id}`, grupo: 0, tipo: 'Aditivo recusado pelo cliente', nome: r.cliente,
      detalhe: [`R$ ${brl(r.aditivo.valor)}`, r.aditivo.obs && `“${r.aditivo.obs}”`].filter(Boolean).join(' · '), href: `/r/${r.id}`, quando: r.aditivo.em,
    })),
    ...(rel || []).filter((r) => r.status === 'rascunho').map((r) => ({
      chave: `r${r.id}`, grupo: adiado(r) ? 2 : 1, tipo: `${qual(r)} · Rascunho`, nome: r.cliente, detalhe: r.equip, href: `/r/${r.id}`,
      quando: r.atualizadoEm, adiadoAte: adiado(r) ? r.adiadoAte : null, acao: { tipo: 'rascunho', fonte: 'laudo', id: r.id },
    })),
    // manutenção programada chegando (15 dias antes) e o cliente ainda não foi chamado
    ...(rel || []).filter((r) => r.manutencaoEm && r.manutencaoEm <= diaISO(agora, 15) && !(r.manutAvisadaEm && r.manutAvisadaEm.slice(0, 10) >= diaISO(new Date(Date.parse(`${r.manutencaoEm}T12:00:00Z`)), -30))).map((r) => ({
      chave: `m${r.id}`, grupo: r.manutencaoEm < hoje ? 0 : 1, tipo: `Manutenção ${r.manutencaoEm < hoje ? 'atrasada' : 'chegando'}: chamar o cliente`, nome: r.cliente,
      detalhe: [r.equip, `prevista para ${r.manutencaoEm.split('-').reverse().join('/')}`].filter(Boolean).join(' · '), href: `/r/${r.id}`,
      quando: `${r.manutencaoEm}T12:00:00Z`, semIdade: true, lembradoEm: r.manutAvisadaEm,
      acao: { tipo: 'manutencao', id: r.id, num: r.num, equip: r.equip, servico: r.categoria === 'servico', token: r.linkToken, zap: zapDoLaudo(r) },
    })),
    ...(prop || []).filter((p) => p.status === 'rascunho').map((p) => ({
      chave: `p${p.id}`, grupo: adiado(p) ? 2 : 1, tipo: 'Proposta · Rascunho', nome: p.cliente, detalhe: p.titulo, href: `/propostas/${p.id}`,
      quando: p.atualizadoEm, adiadoAte: adiado(p) ? p.adiadoAte : null, acao: { tipo: 'rascunho', fonte: 'proposta', id: p.id },
    })),
  ].sort(porUrgencia); // visitas novas primeiro (esfriam rápido), depois rascunhos; os adiados por último

  const vencendo = diaISO(agora, 3);
  const comCliente = [
    ...(rel || []).filter((r) => r.status === 'aguardando').map((r) => ({
      chave: `r${r.id}`, grupo: 1, tipo: `${qual(r)} · Com o cliente`, nome: r.cliente, detalhe: r.equip, href: `/r/${r.id}`,
      quando: r.enviadoEm || r.atualizadoEm, lembradoEm: r.lembradoEm,
      acao: { tipo: 'laudo', id: r.id, num: r.num, equip: r.equip, servico: r.categoria === 'servico', token: r.linkToken, zap: zapDoLaudo(r) },
    })),
    ...(prop || []).filter((p) => p.status === 'enviada').map((p) => ({
      chave: `p${p.id}`, grupo: p.validaAte && p.validaAte <= vencendo ? 0 : 1, tipo: 'Proposta · Com o cliente', nome: p.cliente, detalhe: p.titulo,
      href: `/propostas/${p.id}`, quando: p.enviadaEm || p.atualizadoEm, vence: p.validaAte, lembradoEm: p.lembradoEm,
      acao: { tipo: 'proposta', id: p.id, num: p.num, titulo: p.titulo, vence: p.validaAte, token: p.linkToken, zap: zapDoCliente(p.clienteZap) || zapDoCliente(zapCli.get(p.clienteId)) },
    })),
    // aditivo lançado depois da aprovação, esperando o cliente confirmar
    ...(rel || []).filter((r) => r.aditivo?.status === 'pendente' && !r.pagamento).map((r) => ({
      chave: `ap${r.id}`, grupo: 1, tipo: 'Aditivo · Com o cliente', nome: r.cliente, detalhe: `+ R$ ${brl(r.aditivo.valor)} · ${r.equip}`,
      href: `/r/${r.id}`, quando: r.aditivo.em,
    })),
  ].sort(porUrgencia); // propostas vencendo em até 3 dias primeiro; depois o mais antigo, que pede cobrança

  // concluído e ainda não pago: o dinheiro que falta entrar (o mais antigo primeiro)
  const aReceberLista = (rel || []).filter((r) => r.status === 'concluido' && !r.pagamento && r.total > 0)
    .sort((a, b) => String(a.concluidoEm || '').localeCompare(String(b.concluidoEm || '')));
  const falta = (r) => Math.max(0, r.total - (r.sinalPago?.valor || 0));
  // aprovado com sinal combinado e ainda não pago: cobrar o sinal para começar
  const sinais = (rel || []).filter((r) => r.status === 'aprovado' && r.sinalPct > 0 && !r.sinalPago && !r.pagamento && r.total > 0).map((r) => {
    const v = Math.round(r.total * r.sinalPct) / 100;
    return {
      chave: `sn${r.id}`, grupo: 0, tipo: `${qual(r)} · Aprovado, sinal a receber`, nome: r.cliente, detalhe: `Sinal R$ ${brl(v)} (${r.sinalPct}%) · ${r.equip}`,
      href: `/r/${r.id}`, quando: r.aprovacao?.em || r.atualizadoEm, valor: v,
      acao: { tipo: 'cobrar', sinal: true, id: r.id, num: r.num, total: v, token: r.linkToken, zap: zapDoLaudo(r) },
    };
  });
  const aReceber = [...sinais, ...aReceberLista.map((r) => ({
    chave: `rc${r.id}`, grupo: 0, tipo: `${qual(r)} · Concluído, a receber`, nome: r.cliente, detalhe: `R$ ${brl(falta(r))}${r.sinalPago ? ' (já pagou o sinal)' : ''} · ${r.equip}`,
    href: `/r/${r.id}`, quando: r.concluidoEm || r.atualizadoEm, valor: falta(r),
    acao: { tipo: 'cobrar', id: r.id, num: r.num, total: falta(r), token: r.linkToken, zap: zapDoLaudo(r) },
  }))];
  const aReceberTotal = aReceber.reduce((s, x) => s + x.valor, 0);

  // uma lista só falha inteira se nenhuma das fontes dela carregou; senão mostra o que veio e avisa o que faltou
  const faltaVoce = [[vis, 'visitas'], [rel, 'laudos'], [prop, 'propostas']].filter(([x]) => x === null).map(([, n]) => n);
  const faltaCliente = [[rel, 'laudos'], [prop, 'propostas']].filter(([x]) => x === null).map(([, n]) => n);

  // ---- busca: um índice enxuto de tudo, para achar um cliente que ligou ----
  // txt: texto sem acento; dig: só os dígitos (telefone e número, do jeito que vierem colados)
  const telLaudo = (r) => zapCli.get(r.clienteId) || zapVis.get(r.visitaId) || '';
  const telProp = (p) => p.clienteZap || zapCli.get(p.clienteId) || '';
  const busca = [
    ...(clis || []).map((c) => ({ chave: `c${c.id}`, tipo: 'Cliente', nome: c.nome, detalhe: c.whatsapp || '', href: `/clientes/${c.id}`, zap: zapDoCliente(c.whatsapp), txt: [c.nome, c.whatsapp] })),
    ...(vis || []).map((v) => ({ chave: `v${v.id}`, tipo: `Visita · ${(STATUS_VISITA[v.status] || STATUS_VISITA.nova).rotulo}`, nome: v.nome, detalhe: [v.equipamento, v.bairro].filter(Boolean).join(' · '), href: `/solicitacoes?id=${encodeURIComponent(v.id)}`, zap: zapDoCliente(v.whatsapp), endereco: [v.endereco, v.bairro, v.cidade].filter(Boolean).join(', '), txt: [v.nome, v.equipamento, v.marca, v.bairro, v.endereco, v.whatsapp] })),
    ...(rel || []).map((r) => ({ chave: `r${r.id}`, tipo: `${qual(r)} · ${rotuloStatus(r.status)}`, nome: r.cliente, detalhe: [r.equip, r.num && `nº ${r.num}`].filter(Boolean).join(' · '), href: `/r/${r.id}`, zap: zapDoCliente(telLaudo(r)), txt: [r.cliente, r.equip, r.num, telLaudo(r)] })),
    ...(prop || []).map((p) => ({ chave: `p${p.id}`, tipo: `Proposta · ${(STATUS_PROPOSTA[p.status] || STATUS_PROPOSTA.rascunho).rotulo}`, nome: p.cliente, detalhe: [p.titulo, p.num && `nº ${p.num}`].filter(Boolean).join(' · '), href: `/propostas/${p.id}`, zap: zapDoCliente(telProp(p)), txt: [p.cliente, p.titulo, p.num, telProp(p)] })),
  ].map(({ txt, ...x }) => {
    const junto = txt.filter(Boolean).join(' ');
    return { ...x, txt: normal(junto), dig: txt.map(digitos).filter(Boolean).join(' ') }; // um bloco por campo: dígitos de campos diferentes não se juntam
  });

  // clientes que aparecem nos atendimentos, para não parecer que "nenhum cadastrado" é dado quebrado
  const atendidos = new Set([...(rel || []).map((r) => r.cliente), ...(prop || []).map((p) => p.cliente), ...(vis || []).map((v) => v.nome)]
    .map((n) => normal(n).trim()).filter(Boolean)).size;

  return (
    <Inicio
      geradoEm={agora.toISOString()}
      passos={passos}
      {...cabecalho(agora)}
      visitas={visitas}
      laudos={laudos}
      propostas={propostas}
      financeiro={financeiro}
      clientes={clis && clis.length}
      atendidos={atendidos}
      proximas={proximas}
      proximasTotal={agendadas.length}
      comVoce={comVoce.slice(0, 6)}
      comVoceTotal={comVoce.length}
      comVoceAdiados={comVoce.filter((x) => x.grupo === 2).length}
      aReceber={aReceber.slice(0, 6)}
      aReceberQtd={rel ? aReceber.length : null}
      aReceberTotal={aReceberTotal}
      comCliente={comCliente.slice(0, 6)}
      comClienteTotal={comCliente.length}
      busca={busca}
      faltaVoce={faltaVoce}
      faltaCliente={faltaCliente}
      estoque={estoque}
      falhou={[rel, vis, prop, clis].some((x) => x === null)}
      falhas={[[rel, 'ordens de serviço'], [vis, 'visitas'], [prop, 'propostas'], [clis, 'clientes']].filter(([x]) => x === null).map(([, nome]) => nome)}
    />
  );
}
