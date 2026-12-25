'use client';
import { createContext, useContext } from 'react';
import { Logo, COR } from './Marca';
import { completa, usaLogoLigorio } from '@/lib/empresa';

// Os dados da empresa chegam do servidor uma vez (no layout) e ficam disponíveis em qualquer tela
const Contexto = createContext(completa(null));

export function EmpresaProvider({ valor, children }) {
  return <Contexto.Provider value={completa(valor)}>{children}</Contexto.Provider>;
}

export const useEmpresa = () => useContext(Contexto);

// Quem está usando o sistema: { nome, papel, admin } (null nas páginas públicas)
const ContextoPessoa = createContext(null);
export function PessoaProvider({ valor, children }) {
  return <ContextoPessoa.Provider value={valor}>{children}</ContextoPessoa.Provider>;
}
export const usePessoa = () => useContext(ContextoPessoa);

// Marca da empresa nos documentos e nas páginas do cliente:
// a imagem enviada em "Minha empresa"; sem imagem, o logo da LigorioTec (se for ela) ou o nome escrito.
export function MarcaEmpresa({ escuro = false, altura = 40, e: dada }) {
  const doContexto = useEmpresa();
  const e = dada || doContexto;
  if (e.logo) {
    return (
      <img
        className="marca-emp"
        src={e.logo}
        alt={e.nome}
        style={{ height: altura * 1.15, width: 'auto', maxWidth: altura * 6, objectFit: 'contain', display: 'block' }}
      />
    );
  }
  if (usaLogoLigorio(e)) return <Logo escuro={escuro} altura={altura} />;
  return (
    <span
      className="marca-emp marca-emp-nome"
      style={{
        fontFamily: 'var(--fonte-disp, "Space Grotesk"), "Segoe UI", Arial, sans-serif',
        fontWeight: 700,
        fontSize: altura * 0.7,
        letterSpacing: '-0.03em',
        lineHeight: 1.05,
        color: escuro ? '#ffffff' : COR.preto,
      }}
    >
      {e.nome}
    </span>
  );
}
