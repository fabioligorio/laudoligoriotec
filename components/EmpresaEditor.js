'use client';
import { useRef, useState } from 'react';
import { Texto, comprimir } from './Campos';
import { MarcaEmpresa } from './Empresa';
import { TIPOS_PIX, identificacao, zapVisivel, apresentacao } from '@/lib/empresa';

// "Minha empresa": quem aparece para o cliente nos documentos, nos links e nas mensagens
export default function EmpresaEditor({ inicial, bemvindo = false }) {
  const [e, setE] = useState(inicial);
  const [estado, setEstado] = useState({ tipo: '', msg: '' });
  const [enviando, setEnviando] = useState(false);
  const arquivo = useRef(null);
  const set = (k, v) => { setE((p) => ({ ...p, [k]: v })); setEstado({ tipo: 'pendente', msg: 'Alterações não salvas' }); };

  async function salvar(ev) {
    ev?.preventDefault();
    setEstado({ tipo: 'salvando', msg: 'Salvando…' });
    try {
      const res = await fetch('/api/empresa', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(e) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) { setEstado({ tipo: 'erro', msg: j.erro || 'Não foi possível salvar.' }); return; }
      setE(j);
      setEstado({ tipo: 'ok', msg: 'Salvo. Documentos, links e mensagens já usam estes dados.' });
    } catch {
      setEstado({ tipo: 'erro', msg: 'Sem conexão. Confira a internet e tente de novo.' });
    }
  }

  async function enviarLogo(f) {
    if (!f) return;
    setEnviando(true);
    setEstado({ tipo: 'salvando', msg: 'Enviando o logo…' });
    try {
      const blob = await comprimir(f, 600, true);
      const fd = new FormData();
      fd.append('foto', blob, 'logo.png');
      const res = await fetch('/api/upload', { method: 'POST', body: fd });
      const j = await res.json().catch(() => ({}));
      if (!res.ok || !j.url) throw new Error(j.erro || 'Não foi possível enviar o logo.');
      set('logo', j.url);
      setEstado({ tipo: 'pendente', msg: 'Logo enviado. Clique em Salvar para usar.' });
    } catch (err) {
      setEstado({ tipo: 'erro', msg: err.message || 'Não foi possível enviar o logo. Use JPG, PNG ou WebP.' });
    } finally {
      setEnviando(false);
      if (arquivo.current) arquivo.current.value = '';
    }
  }

  return (
    <form className="empresa" onSubmit={salvar}>
      {bemvindo && (
        <div className="emp-boas" role="status">
          <h2>Sua conta está pronta.</h2>
          <p>Complete os dados da empresa abaixo: eles saem nas ordens de serviço, nos orçamentos e no link do cliente. Depois é só <a href="/laudos?novo=1">abrir a primeira ordem de serviço</a>.</p>
        </div>
      )}
      <div className="emp-cab">
        <div className="lista-titulo">
          <h2>Minha empresa</h2>
          <p className="hint">É isto que o seu cliente vê: no topo e no rodapé da folha A4, na página do link, no contrato da proposta e nas mensagens de WhatsApp.</p>
        </div>
        <div className="emp-salvar">
          <span className={'estado' + (estado.tipo === 'erro' ? ' erro' : '')} role="status">{estado.msg}</span>
          <button className="btn primary" type="submit" disabled={estado.tipo === 'salvando' || enviando}>Salvar</button>
        </div>
      </div>

      <div className="emp-grade">
        <div className="emp-campos">
          <section className="bloco">
            <fieldset>
              <legend>Marca</legend>
              <Texto id="e-nome" rotulo="Nome da empresa" dica="como o cliente conhece você" valor={e.nome} onChange={(v) => set('nome', v)} />
              <div className="emp-logo">
                <span className="emp-rot">Logo</span>
                <div className="emp-logo-acoes">
                  <input ref={arquivo} id="e-logo" type="file" accept="image/png,image/jpeg,image/webp" className="sr" onChange={(ev) => enviarLogo(ev.target.files?.[0])} />
                  <label htmlFor="e-logo" className="btn" aria-disabled={enviando || undefined}>{e.logo ? 'Trocar imagem' : 'Enviar imagem'}</label>
                  {e.logo && <button type="button" className="btn ghost" onClick={() => set('logo', '')}>Remover</button>}
                </div>
                <small className="hint">PNG com fundo transparente fica melhor. Sem imagem, o nome da empresa aparece escrito.</small>
              </div>
              <div className="row">
                <Texto id="e-slogan" rotulo="Frase da empresa" dica="opcional" valor={e.slogan} onChange={(v) => set('slogan', v)} />
                <Texto id="e-atividade" rotulo="O que a empresa faz" dica="opcional" valor={e.atividade} onChange={(v) => set('atividade', v)} placeholder="Assistência técnica especializada" />
              </div>
            </fieldset>
          </section>

          <section className="bloco">
            <fieldset>
              <legend>Contato</legend>
              <div className="row">
                <Texto id="e-zap" rotulo="WhatsApp" dica="recebe aprovações e dúvidas" valor={e.zap} onChange={(v) => set('zap', v)} placeholder="(00) 00000-0000" tipo="tel" />
                <Texto id="e-site" rotulo="Site ou Instagram" dica="opcional" valor={e.site} onChange={(v) => set('site', v)} />
              </div>
              <Texto id="e-avaliacao" rotulo="Link de avaliação no Google" dica="opcional: mais avaliações, mais clientes" valor={e.avaliacao} onChange={(v) => set('avaliacao', v)} placeholder="https://g.page/r/…/review" />
              <p className="hint">No Perfil da Empresa no Google, toque em “Pedir avaliações” e copie o link. Quando o serviço for concluído, o link do cliente mostra o botão “Avaliar no Google”.</p>
            </fieldset>
          </section>

          <section className="bloco">
            <fieldset>
              <legend>Dados para documentos e contrato</legend>
              <Texto id="e-razao" rotulo="Razão social ou nome completo" valor={e.razao} onChange={(v) => set('razao', v)} />
              <div className="row">
                <Texto id="e-doc" rotulo="CNPJ ou CPF" valor={e.documento} onChange={(v) => set('documento', v)} />
                <Texto id="e-resp" rotulo="Responsável" dica="assina pela empresa" valor={e.responsavel} onChange={(v) => set('responsavel', v)} />
              </div>
              <Texto id="e-end" rotulo="Endereço" dica="opcional" valor={e.endereco} onChange={(v) => set('endereco', v)} />
              <div className="row emp-cidade">
                <Texto id="e-cidade" rotulo="Cidade" valor={e.cidade} onChange={(v) => set('cidade', v)} />
                <Texto id="e-uf" rotulo="UF" valor={e.uf} onChange={(v) => set('uf', v)} />
              </div>
            </fieldset>
          </section>

          <section className="bloco">
            <fieldset>
              <legend>PIX</legend>
              <div className="row emp-pix">
                <label htmlFor="e-pixtipo">
                  <span>Tipo de chave</span>
                  <select id="e-pixtipo" value={e.pixTipo} onChange={(ev) => set('pixTipo', ev.target.value)}>
                    {TIPOS_PIX.map((t) => <option key={t}>{t}</option>)}
                  </select>
                </label>
                <Texto id="e-pix" rotulo="Chave PIX" dica="vazio: o link do cliente não mostra PIX" valor={e.pixChave} onChange={(v) => set('pixChave', v)} />
              </div>
              <Texto id="e-pixnome" rotulo="Favorecido do PIX" dica="nome do titular da chave, como aparece no banco; vazio: usa a razão social" valor={e.pixNome || ''} onChange={(v) => set('pixNome', v)} />
            </fieldset>
          </section>

          <div className="emp-fim">
            <span className={'estado' + (estado.tipo === 'erro' ? ' erro' : '')}>{estado.msg}</span>
            <button className="btn primary" type="submit" disabled={estado.tipo === 'salvando' || enviando}>Salvar</button>
          </div>
        </div>

        <aside className="emp-previa" aria-label="Como o cliente vê">
          <span className="emp-rot">Como o cliente vê</span>
          <div className="emp-previa-escuro"><MarcaEmpresa e={e} escuro altura={32} /></div>
          <div className="emp-previa-folha">
            <MarcaEmpresa e={e} altura={30} />
            <p>{identificacao(e) || 'Preencha razão social, CNPJ e cidade.'}</p>
            <p>{[zapVisivel(e) && `WhatsApp ${zapVisivel(e)}`, e.site].filter(Boolean).join(' · ')}</p>
          </div>
          <div className="emp-previa-msg">
            <span className="emp-rot">Mensagem de WhatsApp</span>
            <p>Olá, Maria! {apresentacao(e, true)} Segue o link do seu orçamento…</p>
          </div>
        </aside>
      </div>
    </form>
  );
}
