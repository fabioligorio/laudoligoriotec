'use client';
import { useEmpresa } from './Empresa';
import { usaLogoLigorio } from '@/lib/empresa';

// Crédito discreto do sistema nas páginas do cliente, só quando a empresa não é a própria LigorioTec
export function CreditoSistema() {
  const e = useEmpresa();
  if (usaLogoLigorio(e) || /^ligorio\s*tec$/i.test(String(e.nome || '').trim())) return null;
  return <small className="cli-credito">Sistema de ordens de serviço LigorioTec</small>;
}
