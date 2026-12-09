# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Técnicos autônomos**: quem trabalha sozinho consertando e instalando (eletrodomésticos, motor de portão, CFTV, elétrica). Usa o sistema no celular, na casa do cliente ou no carro, entre um atendimento e outro.
- **Assistências técnicas pequenas**: empresas de conserto com alguns técnicos e um balcão, que precisam padronizar laudo, orçamento e acompanhamento.
- **Clientes finais desses técnicos**: recebem um link para ver o laudo ou a ordem de serviço, o orçamento, fotos e vídeos, e aprovar pelo WhatsApp. Não fazem login.

## Product Purpose

Sistema de ordens de serviço para técnicos: abre a OS de um equipamento (com laudo técnico) ou de um serviço sem equipamento específico, monta o orçamento e entrega tudo ao cliente em folha A4 (PDF) e num link próprio. Também organiza visitas, propostas comerciais, clientes e o financeiro do mês. Sucesso é o técnico mandar um documento profissional no mesmo dia do atendimento e o cliente aprovar sem ligação.

Hoje é usado pela própria LigorioTec. A LigorioTec passa a ser a **desenvolvedora** do software e quer oferecê-lo a outros técnicos.

## Positioning

Feito por um técnico que usa no dia a dia: o documento sai com cara de empresa organizada (laudo com ensaios e resultados, fotos da peça, orçamento numa página) e o cliente recebe um link com tudo, inclusive vídeos do diagnóstico e aprovação pelo WhatsApp.

## Operating Context

- Atendimento em campo, pelo celular; edição e PDF também no computador.
- O cliente recebe por WhatsApp; aprovação e lembretes acontecem por WhatsApp.
- Fluxo: visita (pedido público ou agendada) → OS (rascunho → aguardando autorização → concluído) → link do cliente → financeiro.

## Capabilities and Constraints

- OS por **Equipamento** (laudo técnico: reclamação, procedimentos, ensaios, diagnóstico, conclusão Aprovado/Reprovado) ou por **Serviço** (serviço solicitado, atividades, verificações, observações, conclusão Executado/Pendente).
- Orçamento com serviços, peças/materiais com foto, garantia, pagamento e prazo; PDF pela impressão do navegador.
- Link do cliente com laudo, orçamento, fotos e vídeos, nota fiscal, PIX; portal por cliente; formulário público de visita; propostas com aceite eletrônico.
- Hoje: uma empresa só, uma senha só (APP_PASSWORD), marca LigorioTec fixa no código, dados em Upstash Redis e fotos no Vercel Blob. Ainda **não** é multiempresa nem tem planos, preço ou cadastro próprio.
- Domínio atual mantido.

## Brand Commitments

- Marca LigorioTec conforme 02-Brandbook/brandbook-ligoriotec.md: preto (#0B0F0D) e Verde Conecta (#14E07A), Verde Profundo para texto verde em fundo claro, Space Grotesk 700 em títulos, Inter no texto, monograma LT, assinatura “Tecnologia que conecta.”.
- Voz: técnico de confiança, frases curtas, sem jargão de marketing; todo conteúdo termina com um próximo passo claro (WhatsApp).
- WhatsApp oficial para contato comercial e pedidos de teste: **(41) 93618-6432**.

## Evidence on Hand

- O próprio sistema funcionando: folhas A4 de laudo, ordem de serviço e orçamento; atendimento de exemplo (lavadora Electrolux LAC11, cliente Júlia) com fotos em public/exemplo/.
- Logos em public/ e 01-Marca/Logo-oficial.
- **Não existem**: depoimentos de clientes, número de usuários, preço, prazo de teste, garantias comerciais. A página só pode oferecer “pedir um teste”, sem prazo nem preço.

## Product Principles

1. O documento que o cliente recebe é o produto: precisa sair profissional sem esforço do técnico.
2. Celular primeiro: tudo tem que funcionar em campo, com uma mão.
3. Falar como técnico, não como software: termos do ofício, sem promessa vaga.
4. Só afirmar o que é verdade hoje; o que ainda não existe fica fora da página.
