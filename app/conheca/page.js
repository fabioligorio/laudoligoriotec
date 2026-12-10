import Vendas from '@/components/Vendas';

// Página de vendas: pública e indexável (o resto do sistema fica fora dos buscadores)
export const metadata = {
  title: { absolute: 'Sistema de ordens de serviço para técnicos · LigorioTec' },
  description: 'Ordem de serviço, orçamento, aprovação com assinatura pelo link, PIX com valor e financeiro, tudo no celular. Teste grátis por 14 dias.',
  robots: { index: true, follow: true },
};

export default function PaginaVendas() {
  return <Vendas />;
}
