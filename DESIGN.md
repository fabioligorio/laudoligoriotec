---
name: LigorioTec Sistema
description: Ordens de serviço, laudos e orçamentos para técnicos, entregues em folha A4 e num link do cliente.
colors:
  preto-ligorio: "#0B0F0D"
  verde-conecta: "#14E07A"
  verde-conecta-hover: "#10c96c"
  verde-profundo: "#0A7A43"
  verde-suave: "#e4f8ee"
  nevoa: "#F2F5F3"
  papel: "#ffffff"
  tinta-suave: "#27302c"
  grafite: "#5A6660"
  cinza-claro: "#9AA7A0"
  linha: "#d6ddd9"
  linha-suave: "#e6ebe8"
  preto-elevado: "#1a211e"
  campo-escuro: "#141a17"
  borda-escura: "#2c3732"
  perigo: "#c62828"
  alerta: "#b45309"
  alerta-fundo: "#fdf0dc"
  alerta-tinta: "#8a4206"
typography:
  display:
    fontFamily: "Space Grotesk, Segoe UI, Arial, sans-serif"
    fontSize: "clamp(38px, 3.9vw, 58px)"
    fontWeight: 700
    lineHeight: 1.03
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Space Grotesk, Segoe UI, Arial, sans-serif"
    fontSize: "clamp(28px, 4vw, 40px)"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Space Grotesk, Segoe UI, Arial, sans-serif"
    fontSize: "20px"
    fontWeight: 700
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Inter, Segoe UI, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  body-lead:
    fontFamily: "Inter, Segoe UI, Arial, sans-serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Inter, Segoe UI, Arial, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    letterSpacing: "0.1em"
  document-body:
    fontFamily: "Inter, Segoe UI, Arial, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.5
  signature:
    fontFamily: "Allura, cursive"
    fontSize: "34px"
    fontWeight: 400
    lineHeight: 1
rounded:
  marker: "3px"
  sheet: "6px"
  control: "10px"
  control-lg: "12px"
  card: "14px"
  panel: "20px"
  pill: "99px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "16px"
  lg: "24px"
  xl: "28px"
components:
  button-primary:
    backgroundColor: "{colors.verde-conecta}"
    textColor: "{colors.preto-ligorio}"
    rounded: "{rounded.control}"
    padding: "9px 15px"
  button-primary-hover:
    backgroundColor: "{colors.verde-conecta-hover}"
  button-secondary:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.preto-ligorio}"
    rounded: "{rounded.control}"
    padding: "9px 15px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.tinta-suave}"
    rounded: "{rounded.control}"
    padding: "9px 15px"
  button-confirm:
    backgroundColor: "{colors.verde-profundo}"
    textColor: "{colors.papel}"
    rounded: "{rounded.control}"
    padding: "9px 15px"
  button-entry:
    backgroundColor: "{colors.verde-conecta}"
    textColor: "{colors.preto-ligorio}"
    rounded: "{rounded.control-lg}"
    height: "52px"
  button-cta-dark:
    backgroundColor: "{colors.preto-ligorio}"
    textColor: "{colors.papel}"
    rounded: "{rounded.card}"
    padding: "0 28px"
    height: "60px"
  input:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.preto-ligorio}"
    rounded: "{rounded.control}"
    padding: "9px 11px"
  input-on-black:
    backgroundColor: "{colors.campo-escuro}"
    textColor: "{colors.papel}"
    rounded: "{rounded.control-lg}"
    padding: "0 16px"
    height: "52px"
  chip:
    backgroundColor: "{colors.papel}"
    textColor: "{colors.tinta-suave}"
    rounded: "{rounded.pill}"
    padding: "7px 13px"
  chip-active:
    backgroundColor: "{colors.preto-ligorio}"
    textColor: "{colors.papel}"
  pill-concluido:
    backgroundColor: "{colors.verde-suave}"
    textColor: "{colors.verde-profundo}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  pill-aguardando:
    backgroundColor: "{colors.alerta-fundo}"
    textColor: "{colors.alerta-tinta}"
    rounded: "{rounded.pill}"
    padding: "4px 10px"
  card:
    backgroundColor: "{colors.papel}"
    rounded: "{rounded.card}"
  topbar:
    backgroundColor: "{colors.preto-ligorio}"
    textColor: "{colors.papel}"
    height: "64px"
---

# Design System: LigorioTec Sistema

## Overview

**Creative North Star: "The Signed Work Order"**

Everything in this system descends from the one object the technician hands over: an A4 work order with a black rule at the top, a green tab, numbered sections marked by the monogram's green square, a status stamp, and two signature lines. The software around it is the workshop that produces that sheet. Chrome is Preto Ligorio (the black bar of the sheet's header); working surfaces are Névoa with white cards (paper on a bench); Verde Conecta is the energy that marks what is live, done or next.

The interface is dense and practical, built for a technician on a phone between jobs: 14px Inter body, compact 10px-radius controls, tables and queues rather than dashboards of tiles. Display type is reserved for the few things that carry weight: the state of the day, a client's name, a total, a document title. The printed document is the most carefully specified surface in the system and sets the standard for everything else: if a screen would look out of place next to the sheet, it is wrong.

The public entry surface (/login) is the system's showcase and shows the full world at once: a full-height black door panel holding the password form, a Névoa column with the pitch and a black WhatsApp call to action, and a live-drawn A4 work order that fills itself in on load.

**Key Characteristics:**
- Black chrome, Névoa ground, white paper cards.
- Verde Conecta as fill or as text on black only; Verde Profundo for green text on light.
- Space Grotesk 700 for titles and figures of record; Inter for everything else; Allura only for signatures.
- The green rounded square of the LT monogram is the single section marker and bullet.
- Flat by default; real shadows belong to paper and to floating menus.
- The A4 document (794 × 1123px, always white) is the reference artifact.

## Colors

A two-pole palette, black and green, held apart by Névoa and white so the green always reads as signal, never as decoration.

### Primary
- **Verde Conecta** (`verde-conecta`): primary buttons ("Entrar", "Salvar"), the monogram square, focus rings on black, the active-tab underline, the active-nav underline, the "Aprovado" segment, progress fills, the green tab on the document header and footer bars, and the total figure on the black total cell. Hover darkens to `verde-conecta-hover` in the app.
- **Verde Profundo** (`verde-profundo`): every green that sits on a light ground as text: links, document numbers, "OK" results, values, the italic-free `<em>` emphasis inside headlines ("com cara de *empresa*"), the focus ring on light surfaces, and the confirm button (white text allowed here, never on Verde Conecta).
- **Verde Suave** (`verde-suave`): the quiet green fill behind "concluído" pills, the "+ adicionar" button, input focus halo on search, and the current item in the mobile "Mais" sheet.

### Neutral
- **Preto Ligorio** (`preto-ligorio`): the top bar, mobile bottom nav, entry door panel, client-page header and footer, table heads in documents, stamp headers, active chips, the dark CTA. Also the body text color.
- **Preto Elevado** (`preto-elevado`), **Campo Escuro** (`campo-escuro`), **Borda Escura** (`borda-escura`): the three steps used inside black areas: hover/raised fills, the password field, and hairlines/borders on black.
- **Névoa** (`nevoa`): page background for every internal and client screen; disabled-field fill; the soft inner fill of notices and summary tiles.
- **Papel** (`papel`): cards, tables, inputs, and the document sheet.
- **Tinta Suave** (`tinta-suave`): secondary body text, labels, ghost-button text.
- **Grafite** (`grafite`): muted text on light: metadata, hints, table headers, section labels.
- **Cinza Claro** (`cinza-claro`): muted text on black only (subtitles, inactive nav, credit line). Never on light.
- **Linha** (`linha`) / **Linha Suave** (`linha-suave`): borders of cards and controls / row dividers and inner hairlines.

### Status
- **Perigo** (`perigo`): "Reprovado", destructive actions, suggestion blocks (red border on `#fdf1f1`), errors on light.
- **Alerta** (`alerta`) with **Alerta Fundo** / **Alerta Tinta**: overdue visits, "aguardando" pills, queue alerts, warnings. On black, errors use `#ff8a80`.

### Named Rules
**The Green-On-Black Rule.** Verde Conecta is a fill, or a text color on Preto. On Névoa or white, green text is Verde Profundo. White text never sits on Verde Conecta; on a green fill, text is Preto.

**The Black Bar Rule.** Navigation and identity live on Preto (top bar, bottom bar, entry door, client header and footer); work lives on Névoa and white. A screen has one black band at its edge, not black panels scattered through the content.

## Typography

**Display Font:** Space Grotesk 700 (with Segoe UI, Arial)
**Body Font:** Inter 400/500/600 (with Segoe UI, Arial)
**Signature Font:** Allura, only for the technician's signature on documents

**Character:** A geometric, slightly engineered grotesk for things that are named or counted, paired with Inter's neutral clarity for everything a technician reads quickly in the field.

### Hierarchy
- **Display** (700, clamp(38px, 3.9vw, 58px), 1.03, -0.035em): the entry headline only; drops to clamp(32px, 9vw, 40px) on phones. Matches the brandbook H1 (56/60, -3%).
- **Headline** (700, clamp(28px, 4vw, 40px), 1.12, -0.025em): page titles: the Início state line ("2 itens precisam de você"), list titles, client-page greeting. `text-wrap: balance`.
- **Title** (700, 20–22px, -0.01em): queue headings, client-page section headings, client names in tables (14px), summary figures (24px), the entry form "Entrar" (40px on black).
- **Body** (400, 14px, 1.5): the app default. Client-facing pages step up to 15–16px; the entry lead is 19px / 1.55 capped at 34em.
- **Label** (600, 11px, 0.08–0.1em, uppercase): fieldset legends, table headers, summary tile labels. Status pills use 11px 600 at 0.04em without uppercase.
- **Document body** (13–13.5px Inter; section titles Space Grotesk 700 14px uppercase; header title 21–28px): fixed pixel sizes because the sheet is a fixed A4.

### Named Rules
**The Two-Voice Rule.** Space Grotesk 700 is for titles, names and figures of record (totals, times, document numbers); Inter is for everything a person reads or operates. No third UI face; Allura appears only as a signature on paper.

**The Tabular Figures Rule.** Money, times, counts and document numbers use `font-variant-numeric: tabular-nums`.

## Layout

Mobile-first and single-column under 760px; the desktop adds side-by-side structure rather than new content.

- **Containers:** internal lists and Início at 1100px; the editor at 1500px as a 430px sticky form column beside the live sheet preview; client pages at 900px; the template page at 760px. Horizontal gutter 16px (12px on client pages on phones).
- **Rhythm:** gaps step 6 / 10 / 14–16 / 22–24 / 28px; form fields 10px apart inside a fieldset, fieldsets 22px apart.
- **Entry surface:** three columns on wide screens: black door ≈30% (minmax(340px, 30vw)), presentation column, A4 sheet column (minmax(320px, 26vw)). At ≤1199px the sheet drops below the text beside a 38vw door. At ≤760px the order is presentation and test CTA first (on black, CTA turns green and full-width), then the login, then the sheet.
- **Navigation:** desktop sections sit in the black top bar; at ≤760px a fixed black bottom bar carries Início, Visitas, Ordens, Propostas and "Mais".
- **Touch:** controls reach 42–44px on phones and coarse pointers; inputs go to 16px on phones to stop iOS zoom.
- **Breakpoints:** 380, 520, 560, 760 (phone), 900 (editor collapses), 980, 1199 (entry three-to-two columns).

## Elevation & Depth

Flat by default: depth comes from the black/Névoa/white layering and 1px Linha borders. Shadows are reserved for two things: paper (the document preview and the entry sample sheet, which must read as a physical page) and surfaces that float over content (menus, sheets, the dark CTA).

### Shadow Vocabulary
- **Paper on bench** (`0 1px 2px rgba(11,15,13,.06), 0 8px 28px rgba(11,15,13,.10)`): the A4 preview in the editor.
- **Paper lifted** (`0 2px 4px rgba(11,15,13,.06), 0 30px 60px -22px rgba(11,15,13,.38)`): the tilted sample sheet on the entry.
- **Floating menu** (`0 12px 32px rgba(11,15,13,.18–.25)`; upward `0 -4px 30px rgba(11,15,13,.28)` for the bottom "Mais" sheet).
- **Dark CTA** (`0 14px 28px -14px rgba(11,15,13,.55)`, deepening on hover with a 2px lift).
- **Focus halo** (`0 0 0 3px rgba(20,224,122,.22–.25)`): inputs on focus, together with a Verde Profundo (light) or Verde Conecta (black) border.

### Named Rules
**The Paper Lift Rule.** Only paper and things that float cast shadows. Cards, tables, queues and bars stay flat with a 1px border.

## Shapes

Gently rounded throughout, echoing the rounded square of the LT monogram. Markers are tiny squares (10–12px at 3px radius; 7px at 2px in compact contexts); controls are 10px; large controls 12px; cards 14px; the Início queues 20px; pills and chips fully round. Paper is the sharpest thing in the system at 6px, so the sheet reads as a sheet. Document internals use 10px boxes with Linha borders and a black header strip. Dashed borders mean "empty, add something" (empty states, photo slots).

### Named Rules
**The Monogram Square Rule.** The green rounded square is the only marker: fieldset legends, document section titles, list bullets on the entry, pill dots (as a 2px-radius square in currentColor), the active section on the document. No circles, no checkmark bullets, no arrows as list markers.

## Components

### Buttons
Compact, quiet, tactile.
- **Shape:** gently rounded (10px), 1px border, Inter 500 14px, 9px × 15px; 42px tall on phones.
- **Primary:** Verde Conecta fill, Preto text, 600 weight; hover darkens to `verde-conecta-hover`.
- **Secondary (default):** white with a Linha border; hover turns the border Preto.
- **Ghost:** transparent, Tinta Suave text; hover fills Linha Suave.
- **Confirm:** Verde Profundo fill with white text (concluding actions).
- **Destructive:** white with pale-red border and Perigo text; hover tints `#fdf1f1`.
- **On black:** transparent with Borda Escura border and white text; hover border goes Verde Conecta; primary stays green.
- **Entry pair:** "Entrar" is a 52px full-width green button (radius 12px, 16px 600), enabled on load and dimmed only while submitting ("Entrando…"). "Pedir um teste pelo WhatsApp" is a 60px black CTA (radius 14px, 17px 600) with a green conversation icon; on phones it becomes full-width green with a black icon.
- **Focus:** 2px outline, offset 2px: Verde Profundo on light, Verde Conecta on black.

### Chips and Pills
- **Filter chips:** fully round, white with Linha border, 13px 500; pressed state is solid Preto with white text.
- **Status pills:** fully round, 11px 600, a 7px square dot in currentColor. "rascunho" grafite on Linha Suave; "aguardando" Alerta Tinta on Alerta Fundo; "concluído" Verde Profundo on Verde Suave. On the black bar each has a dark-ground variant (Verde Conecta on `#0f2a1c`, etc.).

### Cards / Containers
- **Corner Style:** 14px (cards, tables, bars), 20px for the Início queues.
- **Background:** white on Névoa.
- **Shadow Strategy:** none (see The Paper Lift Rule).
- **Border:** 1px Linha; row dividers Linha Suave.
- **Internal Padding:** 16–24px; queue items 12px × 14px with a Linha Suave hover fill.

### Inputs / Fields
- **Style:** white, 1px Linha, 10px radius, 9px × 11px, Inter 14px; labels above in 13px 500 Tinta Suave with 12px Grafite hints.
- **Hover:** border `#b4bfb9`. **Focus:** Verde Profundo border plus the green focus halo.
- **Disabled:** Névoa fill.
- **On black (entry):** 52px tall, Campo Escuro fill, Borda Escura border, 12px radius, white 16px text, green caret; focus border Verde Conecta; invalid border `#ff8a80` with the error line below.
- **Segmented choice:** a bordered strip of equal buttons; "Aprovado" fills Verde Conecta with Preto, "Reprovado" fills Perigo with white.

### Navigation
- **Desktop:** black top bar (64px), logo at left, section links in Cinza Claro 14.5px; hover white on Preto Elevado; current page white 600 with a 2px Verde Conecta underline inset 12px.
- **Phone:** fixed black bottom bar, four icon-plus-label tabs (22px line icons, 1.8 stroke) and "Mais"; current tab white with a green icon; "Mais" opens a white sheet above the bar.
- **Editor tabs:** text tabs with a 3px Verde Conecta underline on the selected one.

### A4 Document (signature component)
The product itself. 794 × 1123px white page, 40px side margins, `print-color-adjust: exact`. A 7px black bar with a 120px green tab at the top-left and mirrored at the bottom-right; header with LT logo, a vertical hairline, Space Grotesk title and an uppercase meta block with the number in Verde Profundo; numbered sections in Space Grotesk 700 14px uppercase with the green square; 10px-radius key/value boxes in Linha; black table heads with white uppercase text; a status stamp (black "STATUS" strip over a 1.5px colored border: Verde Profundo for Aprovado/Executado, Perigo for Reprovado, `#B26A00` for Pendente); a black total cell with the figure in Verde Conecta; two signature lines with the technician's name in Allura; a contact footer. A `compacto` variant tightens spacing so long budgets still fit one page.

### Sample Sheet (entry signature)
A miniature of the A4 work order drawn in HTML at aspect-ratio 210/297, max 400px, 6px radius, tilted 1.6deg with the paper-lifted shadow. On load it arrives from 4deg (0.7s, `cubic-bezier(.16,1,.3,1)`), its lines flash a pale Verde Conecta highlight in sequence (1.1s, staggered 0.25–0.8s), and the EXECUTADO stamp settles last from 1.35× scale (0.6s at 1.1s). Everything is visible from the first frame; with `prefers-reduced-motion` it appears finished.

## Do's and Don'ts

### Do:
- **Do** put identity and navigation on Preto Ligorio and work on Névoa with white cards.
- **Do** use Verde Profundo (#0A7A43) for any green text on a light surface, and Preto text on any Verde Conecta fill.
- **Do** mark sections and list items with the green rounded square (10–12px, 3px radius).
- **Do** keep Space Grotesk 700 for titles, names and figures; tabular numerals for money, times and numbers.
- **Do** keep cards flat with a 1px Linha border; give shadows only to paper and floating layers.
- **Do** keep the printed document literal and fixed (794 × 1123px, white, exact print colors) so screen, PDF and client link match.
- **Do** bring touch targets to 42–44px on phones and switch inputs to 16px there.
- **Do** keep motion short (0.15s state changes, `cubic-bezier(.16,1,.3,1)` for arrivals) and fully disabled under `prefers-reduced-motion`.

### Don't:
- **Don't** set Verde Conecta text on Névoa or white, and never put white text on Verde Conecta.
- **Don't** use Cinza Claro (#9AA7A0) on light surfaces; it exists for text on black.
- **Don't** add a third typeface to the interface or use Allura anywhere but a signature.
- **Don't** shadow, distort, recolor or separate the LT logo, or place the light-background logo on black.
- **Don't** put the green square above a page headline as an eyebrow; it marks sections and lists, not titles.
- **Don't** use text glyphs (×, ✓, →) as icons; icons are inline line SVGs at 1.8–2px stroke in black or green.
