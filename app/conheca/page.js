import Vendas from '@/components/Vendas';

// Página de vendas: pública e indexável (o resto do sistema fica fora dos buscadores)
export const metadata = {
  title: { absolute: 'Ordem de serviço no celular para técnico autônomo · LigorioTec' },
  description: 'Para o técnico que faz de tudo: ordem de serviço, orçamento com os seus preços, aprovação com assinatura pelo link, PIX com valor e financeiro, no celular. Teste grátis por 14 dias.',
  robots: { index: true, follow: true },
};

export default function PaginaVendas() {
  return <Vendas />;
}
