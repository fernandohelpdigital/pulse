// Cada linha representa um controle ou uma decisão, seu estado depois da ação e a legenda.
type Acao = [campo: string, antes: string, depois: string, legenda: string];
type Cena = { tela: string; passos: [Acao, Acao, Acao] };

export const cenas = {
  agenda: {
    tela: "Agenda",
    passos: [
      ["Hoje", "Semana", "Dia", "Escolha Hoje e mude a visualização para Dia."],
      ["Profissional", "Todos", "Dra. Lia", "Filtre a agenda pela profissional que vai atender."],
      ["09h00 – 09h30", "Buscar consulta", "Ana • Consulta", "Localize Ana e confira o início e o fim da consulta."],
    ],
  },
  implantacao: {
    tela: "Gestão",
    passos: [
      ["Primeiro acesso", "Horários", "Seg a sex • 8h às 18h", "Confira os dias e horários com o titular da clínica."],
      ["Serviços", "Consulta", "Editar", "Localize Consulta em Serviços e escolha Editar."],
      ["Duração", "Conferir", "30 minutos", "Confira a duração combinada antes de liberar a agenda."],
    ],
  },
  equipe: {
    tela: "Configurações",
    passos: [
      ["Funcionários", "Expandir", "Bia", "Abra Funcionários e localize a pessoa pelo nome."],
      ["Equipe", "Conferir", "Recepção", "Compare a equipe atribuída com as tarefas autorizadas."],
      ["Acesso de Bia", "Login próprio", "Agenda Blindada", "Peça a Bia que entre com o próprio acesso e encontre a agenda."],
    ],
  },
  agendamento: {
    tela: "Agenda",
    passos: [
      ["Hoje • Dra. Lia", "09h00 livre", "Novo encaixe", "Confira o horário livre e escolha Novo encaixe."],
      ["Paciente", "Buscar", "Ana • Consulta", "Localize o cadastro de Ana e selecione o serviço Consulta."],
      ["09h00 • 30 min", "Confirmar encaixe", "Agendado", "Revise os dados. Ao confirmar, confira a consulta na agenda."],
    ],
  },
  chegada: {
    tela: "Atendimentos",
    passos: [
      ["Agendados", "Hoje", "09h00 • Ana", "Em Agendados, localize a consulta das nove."],
      ["Ana • Consulta", "Conferir", "Dra. Lia", "Confirme a identidade, o horário e a profissional com Ana."],
      ["Fila", "Chegou", "Aguardando", "Selecione Chegou. A equipe já vê Ana em Aguardando."],
    ],
  },
  escuta: {
    tela: "Atendimentos",
    passos: [
      ["Aguardando", "Ana", "Ana • Dra. Lia", "Confira a identidade e o destino na fila."],
      ["Escuta", "Abrir", "Revisar registro", "A equipe autorizada registra e revisa apenas o que foi coletado."],
      ["Fila", "Salvar escuta", "Escuta ✓", "Selecione Salvar escuta e procure a marca de conclusão na fila."],
    ],
  },
  consultorio: {
    tela: "Consultório",
    passos: [
      ["Atendimentos", "Minha fila", "Ana • Consulta", "Confirme o nome e o serviço na sua fila."],
      ["Sala de espera", "Chamar", "Chamada feita", "Use Chamar quando estiver pronto. A chamada pode aparecer na TV."],
      ["Ana", "Atender", "Em atendimento", "Use Atender para iniciar ou Continuar para retomar a consulta."],
    ],
  },
  turno: {
    tela: "Passagem de turno",
    passos: [
      ["Atendimentos", "Minha fila", "1 aguardando", "Veja se alguém ainda aguarda atendimento no seu espaço."],
      ["Agenda", "Comparar", "Retorno • 13h00", "Compare a fila com os horários que ainda precisam de atenção."],
      ["Canal interno", "Combinar", "Bia acompanha", "Defina quem acompanha o retorno. Evite compartilhar dados de pacientes."],
    ],
  },
  demonstracao: {
    tela: "Preparação",
    passos: [
      ["Navegador", "Nova janela", "Privativa", "Separe a demonstração das sessões de trabalho."],
      ["Painel", "Conferir faixa", "Demo HelpVitae", "Confira a faixa de demonstração e os registros fictícios."],
      ["Compartilhar", "Escolher aba", "Só a apresentação", "Silencie as notificações e compartilhe apenas a aba da apresentação."],
    ],
  },
  diagnostico: {
    tela: "Conversa com a clínica",
    passos: [
      ["Quem recebe?", "Perguntar", "Recepção", "Pergunte quem marca os horários e recebe as pessoas."],
      ["Onde há demora?", "Escutar", "Na chegada", "Peça que a equipe descreva a dificuldade sem citar pacientes."],
      ["O que treinar?", "Combinar", "Registrar chegada", "Combine uma tarefa para a equipe praticar com um exemplo fictício."],
    ],
  },
  apresentacao: {
    tela: "Da agenda à fila",
    passos: [
      ["Agenda", "Dra. Lia", "09h00 • Ana", "Mostre a consulta fictícia pelo filtro da profissional."],
      ["Agendados", "Chegou", "Aguardando", "Mostre a mudança de estado de Ana quando a recepção registra a chegada."],
      ["Próximo passo", "Quem assume?", "Consultório", "Peça que a equipe identifique quem acompanha a fila."],
    ],
  },
  plano: {
    tela: "Implantação",
    passos: [
      ["Indicação", "Conferir no CAF", "Unidade vinculada", "Confirme a origem no CAF. Se faltar o vínculo, peça a conferência."],
      ["Configuração", "Definir responsável", "Gestão da clínica", "Combine quem revisa profissionais, horários e serviços."],
      ["Primeiro acesso", "Combinar", "Titular da conta", "O titular conclui o cadastro com a própria conta e guarda os códigos."],
    ],
  },
  treinamento: {
    tela: "Prática por função",
    passos: [
      ["Recepção", "Localizar Ana", "Chegou", "Peça que a recepção aponte onde registrar a chegada."],
      ["Equipe clínica", "Localizar a fila", "Em atendimento", "Peça que a equipe identifique uma consulta em andamento."],
      ["Gestão", "Configurações", "Funcionários", "Peça à gestão que encontre os serviços e depois os acessos da equipe."],
    ],
  },
  entrega: {
    tela: "Acompanhamento",
    passos: [
      ["Recepção", "Refazer tarefa", "Chegada validada", "Peça que a equipe repita a tarefa sem ajuda e confira o resultado."],
      ["Pendência", "Revisar horários", "Gestão assume", "Anote a pendência e quem ficou responsável por resolvê-la."],
      ["Suporte", "Combinar retorno", "Sexta • 10h00", "Mostre o Guia de uso e combine um canal e uma data para o retorno."],
    ],
  },
} satisfies Record<string, Cena>;

export type Tarefa = keyof typeof cenas;
export const cenasPorId: Readonly<Partial<Record<string, Cena>>> = cenas;

// Só há cenas de atendimento na aba compartilhável.
export const apresentacao = [
  ["agendamento", "Há um horário livre?", "A recepção encontra uma vaga e marca a consulta de Ana na agenda da Dra. Lia."],
  ["agenda", "Onde ficou a consulta?", "O filtro por profissional mostra quem vai atender Ana e quanto tempo foi reservado."],
  ["chegada", "Ana chegou. Quem já sabe?", "Quando a recepção registra a chegada, a equipe acompanha a mudança na fila."],
  ["consultorio", "Quem atende agora?", "No consultório, a profissional confere a fila e inicia o atendimento de Ana."],
] as const satisfies ReadonlyArray<readonly [Tarefa, string, string]>;
