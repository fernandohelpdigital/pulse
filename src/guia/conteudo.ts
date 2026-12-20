import type { AdminSection } from "../lib/router";
import type { Access } from "../lib/spaces";

export type Roteiro = "clinica" | "franqueado";
export type Licao = {
  id: string;
  titulo: string;
  resumo: string;
  passos: string[];
  resultado: string;
  duvida: string;
  resposta: string;
  secao?: AdminSection;
  acao?: string;
  espacos?: Access[];
};

export const roteiros: Record<Roteiro, Licao[]> = {
  clinica: [
    {
      id: "agenda",
      titulo: "Conheça a agenda",
      resumo: "Encontre uma consulta e confira o dia, o horário e quem vai atender.",
      passos: [
        "Abra a agenda, selecione Hoje e escolha Dia para ver os horários em detalhe.",
        "Confira o profissional selecionado. Para procurar em outra data, use as setas ou mude para Semana ou Mês.",
        "Localize a consulta pela busca. Compare o início e o fim do atendimento com os horários vizinhos.",
      ],
      resultado: "Você encontrou a consulta na agenda do profissional certo e identificou o próximo horário livre.",
      duvida: "Por que a agenda parece vazia?",
      resposta: "Volte a Hoje e limpe a busca e os filtros. No Consultório, a agenda pode abrir com o seu nome selecionado. Se for uma clínica nova, peça à gestão que confira horários, equipe e serviços.",
      secao: "agenda", acao: "Abrir agenda",
    },
    {
      id: "implantacao",
      titulo: "Prepare a clínica",
      resumo: "Antes de abrir horários, combine com a equipe o que a clínica oferece e quando atende.",
      passos: [
        "No assistente de primeiro acesso, confira os dados da clínica, os dias de atendimento e os horários de abertura e fechamento.",
        "Revise profissionais e serviços com o responsável. Deixe as decisões de pagamento com o titular da conta.",
        "Na Gestão, abra Serviços. Use Editar para conferir a duração e o valor de um item existente ou Novo serviço para incluir um procedimento autorizado.",
        "Se fez uma alteração autorizada, escolha Salvar ou Criar serviço e confira a lista antes de agendar.",
      ],
      resultado: "A equipe reconhece os serviços na lista e sabe quanto tempo reservar para cada um.",
      duvida: "O assistente de primeiro acesso não apareceu. O que faço?",
      resposta: "Ele acompanha a implantação da clínica pela Gestão e não aparece na demonstração. Para revisar um cadastro existente, abra Serviços. Marcar uma etapa deste guia não altera a configuração da conta.",
      secao: "servicos", acao: "Abrir serviços", espacos: ["gestao"],
    },
    {
      id: "equipe",
      titulo: "Confira os acessos",
      resumo: "Verifique se cada pessoa consegue abrir as telas que usa no trabalho.",
      passos: [
        "Na Gestão, abra Configurações e expanda Funcionários.",
        "Localize a pessoa e confira a equipe atribuída a ela. Compare os espaços liberados com as tarefas autorizadas.",
        "Peça que ela entre com o próprio login e localize a agenda no menu. Se houver mais de um espaço, confira qual está selecionado.",
      ],
      resultado: "Cada pessoa identifica o próprio espaço de trabalho e consegue abrir sua agenda.",
      duvida: "Posso compartilhar o acesso do proprietário?",
      resposta: "Mantenha uma conta por pessoa. Se faltar uma opção, peça à gestão que revise as permissões da equipe.",
      secao: "configuracoes", acao: "Abrir configurações", espacos: ["gestao"],
    },
    {
      id: "agendamento",
      titulo: "Marque uma consulta",
      resumo: "Reserve um horário e evite duplicar o cadastro do paciente.",
      passos: [
        "Na agenda, escolha a data e confira a disponibilidade do profissional. Selecione Novo encaixe.",
        "Procure o paciente por nome ou telefone. Use Novo paciente só depois de conferir que ele ainda não tem cadastro.",
        "Escolha o profissional e o serviço. Confira a data, o horário de início e a duração.",
        "Para uma marcação autorizada, selecione Confirmar encaixe. Para treinar, use exclusivamente a demonstração com dados fictícios.",
      ],
      resultado: "A consulta aparece uma única vez, no dia e na agenda do profissional escolhido.",
      duvida: "O horário já está ocupado. Posso continuar?",
      resposta: "Procure outra faixa livre. Só use a opção de sobreposição quando o responsável pela agenda autorizar o encaixe.",
      secao: "agenda", acao: "Abrir agenda", espacos: ["gestao", "recepcao"],
    },
    {
      id: "chegada",
      titulo: "Registre a chegada",
      resumo: "Passe uma consulta agendada para a fila de atendimento.",
      passos: [
        "Abra Atendimentos e consulte Agendados.",
        "Confirme com a pessoa sua identificação, o horário e o profissional responsável.",
        "Com o paciente na recepção, selecione Chegou. Confira a mudança de estado na fila.",
      ],
      resultado: "A consulta aparece como Aguardando para a equipe que vai atender.",
      duvida: "Por que não encontro Chegou?",
      resposta: "Veja se a pessoa já está na fila. A opção depende da permissão do usuário e de a consulta estar agendada ou confirmada.",
      secao: "atendimentos", acao: "Abrir atendimentos", espacos: ["recepcao", "gestao"],
    },
    {
      id: "escuta",
      titulo: "Registre a escuta inicial",
      resumo: "Identifique quem aguarda a enfermagem e confira o registro da escuta.",
      passos: [
        "Em Atendimentos, localize a pessoa na fila e confirme a identidade e o profissional de destino.",
        "Selecione Escuta e preencha somente as informações coletadas pela equipe autorizada, conforme a rotina da clínica.",
        "Revise o registro e selecione Salvar escuta. Confira a confirmação na fila.",
      ],
      resultado: "A fila exibe a marca de conclusão junto a Escuta.",
      duvida: "Como confiro uma escuta que já foi feita?",
      resposta: "Se a pessoa ainda estiver na fila e a opção estiver disponível, selecione Escuta novamente para rever o registro.",
      secao: "atendimentos", acao: "Consultar a fila", espacos: ["enfermagem"],
    },
    {
      id: "consultorio",
      titulo: "Inicie ou retome a consulta",
      resumo: "Encontre sua fila e abra o atendimento certo sem duplicar o registro.",
      passos: [
        "No Consultório, abra Atendimentos e confira a pessoa e o serviço na sua fila.",
        "Selecione Chamar apenas quando estiver pronto para receber a pessoa. A chamada pode aparecer na TV da sala de espera.",
        "Escolha Atender para iniciar ou Continuar para retomar. Confira o paciente na tela antes de registrar qualquer informação.",
      ],
      resultado: "O atendimento da pessoa correta está aberto para você.",
      duvida: "Uma consulta já começou. Preciso chamar de novo?",
      resposta: "Use Continuar para reabrir o atendimento em curso. Confirme a identidade da pessoa antes de prosseguir.",
      secao: "atendimentos", acao: "Abrir minha fila", espacos: ["profissional"],
    },
    {
      id: "turno",
      titulo: "Passe o turno",
      resumo: "Identifique as pendências que precisam de acompanhamento.",
      passos: [
        "Em Atendimentos, confira quem ainda aguarda ou está em atendimento no seu espaço.",
        "Compare a fila com os horários do dia e identifique quem dará continuidade a cada pendência.",
        "Use o canal interno autorizado para combinar a passagem do turno. Evite capturas com informações de pacientes.",
      ],
      resultado: "A equipe que assume o turno sabe quais atendimentos estão pendentes e quem vai acompanhá-los.",
      duvida: "Devo encerrar tudo para limpar a fila?",
      resposta: "Mantenha o estado que corresponde ao atendimento real. Confirme qualquer dúvida com quem realizou a consulta.",
      secao: "atendimentos", acao: "Revisar a fila",
    },
  ],
  franqueado: [
    {
      id: "demonstracao",
      titulo: "Prepare a demonstração",
      resumo: "Mostre o HelpVitae sem expor a rotina de uma clínica real.",
      passos: [
        "Abra uma janela privativa separada das sessões de trabalho. Use a opção de demonstração do HelpVitae disponível na sua unidade.",
        "Confirme a faixa Demo HelpVitae no painel e confira se os registros são de exemplo. Só então escolha uma consulta fictícia para apresentar.",
        "Feche as outras abas, silencie notificações e compartilhe apenas a janela de demonstração.",
      ],
      resultado: "A janela escolhida mostra a faixa de demonstração e somente dados fictícios.",
      duvida: "A faixa de demonstração não apareceu. Posso apresentar?",
      resposta: "Interrompa o compartilhamento. Confirme a sessão ou use materiais aprovados com exemplos fictícios. Selecionar Franqueado neste guia não muda a sua conta.",
    },
    {
      id: "diagnostico",
      titulo: "Entenda a rotina",
      resumo: "Escolha o que demonstrar a partir de uma dificuldade concreta da equipe.",
      passos: [
        "Pergunte como a clínica marca uma consulta e quem recebe o paciente.",
        "Descubra onde a equipe perde tempo. Pode ser na busca de horários, na chegada ou na passagem para o consultório.",
        "Combine uma tarefa que a pessoa quer aprender. Peça um exemplo fictício e evite nomes ou dados de pacientes.",
      ],
      resultado: "Você consegue explicar qual tarefa a equipe quer resolver e quem a executa.",
      duvida: "A clínica quer conhecer tudo. Por onde começo?",
      resposta: "Mostre primeiro o percurso de uma consulta. Depois aprofunde a parte mais importante para quem está assistindo.",
    },
    {
      id: "apresentacao",
      titulo: "Mostre uma consulta",
      resumo: "Ligue a agenda, a recepção e o consultório com um único exemplo.",
      passos: [
        "Na demonstração, localize uma consulta fictícia de hoje e mostre o filtro por profissional.",
        "Abra Atendimentos. Mostre Agendados e explique como a recepção registra a chegada com Chegou.",
        "Mostre a fila e peça que a equipe identifique quem acompanha a próxima etapa. Evite acionar chamadas, mensagens ou cobranças.",
      ],
      resultado: "A pessoa identifica onde procurar o horário e como acompanhar a chegada até o consultório.",
      duvida: "O exemplo da agenda não aparece na fila. O que explico?",
      resposta: "Confira Agendados. A recepção registra a chegada quando o paciente se apresenta. Use os exemplos disponíveis para mostrar a diferença.",
    },
    {
      id: "plano",
      titulo: "Planeje a implantação",
      resumo: "Defina com a clínica quem aprova a configuração e quem acompanha a primeira semana.",
      passos: [
        "Confirme a unidade responsável pela indicação no CAF. Use apenas o fluxo oficial disponível. Se faltar o vínculo da unidade, peça a conferência no CAF antes de encaminhar o cadastro.",
        "Combine com o titular quem vai conferir os horários, profissionais, serviços e durações. Dispense dados de pacientes.",
        "Oriente o titular a concluir o cadastro e o primeiro acesso com a própria conta. Mantenha senhas, códigos de verificação e dados de pagamento sob controle dele.",
      ],
      resultado: "A clínica tem um titular, uma lista de configurações a revisar e um responsável por cada decisão.",
      duvida: "Posso montar um link usando a sigla da unidade?",
      resposta: "A mesma sigla pode identificar mais de uma unidade. Confira a origem no CAF e interrompa o envio se houver dúvida. Não improvise códigos nem substitua o convite por um link genérico.",
    },
    {
      id: "treinamento",
      titulo: "Treine cada função",
      resumo: "Peça que a própria equipe repita as tarefas na demonstração.",
      passos: [
        "Peça à recepção que encontre uma consulta de exemplo e indique onde registrar a chegada.",
        "Convide enfermagem e consultório a localizar a fila e explicar como reconhecem uma consulta em andamento.",
        "Peça à gestão que abra Serviços no menu e depois localize Funcionários em Configurações. Retome os passos que precisaram de ajuda.",
      ],
      resultado: "Cada participante consegue mostrar o próximo passo da própria rotina sem sua orientação.",
      duvida: "E se alguém não encontrar o mesmo menu?",
      resposta: "Confira o espaço selecionado. As opções dependem da função. A gestão deve revisar o acesso antes de ampliar permissões.",
    },
    {
      id: "entrega",
      titulo: "Entregue e acompanhe",
      resumo: "Combine a passagem para a equipe da clínica e uma data para o retorno.",
      passos: [
        "Peça à equipe que refaça a tarefa combinada no início. Confira o resultado com o responsável.",
        "Registre o que foi validado, o que falta configurar e quem vai resolver cada pendência.",
        "Mostre como reabrir Guia de uso no menu. Combine o canal de suporte da unidade e uma data de retorno.",
      ],
      resultado: "O responsável conhece as pendências, o próximo contato e como retomar o aprendizado.",
      duvida: "O que pedir quando a clínica relatar uma dificuldade?",
      resposta: "Peça o nome da tela, a ação tentada e o resultado esperado. Oriente a equipe a omitir senhas, dados clínicos e imagens que identifiquem pacientes.",
    },
  ],
};
