import PaginaLegal from '@/components/PaginaLegal';
import { FORNECEDOR, DIAS_TESTE } from '@/lib/legal';

export const metadata = {
  title: 'Termos de uso',
  description: 'Termos de uso do sistema de ordens de serviço e orçamentos da LigorioTec.',
  robots: { index: true, follow: false },
};

export default function Termos() {
  const f = FORNECEDOR;
  return (
    <PaginaLegal
      titulo="Termos de uso"
      resumo={
        <ul>
          <li>Você testa grátis por {DIAS_TESTE} dias. Depois, continua usando se pagar a assinatura.</li>
          <li>Sem pagamento, a conta fica só para consulta: nada do que você cadastrou é apagado.</li>
          <li>Os dados dos seus clientes são seus. Nós guardamos e protegemos, e não usamos para mais nada.</li>
          <li>Você pode baixar uma cópia dos seus dados e cancelar quando quiser.</li>
        </ul>
      }
    >
      <h2>1. Quem somos e o que é o sistema</h2>
      <p>
        O sistema de ordens de serviço é oferecido pela {f.razao}, CNPJ {f.cnpj}, com sede em {f.cidade} (“{f.nome}”, “nós”).
        Ele serve para prestadores de serviço e assistências técnicas abrirem ordens de serviço, laudos, orçamentos e propostas,
        organizarem visitas e clientes e enviarem ao cliente um link para ver e aprovar o trabalho.
      </p>
      <p>
        Estes termos valem entre a {f.nome} e a empresa ou pessoa que cria a conta (“você”, “cliente da {f.nome}”).
        Ao criar a conta, você declara que leu e aceita estes termos e a <a href="/privacidade">Política de privacidade</a>,
        e que tem poderes para aceitar em nome da empresa cadastrada.
      </p>

      <h2>2. Conta e acesso</h2>
      <ul>
        <li>Para criar a conta, informe dados verdadeiros e mantenha-os atualizados em <em>Minha empresa</em>.</li>
        <li>O e-mail e a senha são pessoais. Você é responsável por guardá-los e pelo que for feito com eles.</li>
        <li>O dono da conta pode dar acesso a outras pessoas (técnicos ou outros donos) na tela <em>Equipe</em> e responde pelo uso que elas fizerem.</li>
        <li>Se perceber uso indevido da sua conta, troque a senha e avise a {f.nome}.</li>
      </ul>

      <h2>3. Teste grátis, assinatura e pagamento</h2>
      <ul>
        <li>Toda conta nova tem {DIAS_TESTE} dias de teste grátis, sem cartão de crédito e sem cobrança automática.</li>
        <li>Para continuar depois do teste, você contrata a assinatura no valor e no período combinados com a {f.nome} (mensal ou anual). O pagamento é feito por PIX ou outro meio combinado.</li>
        <li>Quando o teste ou o período pago termina sem renovação, a conta fica <strong>só para consulta</strong>: você continua vendo e baixando tudo, mas não cria nem altera nada até renovar. Os links já enviados aos seus clientes continuam abrindo.</li>
        <li>Os valores podem ser reajustados, com aviso de pelo menos 30 dias antes da próxima renovação.</li>
        <li>Pagamentos de períodos já iniciados não são devolvidos, salvo nos casos previstos em lei.</li>
      </ul>

      <h2>4. Seus dados e os dados dos seus clientes</h2>
      <ul>
        <li>Tudo o que você cadastra (ordens, orçamentos, fotos, vídeos, clientes, propostas) pertence a você.</li>
        <li>Em relação aos dados pessoais dos seus clientes, você é o <strong>controlador</strong> e a {f.nome} é a <strong>operadora</strong>, nos termos da Lei Geral de Proteção de Dados (Lei 13.709/2018): tratamos esses dados só para fazer o sistema funcionar, seguindo as suas instruções.</li>
        <li>Cabe a você ter base legal para cadastrar os dados dos seus clientes (por exemplo, a execução do serviço contratado) e informá-los, quando necessário.</li>
        <li>Cada conta só enxerga os próprios dados. Uma empresa não vê os dados de outra.</li>
        <li>O dono da conta pode baixar uma cópia dos dados a qualquer momento (backup).</li>
      </ul>

      <h2>5. Uso permitido</h2>
      <p>Não é permitido usar o sistema para:</p>
      <ul>
        <li>cadastrar conteúdo ilegal, enganoso ou que viole direitos de outras pessoas;</li>
        <li>enviar mensagens em massa não solicitadas;</li>
        <li>tentar acessar dados de outras contas, burlar limites ou prejudicar o funcionamento do sistema;</li>
        <li>copiar, revender ou criar produto concorrente a partir do sistema.</li>
      </ul>
      <p>Nesses casos, a {f.nome} pode suspender a conta, avisando você sempre que possível.</p>

      <h2>6. Disponibilidade e suporte</h2>
      <ul>
        <li>O sistema funciona pela internet e fica disponível o tempo todo, salvo manutenções e falhas dos serviços de hospedagem. Não garantimos funcionamento sem interrupção.</li>
        <li>O suporte é feito pelo WhatsApp {f.zap}, em horário comercial.</li>
        <li>Podemos melhorar e mudar funções do sistema. Mudanças que tirem algo importante serão avisadas antes.</li>
      </ul>

      <h2>7. Responsabilidades</h2>
      <ul>
        <li>Os documentos gerados (laudos, orçamentos, propostas e contratos) são preenchidos por você. O conteúdo técnico, os preços e as condições oferecidas aos seus clientes são de sua responsabilidade.</li>
        <li>O modelo de contrato que acompanha as propostas é um ponto de partida: revise-o antes de usar.</li>
        <li>A {f.nome} não responde por lucros cessantes nem por danos indiretos. Quando houver responsabilidade, ela fica limitada ao valor pago pela assinatura nos 12 meses anteriores ao fato.</li>
      </ul>

      <h2>8. Cancelamento e exclusão</h2>
      <ul>
        <li>Você pode deixar de usar o sistema quando quiser; basta não renovar a assinatura.</li>
        <li>Para apagar a conta e todos os dados, peça pelo WhatsApp {f.zap}. Baixe o backup antes, se quiser guardar uma cópia.</li>
        <li>Contas sem pagamento há mais de 12 meses podem ser apagadas, com aviso prévio de 30 dias pelo e-mail ou WhatsApp cadastrados.</li>
      </ul>

      <h2>9. Mudanças nestes termos</h2>
      <p>
        Estes termos podem ser atualizados. A data da última versão fica no topo desta página. Mudanças importantes serão avisadas
        dentro do sistema antes de valerem.
      </p>

      <h2>10. Lei e foro</h2>
      <p>Estes termos seguem as leis do Brasil. Fica eleito o foro da comarca de {f.cidade.replace('/', ' – ')} para resolver qualquer questão, salvo quando a lei garantir outro foro a você.</p>
    </PaginaLegal>
  );
}
