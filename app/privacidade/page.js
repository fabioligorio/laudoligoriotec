import PaginaLegal from '@/components/PaginaLegal';
import { FORNECEDOR } from '@/lib/legal';

export const metadata = {
  title: 'Política de privacidade',
  description: 'Como o sistema de ordens de serviço da LigorioTec trata dados pessoais (LGPD).',
  robots: { index: true, follow: false },
};

export default function Privacidade() {
  const f = FORNECEDOR;
  return (
    <PaginaLegal
      titulo="Política de privacidade"
      resumo={
        <ul>
          <li>Guardamos só o necessário para o sistema funcionar.</li>
          <li>Não vendemos dados e não usamos os dados dos seus clientes para propaganda.</li>
          <li>Senhas ficam guardadas de forma que nem nós conseguimos lê-las.</li>
          <li>Pagamento online e IA são opcionais: os dados só vão para esses serviços se a empresa ligar a função.</li>
          <li>Você pode pedir acesso, correção ou exclusão dos seus dados quando quiser.</li>
        </ul>
      }
    >
      <h2>1. Quem cuida dos dados</h2>
      <p>
        {f.razao}, CNPJ {f.cnpj}, {f.cidade}. Contato para assuntos de privacidade (encarregado): WhatsApp{' '}
        <a href={f.zapLink} target="_blank" rel="noopener noreferrer">{f.zap}</a>.
      </p>
      <p>Esta política segue a Lei Geral de Proteção de Dados (Lei 13.709/2018, “LGPD”) e explica dois casos diferentes:</p>
      <ul>
        <li><strong>Dados de quem usa o sistema</strong> (as empresas que assinam e as pessoas da equipe delas): aqui a {f.nome} é a <strong>controladora</strong>.</li>
        <li><strong>Dados dos clientes dessas empresas</strong> (quem recebe a ordem de serviço, o orçamento ou a proposta): aqui a empresa que usa o sistema é a <strong>controladora</strong> e a {f.nome} é a <strong>operadora</strong>, tratando os dados só para fazer o sistema funcionar.</li>
      </ul>

      <h2>2. Que dados tratamos</h2>
      <h3>De quem usa o sistema</h3>
      <ul>
        <li><strong>Cadastro:</strong> nome da empresa, nome da pessoa, e-mail, WhatsApp e senha (guardada só como uma “impressão digital” criptográfica, que não permite descobrir a senha).</li>
        <li><strong>Dados da empresa</strong> preenchidos em <em>Minha empresa</em>: razão social, CNPJ ou CPF, endereço, chave PIX, logo e contatos.</li>
        <li><strong>Dados técnicos:</strong> o endereço de internet (IP) usado em tentativas de login e cadastro, guardado por pouco tempo (até 24 horas) para barrar ataques, e registros de acesso mantidos pelo serviço de hospedagem.</li>
        <li><strong>Assinatura:</strong> plano, situação da conta, datas do teste e dos pagamentos registrados e, se a conta veio por indicação, qual conta indicou.</li>
        <li><strong>Verificação em duas etapas</strong> (opcional): a chave secreta que gera os códigos do aplicativo autenticador.</li>
        <li><strong>Cobrança automática</strong> (opcional): a chave da API da conta Asaas da empresa, guardada só no servidor.</li>
        <li><strong>Histórico das ordens:</strong> quem mudou a situação, o pagamento ou o sinal de cada ordem, e quando.</li>
      </ul>
      <h3>Dos clientes das empresas</h3>
      <ul>
        <li>O que a empresa cadastrar: nome, WhatsApp, endereço, equipamento, fotos, vídeos, valores, documentos e anotações do atendimento.</li>
        <li>No pedido de visita feito pelo formulário público: os dados que a própria pessoa informa.</li>
        <li>Na aprovação de uma proposta ou de um orçamento pelo link: o nome de quem aprovou, a assinatura (se feita), os opcionais escolhidos, os dados do contratante informados, a data e hora, o endereço de internet (IP) e o navegador usado, como registro do aceite.</li>
        <li>No pagamento online (quando a empresa liga a cobrança automática): o nome e o CPF ou CNPJ de quem paga, enviados ao Asaas para gerar a cobrança.</li>
      </ul>

      <h2>3. Para que usamos e com que base legal</h2>
      <ul>
        <li><strong>Prestar o serviço contratado</strong> (criar a conta, guardar e mostrar os dados, gerar documentos e links): execução de contrato.</li>
        <li><strong>Segurança</strong> (barrar tentativas de invasão, registrar o aceite de propostas): legítimo interesse e exercício regular de direitos.</li>
        <li><strong>Cobrança e suporte</strong> (avisar sobre o fim do teste, a renovação e atender pedidos): execução de contrato.</li>
        <li><strong>Obrigações legais</strong>, quando houver (por exemplo, guardar registros de acesso pelo prazo do Marco Civil da Internet).</li>
      </ul>
      <p>Não vendemos dados, não fazemos propaganda com eles e não os usamos para treinar sistemas de terceiros.</p>

      <h2>4. Com quem os dados são compartilhados</h2>
      <p>Só com os serviços necessários para o sistema funcionar, que guardam os dados em nosso nome:</p>
      <ul>
        <li><strong>Vercel</strong>: hospedagem do sistema e armazenamento de fotos, vídeos e arquivos.</li>
        <li><strong>Upstash</strong>: banco de dados onde ficam os cadastros.</li>
        <li><strong>Google Fonts</strong>: entrega das fontes de letra das páginas (recebe o endereço de internet de quem abre a página).</li>
      </ul>
      <p>E, só quando a empresa usa estas funções opcionais:</p>
      <ul>
        <li><strong>Asaas</strong> (cobrança automática): recebe o nome, o CPF ou CNPJ de quem paga, o valor e a descrição da cobrança. A cobrança é feita na conta Asaas da própria empresa, que segue os termos e a política de privacidade do Asaas.</li>
        <li><strong>Anthropic</strong> (organizar o laudo com IA): recebe o texto do relato que o técnico escreveu ou ditou, para devolver os campos organizados. Pelos termos comerciais da Anthropic, o que é enviado pela API não é usado, por padrão, para treinar os modelos dela.</li>
        <li><strong>Ditado por voz</strong>: o reconhecimento de voz é feito pelo próprio navegador (Google, no Chrome e no Edge; Apple, no Safari), que recebe o áudio enquanto o botão Ditar está ligado.</li>
      </ul>
      <p>
        Esses serviços ficam fora do Brasil (principalmente nos Estados Unidos). A transferência acontece para executar o contrato
        e com empresas que adotam medidas de segurança reconhecidas.
      </p>
      <p>
        Os botões de WhatsApp apenas abrem o aplicativo com uma mensagem pronta: o envio é feito por você, pelo WhatsApp, e segue
        as regras da Meta. Também podemos entregar dados a autoridades quando a lei ou uma ordem judicial exigir.
      </p>

      <h2>5. Cookies</h2>
      <p>
        Usamos um único cookie, necessário para manter você conectado depois de entrar (dura até 30 dias ou até você sair).
        Não usamos cookies de propaganda nem de rastreamento.
      </p>

      <h2>6. Links enviados aos clientes</h2>
      <p>
        Cada link de ordem, orçamento, proposta ou visita tem um código longo e difícil de adivinhar, e não aparece em buscadores.
        Quem tiver o link consegue abrir a página, por isso a empresa pode desativá-lo ou gerar um novo a qualquer momento.
      </p>

      <h2>7. Por quanto tempo guardamos</h2>
      <ul>
        <li>Os dados da conta e o que foi cadastrado ficam guardados enquanto a conta existir.</li>
        <li>Quando a exclusão é pedida, apagamos em até 30 dias, salvo o que a lei obrigar a manter.</li>
        <li>Contas sem pagamento há mais de 12 meses podem ser apagadas, com aviso prévio de 30 dias.</li>
      </ul>

      <h2>8. Segurança</h2>
      <ul>
        <li>Conexão sempre criptografada (HTTPS).</li>
        <li>Senhas guardadas com criptografia de mão única; limite de tentativas de login; verificação em duas etapas opcional.</li>
        <li>Cada empresa só acessa os próprios dados, e o técnico só vê as ordens que atende.</li>
        <li>Nenhum sistema é 100% invulnerável. Se acontecer um incidente que traga risco, avisamos as empresas afetadas e a Autoridade Nacional de Proteção de Dados, como manda a lei.</li>
      </ul>

      <h2>9. Seus direitos</h2>
      <p>
        Pela LGPD, você pode pedir: confirmação de que tratamos seus dados, acesso a eles, correção, exclusão, portabilidade,
        informação sobre com quem compartilhamos e revisão do consentimento, quando ele for a base do tratamento. Peça pelo WhatsApp{' '}
        {f.zap}; respondemos em até 15 dias.
      </p>
      <p>
        <strong>Se você é cliente de uma empresa que usa o sistema</strong> (recebeu um link de ordem de serviço ou proposta), fale
        primeiro com essa empresa: ela é quem decide sobre os seus dados. Se precisar, também ajudamos a encaminhar o pedido.
      </p>
      <p>Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).</p>

      <h2>10. Mudanças nesta política</h2>
      <p>Quando esta política mudar, a data no topo da página será atualizada, e mudanças importantes serão avisadas no sistema.</p>
    </PaginaLegal>
  );
}
