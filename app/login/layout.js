// Página pública de entrada: apresenta o sistema (pode aparecer em buscas) e tem o login
export const metadata = {
  title: 'Sistema de ordens de serviço para técnicos',
  description:
    'Ordem de serviço, laudo técnico e orçamento no celular, com link para o cliente aprovar pelo WhatsApp. Desenvolvido pela LigorioTec.',
  manifest: '/manifest.webmanifest',
  robots: { index: true, follow: false },
};

export default function LayoutLogin({ children }) {
  return children;
}
