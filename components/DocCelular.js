'use client';
// Laudo, ordem de serviço e orçamento em blocos, para ler no celular sem zoom.
// A folha A4 continua no computador, na impressão e no "Baixar PDF".
import { useState } from 'react';
import { brl, fdate, tituloDe, itensDoOrcamento, totalDoOrcamento, totalOriginal, opcionaisDe, itens, paragrafos, pecasDe, qtdDe, subtotalDe } from '@/lib/format';
import { subtotalAditivo } from '@/lib/aditivos';

const tem = (s) => String(s || '').trim().length > 0;

function Bloco({ titulo, children }) {
  return (
    <div className="dc-bloco">
      <h3>{titulo}</h3>
      {children}
    </div>
  );
}

function Fotos({ lista, rotulo }) {
  const [aberta, setAberta] = useState(null);
  if (!lista.length) return null;
  return (
    <>
      <div className="dc-fotos" role="list" aria-label={rotulo}>
        {lista.map((f, i) => (
          <button key={i} type="button" role="listitem" onClick={() => setAberta(f)} aria-label={`Ampliar foto ${i + 1}`}>
            <img src={f} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      {aberta && (
        <div className="dc-zoom" role="dialog" aria-modal="true" aria-label="Foto ampliada" onClick={() => setAberta(null)}>
          <img src={aberta} alt="" />
          <button type="button" className="btn" onClick={() => setAberta(null)}>Fechar</button>
        </div>
      )}
    </>
  );
}

function Selo({ ok, sim, nao }) {
  return <span className={'dc-selo' + (ok ? ' ok' : ' nao')}>{ok ? sim : nao}</span>;
}

export function LaudoCelular({ r }) {
  const serv = r.categoria === 'servico';
  const verif = (r.res || []).filter((x) => x[0] || x[1]);
  const ativ = itens(r.proc);
  const ok = r.resultado === 'APROVADO';
  return (
    <div className="dc">
      <dl className="dc-dados">
        {serv ? (
          <>
            <div><dt>Serviço</dt><dd>{tituloDe(r)}</dd></div>
            {tem(r.local) && <div><dt>Local</dt><dd>{r.local}</dd></div>}
          </>
        ) : (
          <>
            <div><dt>Equipamento</dt><dd>{r.equip}</dd></div>
            {tem(r.comp) && <div><dt>Componente</dt><dd>{r.comp}</dd></div>}
            {tem(r.alim) && <div><dt>Alimentação</dt><dd>{r.alim}</dd></div>}
            {tem(r.serie) && <div><dt>Nº de série</dt><dd>{r.serie}</dd></div>}
          </>
        )}
        <div><dt>{serv ? 'Data do serviço' : 'Data da inspeção'}</dt><dd>{fdate(r.data)}</dd></div>
        {tem(r.tecnico) && <div><dt>Técnico</dt><dd>{r.tecnico}</dd></div>}
      </dl>

      {(tem(r.concl) || r.resultado) && (
        <Bloco titulo="Conclusão">
          <Selo ok={ok} sim={serv ? 'Executado' : 'Aprovado'} nao={serv ? 'Pendente' : 'Reprovado'} />
          <p className="dc-txt">{paragrafos(r.concl)}</p>
        </Bloco>
      )}
      {tem(r.recl) && <Bloco titulo={serv ? 'O que foi pedido' : 'Reclamação informada'}><p className="dc-txt">{paragrafos(r.recl)}</p></Bloco>}
      {tem(r.diag) && <Bloco titulo={serv ? 'Observações técnicas' : 'Diagnóstico técnico'}><p className="dc-txt">{paragrafos(r.diag)}</p></Bloco>}
      {ativ.length > 0 && (
        <Bloco titulo={serv ? 'Atividades executadas' : 'Procedimentos e testes'}>
          <ul>{ativ.map((p, i) => <li key={i}>{p}</li>)}</ul>
        </Bloco>
      )}
      {verif.length > 0 && (
        <Bloco titulo={serv ? 'Verificações' : 'Resultados obtidos'}>
          <dl className="dc-lista">
            {verif.map((x, i) => <div key={i}><dt>{x[0]}</dt><dd>{x[1]}</dd></div>)}
          </dl>
        </Bloco>
      )}
    </div>
  );
}

export function OrcamentoCelular({ r }) {
  const serv = r.categoria === 'servico';
  const linhasOrc = itensDoOrcamento(r);
  const fotos = (r.defPhotos || []).filter(Boolean);
  const pecas = pecasDe(r).filter((p) => tem(p.nome));
  const gar = itens(r.gar);
  const pag = itens(r.pag);
  const ads = (r.aditivos || []).filter((a) => a.status === 'aceito');
  return (
    <div className="dc">
      {fotos.length > 0 && (
        <Bloco titulo={r.tDef || (serv ? 'Fotos do local' : 'Fotos do equipamento')}>
          <Fotos lista={fotos} rotulo="Fotos" />
        </Bloco>
      )}
      {pecas.some((p) => p.foto) && (
        <Bloco titulo={r.tNew || (serv ? 'Materiais' : 'Peças novas')}>
          <Fotos lista={pecas.map((p) => p.foto).filter(Boolean)} rotulo="Fotos das peças" />
        </Bloco>
      )}

      <Bloco titulo="Itens e valores">
        <ul className="dc-itens">
          {linhasOrc.map((x, i) => (
            <li key={i}><span>{x[0]}</span><b>R$ {brl(x[1])}</b></li>
          ))}
          {pecas.filter((p) => qtdDe(p) > 1).map((p, i) => (
            <li key={'q' + i} className="dc-obs"><span>{p.nome}: {qtdDe(p)} × R$ {brl(p.valor)}</span><b>R$ {brl(subtotalDe(p))}</b></li>
          ))}
        </ul>
        {ads.length > 0 && (
          <>
            <div className="dc-subtotal"><span>Orçamento aprovado</span><b>R$ {brl(totalOriginal(r))}</b></div>
            <ul className="dc-itens">
              {ads.flatMap((a) => a.itens).map((x, i) => (
                <li key={'a' + i}><span>Aditivo: {x[0]}</span><b>R$ {brl(x[1])}</b></li>
              ))}
            </ul>
            <p className="dc-obs">Aditivos confirmados: R$ {brl(ads.reduce((s, a) => s + subtotalAditivo(a), 0))}</p>
          </>
        )}
        <div className="dc-total"><span>Total</span><b>R$ {brl(totalDoOrcamento(r))}</b></div>
        {!r.aprovacao && opcionaisDe(r).length > 0 && (
          <p className="dc-obs">Há {opcionaisDe(r).length === 1 ? '1 opcional' : `${opcionaisDe(r).length} opcionais`} que você pode incluir: escolha logo abaixo, na aprovação.</p>
        )}
      </Bloco>

      {(gar.length > 0 || tem(r.garObs) || r.garantiaAte) && (
        <Bloco titulo="Garantia">
          {gar.length > 0 && <ul>{gar.map((g, i) => <li key={i}>{g}</li>)}</ul>}
          {tem(r.garObs) && <p className="dc-obs">{r.garObs}</p>}
          {r.garantiaAte && <p><b>Garantia válida até {fdate(r.garantiaAte)}.</b></p>}
        </Bloco>
      )}
      {(pag.length > 0 || tem(r.prazo)) && (
        <Bloco titulo="Pagamento e prazo">
          {pag.length > 0 && <ul>{pag.map((g, i) => <li key={i}>{g}</li>)}</ul>}
          {tem(r.prazo) && <p><b>Prazo:</b> {r.prazo}</p>}
        </Bloco>
      )}
    </div>
  );
}
