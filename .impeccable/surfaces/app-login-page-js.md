---
version: 1
slug: "app-login-page-js"
primary_target: "app/login/page.js"
related_targets: ["app/globals.css"]
---

# Página de entrada (login + apresentação)

Mode: persuade. Rota /login (o middleware manda todo visitante sem sessão para cá).

Audience: técnicos autônomos e assistências técnicas pequenas que chegam pelo link ou indicação; e quem já usa e só quer entrar.
Action: pedir um teste pelo WhatsApp (41) 93618-6432; quem já usa digita a senha e entra.
Proof: o próprio documento que o sistema gera (OS / laudo em A4). Nada de depoimentos, números de clientes, prazo ou preço de teste: não existem.
Constraints: LigorioTec é a desenvolvedora; domínio mantido; formulário de senha atual (POST /api/login) intacto.

## Direction contract

THESIS: A página é a porta da oficina: entrar e conhecer convivem na mesma vista, sem que um empurre o outro para baixo da dobra. Recusa o login isolado num cartão centralizado e a landing de hero + fileira de cards iguais.

OWN-WORLD: Preto Ligorio (#0B0F0D) num painel de altura total à esquerda; Névoa (#F2F5F3) à direita. Verde Conecta só sobre preto (botão Entrar, foco, quadrado do monograma); Verde Profundo para ênfase sobre claro. Space Grotesk 700 nos títulos, Inter no resto. O marcador quadrado verde do monograma faz o papel de bullet e de título de seção da folha.

STORY: O visitante entende em uma frase que é um sistema de ordens de serviço para técnicos, vê a folha que o cliente recebe, acredita que sai profissional do celular, e pede o teste pelo WhatsApp. Quem já usa entra sem rolar.

FIRST VIEWPORT: Desktop: painel preto de ~30% (a terceira coluna, a da folha A4, precisa do espaço para o título caber em quatro linhas e o botão ficar na primeira tela) com logo no topo, "Entrar" e campo de senha centrados na altura, crédito LigorioTec no rodapé; coluna clara com título grande (~60px), uma frase de apoio, três itens com marcador verde, botão preto "Pedir um teste pelo WhatsApp" e o número; à direita dela, uma folha A4 de ordem de serviço desenhada em HTML, levemente girada. Celular: apresentação curta e botão do teste primeiro, login logo abaixo, folha depois.

FORM: Lado a lado, posição 6 da lista ordenada; seed:1932d85d23f8aacb. Assinatura: a folha da OS se "preenche" uma vez ao carregar (linhas entram em sequência e o carimbo EXECUTADO assenta por último); com prefers-reduced-motion, aparece pronta.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
