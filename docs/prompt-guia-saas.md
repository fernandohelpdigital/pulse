# Guia interno de um SaaS da rede

Copie o bloco e substitua os trechos entre colchetes. Se faltar uma informação, escreva “verificar no projeto”.

## Prompt reutilizável

```text
Planeje, implemente e valide uma página interna de orientação em [produto e repositório]. Preserve os fluxos existentes, inclusive o assistente de primeiro acesso. O guia deve continuar acessível depois da implantação.

Contexto
- Público que implanta [papel e objetivo]
- Público que usa [papéis e primeiro resultado observável]
- Acesso [onde cada público entra e quais ambientes existem]
- Apresentação [dificuldade do cliente, cena a mostrar e resultado verificável]
- Limites [ações sensíveis, dados proibidos e integrações indisponíveis]
- Mídia opcional [vídeos de apoio autorizados ou nenhum]
- Referências [marca, tokens, instruções do projeto e documentação vigente]

Quando disponíveis, use $conselho para comparar formas de acesso e riscos, $equipe para coordenar conteúdo, interface e testes, $motionboard-receitas para guiar o olhar entre ações e $review-agent para revisar o diff em leitura. Diferencie o parecer da execução e reporte quais papéis realmente participaram.

1. Confira o produto antes de escrever
Inspecione rotas, menus, formulários, permissões e estados vazios. Monte uma tabela por tarefa com público, rótulo exibido, rota, pré-requisito, efeito da ação, sinal de sucesso e fonte verificável no código ou na tela. Confira diferenças entre celular e desktop. Registre lacunas. Exclua instruções não verificadas, inclusive promessas comerciais.

2. Escolha uma entrada segura para cada público
Explique em poucas linhas onde o guia ficará e como voltar à tarefa. Ofereça uma trilha de implantação e outra de operação quando os objetivos forem diferentes. A escolha de trilha só muda o conteúdo. Respeite as permissões reais, inclusive por link direto. Oculte conteúdo restrito de ambientes públicos. Se o acesso faltar, indique quem pode ajudar e como praticar em demonstração isolada.

3. Ensine por tarefas
Comece pelo menor resultado útil. Em cada etapa, escreva um título com verbo, quem pode realizar, o que preparar, passos curtos com os nomes da tela, como conferir o resultado e o que fazer se algo sair errado. Mostre um exemplo fictício. Inclua um atalho que apenas abra a tela permitida. Avise antes de ações com efeito real e deixe a confirmação com a pessoa. Na implantação, peça ao usuário final que repita a tarefa sem ajuda.

4. Demonstre cada tarefa no navegador
Associe cada identificador de tarefa a uma simulação nativa animada com dados fictícios. Mostre o estado inicial, destaque o controle exato, reproduza a ação e mostre o resultado com uma legenda curta. Para conversas e decisões, encene pergunta, escolha e consequência sem inventar telas. Reutilize componentes e textos verificados. Não acione a API da operação.

Inspire-se no Focus Hop do Motionboard para deslocar a ênfase entre controles sem roubar o foco do teclado. Comece por ação da pessoa. Ofereça pausa, retomada, quadro anterior, próximo e repetição. Mostre posição e total. Ao trocar de tarefa ou sair, pare a reprodução. Com movimento reduzido, mantenha os mesmos quadros, legendas e navegação manual sem transições. Assistir não marca a tarefa como concluída.

5. Separe a apresentação comercial do treinamento
Só abra a apresentação em sessão de demonstração confirmada pelo sistema. Valide também a entrada direta. Uma aba nova compartilha cookies, por isso confirme o ambiente antes de mostrar a primeira cena. Abra em aba isolada sem acesso à aba de origem. Se a sessão for real, de visitante, expirada ou incerta, bloqueie a apresentação e oriente o acesso seguro à demo. Não altere a conta da pessoa. A aba compartilhada deve receber apenas a decisão de acesso, sem perfil ou lista de clientes. Ao recuperar o foco, oculte a cena e confira a sessão novamente. Se o acesso continuar válido, preserve o quadro pausado até a pessoa retomar. Se for negado, descarte a cena. Teste também uma resposta atrasada depois do encerramento.

Monte um roteiro curto com cenas aprovadas para o cliente. Abra com uma dificuldade concreta, mostre a tarefa, destaque o resultado visível e termine com uma pergunta sobre a rotina. Sinalize a simulação o tempo todo. Exclua dados do painel, anotações do apresentador, informações internas, preços não verificados, vendas e envios reais. A saída deve manter o painel fora do compartilhamento e preservar a posição e o progresso no guia original.

6. Facilite a consulta e a retomada
Mostre a próxima ação e o progresso manual. Permita pular, voltar, desmarcar e reabrir uma etapa. Grave localmente só identificadores de etapas e posição, com escopo por produto, versão, ambiente, conta, organização e trilha. Evite dados pessoais, segredos e texto digitado. Se o navegador bloquear o armazenamento, mantenha o guia utilizável e explique a limitação. Diferencie etapa lida de operação concluída no sistema.

Inclua busca por termos usados pelo público, com e sem acentos. Ofereça perguntas frequentes ligadas às etapas, recuperação de busca sem resultados e indicação clara de restrições de acesso. Separe conteúdo e interface para facilitar revisão.

7. Projete para celular
Use a marca oficial, a tipografia e os componentes existentes. Nos produtos HelpDigital, use o arquivo oficial do logotipo adequado ao fundo. Priorize objetivo, próxima ação e índice. Garanta navegação por teclado, foco visível, contraste, alvos confortáveis e estados compreensíveis sem depender de cor. Use movimento apenas para explicar uma mudança de estado e respeite prefers-reduced-motion.

8. Use vídeo apenas como apoio
A simulação React é uma sequência de estados interativos. Teste os controles no navegador. Se houver um vídeo de apoio, use $remotion-multimedia e Mediabunny para medir o arquivo antes de incorporá-lo. Registre duração em segundos, largura e altura de exibição em pixels. Confira enquadramento, legendas e alternativa textual. Se faltar faixa de vídeo ou a leitura falhar, mantenha a simulação disponível. Só relate um vídeo renderizado se o arquivo realmente foi gerado e conferido.

9. Demonstre e revise
Siga o fluxo de entrega do projeto. Entregue a matriz de tarefas com as cenas e os resultados esperados, a prévia navegável isolada, o roteiro reproduzível por público, os testes e as limitações. Use apenas dados fictícios. Não dispare mensagens, compras ou alterações reais. Faça revisão independente do código, da experiência e dos links. Corrija os achados e reteste. Identifique onde atualizar cada tarefa e qual teste repetir quando mudar uma tela, permissão ou regra. Aguarde aprovação do resultado antes de integrar ou publicar.
```

## Exemplo preenchido para HelpVitae

- **Produto** — HelpVitae, repositório `fernandohelpdigital/pulse`.
- **Implantação** — O franqueado apresenta a agenda na demonstração e acompanha a equipe até que consiga repetir o percurso.
- **Operação** — A recepção localiza o dia e o profissional, abre “Novo encaixe” e confere o horário na agenda após “Confirmar encaixe” em ambiente de teste.
- **Demonstração da tarefa** — No exemplo de encaixe, destacar o horário, o controle de confirmação e a consulta fictícia na agenda. O clique simulado não grava uma consulta.
- **Apresentação à clínica** — “Como o consultório descobre que alguém já chegou?” Mostrar uma consulta fictícia em Agendados, destacar Chegou e conferir Aguardando. Encerrar com “Quem acompanha essa fila na sua equipe?”
- **Acesso** — Verificar os rótulos de agenda por espaço em `src/components/AdminShell.tsx`. O franqueado pode orientar pela demonstração sem receber a senha da clínica.
- **Limites** — Sem pacientes reais, mensagens, cobranças ou promessas de comissão. Preservar a origem do convite ao abrir a demonstração.
- **Referências** — Conferir `src/pages/AdminAgenda.tsx`, `src/components/PrimeiroAcesso.tsx`, `src/styles/tokens.css` e o selo oficial da HelpDigital.

## Teste de aceite para qualquer SaaS

| Cenário | Evidência de aprovação |
| --- | --- |
| Primeiro uso | Uma pessoa de cada público encontra a tarefa, explica o resultado esperado e o reconhece na demonstração sem ajuda. |
| Consulta | Uma busca sem acento encontra o tema. Uma consulta sem correspondência permite limpar a busca e voltar ao índice. |
| Retomada | Após recarregar, a pessoa retoma a mesma etapa. Outra conta ou organização não herda o progresso. O guia abre com armazenamento bloqueado. |
| Acesso insuficiente | O atalho e a URL direta respeitam as permissões. O guia oferece uma alternativa segura. |
| Celular e teclado | Em 320 e 390 px, sem rolagem horizontal. No desktop, o foco segue a ordem de leitura. Com movimento reduzido, o resultado permanece claro. |
| Cobertura | Cada identificador de tarefa tem uma cena com início, ação e desfecho legível. Nenhuma cena efetua a operação real. |
| Controle | Pausar, voltar, avançar, retomar e repetir funcionam sem saltos. Trocar de tarefa interrompe a cena anterior. Com movimento reduzido, é possível percorrer todos os quadros manualmente. |
| Entrada comercial | Sessão demo confirmada abre a apresentação em outra aba. Conta real, visitante e link direto sem sessão demo não exibem cenas comerciais. |
| Saída comercial | Ao fechar a apresentação, a aba original mantém tópico e progresso. O público só vê exemplos fictícios. Nenhuma escrita, mensagem, cobrança ou edição de progresso decorre da reprodução. |
| Vídeo opcional | Se houver arquivo, a ficha contém duração e dimensões medidas. Se não houver, a avaliação cobre a simulação no navegador. |
| Manutenção | A revisão identifica a fonte de cada instrução e detecta links quebrados ou rótulos alterados antes da publicação. |

## Implementação de referência no HelpVitae

O guia pode ser aberto pelo menu **Guia de uso** ou em `/admin/guia`. O endereço `/admin/guia#franqueado/demonstracao` abre o roteiro de implantação após a autenticação. Usar um link de etapa exige uma sessão com o espaço correspondente. A escolha de roteiro altera apenas as instruções.

| Tarefa | Pessoa e condição | Destino e ação | Como conferir | Fonte |
| --- | --- | --- | --- | --- |
| Localizar horário | Todos os espaços, agenda disponível | `/admin/agenda`, escolher Hoje e o período | Data e profissional conferem | `AdminAgenda.tsx`, `AdminShell.tsx` |
| Preparar a clínica | Gestão, titular responsável | Primeiro acesso e `/admin/servicos` | Lista com duração e valor revisados | `PrimeiroAcesso.tsx`, `AdminServicos.tsx` |
| Conferir equipe | Gestão, usuário cadastrado | `/admin/configuracoes`, Funcionários | A pessoa confere o próprio menu | `AdminConexoes.tsx`, `spaces.ts` |
| Reservar um horário | Gestão ou recepção, marcação autorizada | Agenda, Novo encaixe, Confirmar encaixe | Uma consulta no horário certo | `AdminAgenda.tsx` |
| Registrar chegada | Gestão ou recepção, paciente presente | `/admin/atendimentos`, Agendados, Chegou | Consulta em Aguardando | `AdminAtendimentos.tsx` |
| Acompanhar a fila | Enfermagem ou consultório, conforme o espaço | Atendimentos, Escuta ou Atender e Continuar | Registro correspondente aberto ou atualizado | `AdminAtendimentos.tsx`, `spaces.ts` |
| Demonstrar e entregar | Franqueado, demonstração confirmada | Guia, Franqueado, exercícios e roteiro | Equipe repete a tarefa com dados fictícios | `AuthGate.tsx`, `AdminShell.tsx`, `guia/conteudo.ts` |

### Matriz de cenas para revisar

A tabela complementa as permissões acima. Cada linha é um roteiro de teste. Nas tarefas de orientação, o resultado é uma decisão que a pessoa consegue explicar.

| Tarefa | Ação em destaque | Resultado para conferir |
| --- | --- | --- |
| Conheça a agenda | Escolher data e profissional | Horários do dia certo |
| Prepare a clínica | Conferir um serviço | Duração revisada |
| Confira os acessos | Revisar a função | Menu adequado ao papel |
| Marque uma consulta | Selecionar o horário e confirmar o encaixe | Um único agendamento no horário escolhido |
| Registre a chegada | Passar de Agendados para Chegou | Pessoa em Aguardando |
| Registre a escuta inicial | Revisar e salvar a escuta | Marca de conclusão na fila |
| Inicie ou retome a consulta | Escolher Atender ou Continuar | Atendimento correto aberto |
| Passe o turno | Identificar uma pendência e atribuir acompanhamento | Próximo responsável definido |
| Prepare a demonstração | Distinguir exemplo de conta real | Sessão de demonstração confirmada |
| Entenda a rotina | Escolher uma dificuldade da equipe | Tarefa relevante selecionada |
| Mostre uma consulta | Acompanhar a consulta da agenda à fila | A equipe explica a mudança de estado |
| Planeje a implantação | Combinar quem revisa cada configuração | Responsáveis definidos |
| Treine cada função | Convidar a equipe a repetir a tarefa | Cada pessoa explica o próximo passo |
| Entregue e acompanhe | Rever pendências e combinar retorno | Responsável e próximo contato definidos |

Para o modo comercial, use somente a seleção de cenas voltadas ao cliente. A trilha de implantação continua disponível para preparar o franqueado fora do compartilhamento.

O piloto proposto é pedir a uma pessoa da recepção que localize o horário livre e a um franqueado que prepare a demonstração. Observe se distinguem a simulação da conta real e se conseguem reabrir o tópico sem ajuda. Se confundirem os ambientes, interrompa a apresentação e revise a indicação de contexto. Este piloto com pessoas é separado dos testes automatizados.

### Manutenção

- Em cada mudança de menu, papel ou operação, confira os rótulos e os atalhos na tela real antes de editar `src/guia/conteudo.ts`. Cada etapa precisa de um identificador estável. Troque o identificador se o objetivo mudar.
- O progresso manual usa a chave versionada de `Guia.tsx`. Reavalie a versão ao alterar a estrutura do armazenamento. Nunca guarde nome de paciente, texto da busca ou conteúdo de formulários.
- Execute `node --experimental-strip-types --test scripts/guia.test.mjs`, a checagem de tipos e o build. Teste o retorno do painel com duas abas, uma conta sem Gestão, sessão bloqueada e os links salvos antes da mudança.
- O foco entre ações segue a referência [Focus Hop](https://motionboard.app/recipes/focus-hop/). A confirmação manual usa o gesto da [receita Checkmark Animation](https://motionboard.app/recipes/checkmark-animation/). O círculo, o traço e o pulso começam com a ação manual. A abertura e o encerramento do filme foram omitidos para manter a leitura contínua. A preferência por movimento reduzido exibe o estado final.
- Para revisar um vídeo opcional com Mediabunny, abra um Input, meça a duração com input.computeDuration() e obtenha a faixa com input.getPrimaryVideoTrack(). Leia displayWidth e displayHeight da faixa. Aguarde os métodos assíncronos e libere o arquivo com input.dispose() ao terminar. Uma duração estimada das cenas interativas não substitui essa medição.
