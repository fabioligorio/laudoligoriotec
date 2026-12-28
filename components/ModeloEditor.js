'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Texto, Area, Linhas } from './Campos';
import { OPCOES_DESENHO } from './Icones';
import { Logo } from './Marca';
import { RAMOS, ORDEM_RAMOS, modeloDoRamo, catalogoDoRamo, CAMPOS_DO_RAMO } from '@/lib/ramos';

export default function ModeloEditor({ inicial }) {
  const [m, setM] = useState(inicial);
  const [estado, setEstado] = useState({ tipo: '', msg: '' });
  const set = (k, v) => { setM((p) => ({ ...p, [k]: v })); setEstado({ tipo: 'pendente', msg: 'Alterações não salvas' }); };

  // modelo pronto de um ramo: troca os textos (só vale depois de salvar)
  const [ramo, setRamo] = useState('');
  const [armado, setArmado] = useState(false);
  const [catMsg, setCatMsg] = useState('');
  function usarRamo() {
    if (!ramo) return;
    if (!armado) { setArmado(true); setTimeout(() => setArmado(false), 4000); return; }
    setArmado(false);
    const novo = modeloDoRamo(ramo);
    setM((p) => ({ ...p, ...Object.fromEntries(CAMPOS_DO_RAMO.map((k) => [k, novo[k]])) }));
    setEstado({ tipo: 'pendente', msg: `Textos de ${RAMOS[ramo].nome} carregados. Confira e clique em Salvar modelo.` });
  }
  async function catalogoDoRamoParaCatalogo() {
    if (!ramo) return;
    setCatMsg('Adicionando…');
    try {
      const atual = await fetch('/api/catalogo').then((r) => r.json());
      const antes = (atual.itens || []).length;
      const res = await fetch('/api/catalogo', {
        method: 'PUT', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ itens: [...(atual.itens || []), ...catalogoDoRamo(ramo)] }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.erro || 'Não foi possível adicionar.');
      const n = j.itens.length - antes;
      setCatMsg(n > 0 ? `${n} ${n === 1 ? 'item entrou' : 'itens entraram'} no Catálogo, sem preço. Coloque os seus preços lá.` : 'O Catálogo já tinha todos esses itens.');
    } catch (e) {
      setCatMsg(e.message);
    }
  }

  async function salvar() {
    setEstado({ tipo: 'salvando', msg: 'Salvando…' });
    const res = await fetch('/api/modelo', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(m),
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) { setEstado({ tipo: 'erro', msg: j.erro || 'Não foi possível salvar.' }); return; }
    setM(j);
    setEstado({ tipo: 'ok', msg: 'Modelo salvo. Vale para as próximas ordens.' });
  }

  return (
    <>
      <header className="topo">
        <div className="topo-in">
          <Link href="/laudos" className="marca-link so-desktop" aria-label="Voltar para os trabalhos"><Logo escuro altura={30} /></Link>
          <span className="titulo">Textos padrão<b>Modelo</b></span>
          <Link href="/laudos" className="btn ghost">← Trabalhos</Link>
          <span className="sp" />
          <span className={'estado' + (estado.tipo === 'erro' ? ' erro' : '')} role="status">{estado.msg}</span>
          <button className="btn primary" type="button" onClick={salvar} disabled={estado.tipo === 'salvando'}>Salvar modelo</button>
        </div>
      </header>

      <div className="modelo">
        <p className="hint" style={{ fontSize: 14 }}>
          Técnico, desenho e títulos entram sozinhos em toda ordem nova. Os outros textos só entram quando você clica em Preencher com o modelo dentro da ordem. Ordens que já existem não mudam.
        </p>

        <section className="bloco">
          <fieldset>
            <legend>Modelo pronto por ramo</legend>
            <p className="hint">Troca os textos do laudo, da ordem de serviço, da garantia e os serviços de sempre pelos do ramo escolhido. O nome do técnico não muda.</p>
            <div className="ramo-linha">
              <label htmlFor="m-ramo" className="sr">Ramo</label>
              <select id="m-ramo" value={ramo} onChange={(e) => { setRamo(e.target.value); setArmado(false); setCatMsg(''); }}>
                <option value="">Escolha um ramo…</option>
                {ORDEM_RAMOS.map((k) => <option key={k} value={k}>{RAMOS[k].nome} · {RAMOS[k].desc}</option>)}
              </select>
              <button type="button" className="btn" disabled={!ramo} onClick={usarRamo}>{armado ? 'Clique de novo para trocar os textos' : 'Usar estes textos'}</button>
              <button type="button" className="btn ghost" disabled={!ramo} onClick={catalogoDoRamoParaCatalogo}>Trazer serviços e peças para o Catálogo</button>
            </div>
            {catMsg && <p className="hint" role="status">{catMsg} {catMsg.includes('Catálogo') && <a href="/catalogo">Abrir o Catálogo</a>}</p>}
          </fieldset>
        </section>

        <section className="bloco">
          <fieldset>
            <legend>Responsável</legend>
            <Texto id="m-tecnico" rotulo="Técnico responsável" dica="entra em toda ordem nova" valor={m.tecnico} onChange={(v) => set('tecnico', v)} />
            <p className="hint">Logo, WhatsApp, site, CNPJ e PIX ficam em <a href="/empresa">Minha empresa</a>.</p>
          </fieldset>
        </section>

        <section className="bloco">
          <fieldset>
            <legend>Equipamento mais comum</legend>
            <Texto id="m-equip" rotulo="Equipamento" dica="pode ficar vazio" valor={m.equip} onChange={(v) => set('equip', v)} />
            <Texto id="m-comp" rotulo="Componente" valor={m.comp} onChange={(v) => set('comp', v)} />
            <Texto id="m-alim" rotulo="Alimentação" valor={m.alim} onChange={(v) => set('alim', v)} />
            <label htmlFor="m-icone">Desenho do equipamento
              <select id="m-icone" value={m.icone} onChange={(e) => set('icone', e.target.value)}>
                {OPCOES_DESENHO.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            </label>
          </fieldset>
        </section>

        <section className="bloco">
          <fieldset>
            <legend>Laudo</legend>
            <Area id="m-proc" rotulo="Procedimentos executados" dica="um por linha" linhas={5} valor={m.proc} onChange={(v) => set('proc', v)} />
            <Area id="m-ensaios" rotulo="Ensaios da tabela de resultados" dica="um por linha; o resultado é preenchido em cada ordem" linhas={6} valor={m.ensaios} onChange={(v) => set('ensaios', v)} />
          </fieldset>
        </section>

        <section className="bloco">
          <fieldset>
            <legend>Orçamento</legend>
            <div className="row">
              <Texto id="m-tDef" rotulo="Título das fotos da peça com defeito" valor={m.tDef} onChange={(v) => set('tDef', v)} />
              <Texto id="m-tNew" rotulo="Título da peça nova" valor={m.tNew} onChange={(v) => set('tNew', v)} />
            </div>
            <span style={{ fontWeight: 600, fontSize: 12.5 }}>Serviços que já entram no orçamento</span>
            <Linhas id="m-servicos" dinheiro linhas={m.servicos} phA="Descrição do serviço" phB="Valor" rotuloAdd="+ Adicionar serviço" onChange={(v) => set('servicos', v)} />
            <Area id="m-gar" rotulo="Garantia" dica="uma linha por item" linhas={2} valor={m.gar} onChange={(v) => set('gar', v)} />
            <Texto id="m-garObs" rotulo="Observação da garantia" valor={m.garObs} onChange={(v) => set('garObs', v)} />
            <Texto id="m-pag" rotulo="Condições de pagamento" valor={m.pag} onChange={(v) => set('pag', v)} />
            <Texto id="m-prazo" rotulo="Prazo de execução" valor={m.prazo} onChange={(v) => set('prazo', v)} />
          </fieldset>
        </section>

        <section className="bloco">
          <fieldset>
            <legend>Checklists por tipo de serviço</legend>
            <p className="hint">Na ordem, em “Resultados obtidos”, escolha um checklist e os itens entram para você marcar OK. Escreva o nome do checklist na primeira linha e um item por linha embaixo. Deixe uma linha em branco entre um checklist e outro.</p>
            <Area id="m-checklists" linhas={10} valor={m.checklists} onChange={(v) => set('checklists', v)} />
          </fieldset>
        </section>

        <section className="bloco">
          <fieldset>
            <legend>Ordem de serviço sem equipamento</legend>
            <p className="hint">Usados quando a ordem é de serviço (instalação, manutenção, passagem de cabos…). Garantia, pagamento e prazo são os mesmos do orçamento acima.</p>
            <Area id="m-procServico" rotulo="Atividades executadas" dica="uma por linha" linhas={4} valor={m.procServico} onChange={(v) => set('procServico', v)} />
            <Area id="m-ensaiosServico" rotulo="Verificações e testes" dica="uma por linha; o resultado é preenchido em cada ordem" linhas={3} valor={m.ensaiosServico} onChange={(v) => set('ensaiosServico', v)} />
            <div className="row">
              <Texto id="m-tDefServico" rotulo="Título das fotos" valor={m.tDefServico} onChange={(v) => set('tDefServico', v)} />
              <Texto id="m-tNewServico" rotulo="Título dos materiais" valor={m.tNewServico} onChange={(v) => set('tNewServico', v)} />
            </div>
            <span style={{ fontWeight: 600, fontSize: 12.5 }}>Serviços que já entram no orçamento</span>
            <Linhas id="m-servicosServico" dinheiro linhas={m.servicosServico} phA="Descrição do serviço" phB="Valor" rotuloAdd="+ Adicionar serviço" onChange={(v) => set('servicosServico', v)} />
          </fieldset>
        </section>
      </div>
    </>
  );
}
