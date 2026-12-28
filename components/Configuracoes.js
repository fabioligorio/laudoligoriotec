'use client';
import { useState } from 'react';
import Link from 'next/link';

// Configurações da conta num lugar só: dados da empresa, equipe, catálogo, textos do modelo e backup
const ITENS = [
  { href: '/empresa', tit: 'Minha empresa', txt: 'Nome, logo, CNPJ, endereço, WhatsApp e chave PIX que saem nos documentos.' },
  { href: '/equipe', tit: 'Equipe', txt: 'Técnicos que usam o sistema com você e o que cada um pode fazer.' },
  { href: '/catalogo', tit: 'Catálogo', txt: 'Serviços, peças e materiais com os seus preços, para montar o orçamento.' },
  { href: '/modelo', tit: 'Textos do modelo', txt: 'Procedimentos, ensaios, garantia, pagamento e checklists que entram em cada ordem nova.' },
  { href: '/cobranca', tit: 'Cobrança automática', txt: 'Cliente paga por PIX, cartão ou boleto e a ordem é marcada como paga sozinha (Asaas).' },
  { href: '/relatorios', tit: 'Relatórios', txt: 'Faturamento, ticket médio, orçamentos aprovados e resultado por técnico.' },
];

export default function Configuracoes() {
  const [erro, setErro] = useState('');
  const [importando, setImportando] = useState('');

  async function importar(e) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo) return;
    setErro('');
    let dados;
    try {
      dados = JSON.parse(await arquivo.text());
    } catch {
      setErro('Esse arquivo não é um backup válido.');
      return;
    }
    // aceita tanto o arquivo de backup quanto o .data/db.json do computador
    const lista = Array.isArray(dados.relatorios) ? dados.relatorios : Object.values(dados.relatorios || {});
    if (!lista.length && !dados.modelo) {
      setErro('Nenhuma ordem encontrada nesse arquivo.');
      return;
    }
    const enviar = async (corpo) => {
      const res = await fetch('/api/backup', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(corpo),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.erro || 'Falha ao importar.');
      return j.resultado;
    };
    const cont = { importado: 0, atualizado: 0, 'ja-existe': 0, falha: 0 };
    try {
      if (dados.modelo) await enviar({ modelo: dados.modelo });
      for (let i = 0; i < lista.length; i++) {
        setImportando(`Importando ${i + 1} de ${lista.length}…`);
        try {
          cont[await enviar({ relatorio: lista[i] })]++;
        } catch {
          cont.falha++;
        }
      }
    } catch (err) {
      setErro(err.message);
    }
    const partes = [
      cont.importado && `${cont.importado} importado(s)`,
      cont.atualizado && `${cont.atualizado} atualizado(s)`,
      cont['ja-existe'] && `${cont['ja-existe']} já existia(m)`,
      cont.falha && `${cont.falha} com falha`,
    ].filter(Boolean);
    setImportando(`Importação concluída: ${partes.join(', ') || 'nada novo'}. Atualizando a lista…`);
    setTimeout(() => window.location.reload(), 1500);
  }


  return (
    <>
      <div className="lista-cab">
        <div className="lista-titulo"><h2>Configu<em>rações</em></h2></div>
      </div>
      <div className="cfg-grade">
        {ITENS.map((i) => (
          <Link key={i.href} href={i.href} className="cfg-item">
            <b>{i.tit}</b>
            <span>{i.txt}</span>
          </Link>
        ))}
      </div>
      <section className="cfg-backup" aria-labelledby="t-backup">
        <h3 id="t-backup">Backup</h3>
        <p className="hint">Uma cópia das suas ordens e do modelo, num arquivo. Guarde em lugar seguro.</p>
        <div className="cfg-bts">
          <a className="btn" href="/api/backup" download>Baixar backup</a>
          <label className="btn" htmlFor="importar">Importar backup</label>
          <input id="importar" type="file" accept="application/json,.json" onChange={importar} hidden />
        </div>
        {importando && <p className="estado" role="status">{importando}</p>}
        {erro && <p className="estado erro" role="alert">{erro}</p>}
      </section>
    </>
  );
}
