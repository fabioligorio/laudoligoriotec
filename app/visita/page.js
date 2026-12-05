import VisitaForm from '@/components/VisitaForm';

export const metadata = {
  title: { absolute: 'Solicitar visita técnica · LigorioTec' },
  description: 'Peça uma visita técnica de avaliação da LigorioTec.',
};

export default function Pagina() {
  return <VisitaForm />;
}
