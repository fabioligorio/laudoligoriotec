'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { Logo } from '@/components/Marca';

// Tela de erro das páginas internas: diz o que houve e oferece tentar de novo
export default function Erro({ error, reset }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <>
      <header className="topo">
        <div className="topo-in">
          <Link className="marca-link" href="/" aria-label="LigorioTec, início"><Logo escuro altura={34} /></Link>
        </div>
      </header>
      <main className="erro-pagina">
        <h1>Esta tela não carregou.</h1>
        <p>Provavelmente a conexão com o banco de dados falhou por um instante. Nada do que você já salvou foi perdido.</p>
        <div className="ini-acoes">
          <button className="btn primary" type="button" onClick={() => reset()}>Tentar de novo</button>
          <Link className="btn" href="/">Voltar ao início</Link>
        </div>
        {error?.digest && (
          <details className="erro-cod">
            <summary>Detalhes técnicos</summary>
            <p>Se o problema continuar, envie este código para quem cuida do sistema: {error.digest}</p>
          </details>
        )}
      </main>
    </>
  );
}
