# Guia interno de um SaaS da rede

Copie o bloco e substitua os trechos entre colchetes. Se faltar uma informação, escreva “verificar no projeto”.

## Prompt reutilizável

```text
Planeje, implemente e valide uma página interna de orientação em [produto e repositório]. Preserve os fluxos existentes, inclusive o assistente de primeiro acesso. O guia deve continuar acessível depois da implantação.

Contexto
- Público que implanta [papel e objetivo]
- Público que usa [papéis e primeiro resultado observável]
- Acesso [onde cada público entra e quais ambientes existem]
- Limites [ações sensíveis, dados proibidos e integrações indisponíveis]
- Referências [marca, tokens, instruções do projeto e documentação vigente]

Quando disponíveis, use $conselho para comparar formas de acesso e riscos, $equipe para coordenar conteúdo, interface e testes, $motionboard-receitas para um único gesto de confirmação e $review-agent para revisar o diff em leitura. Diferencie o parecer da execução e reporte quais papéis realmente participaram.

1. Confira o produto antes de escrever
Inspecione rotas, menus, formulários, permissões e estados vazios. Monte uma tabela por tarefa com público, rótulo exibido, rota, pré-requisito, efeito da ação, sinal de sucesso e fonte verificável no código ou na tela. Confira diferenças entre celular e desktop. Registre lacunas. Exclua instruções não verificadas, inclusive promessas comerciais.

2. Escolha uma entrada segura para cada público
Explique em poucas linhas onde o guia ficará e como voltar à tarefa. Ofereça uma trilha de implantação e outra de operação quando os objetivos forem diferentes. A escolha de trilha só muda o conteúdo. Respeite as permissões reais, inclusive por link direto. Oculte conteúdo restrito de ambientes públicos. Se o acesso faltar, indique quem pode ajudar e como praticar em demonstração isolada.

3. Ensine por tarefas
Comece pelo menor resultado útil. Em cada etapa, escreva um título com verbo, quem pode realizar, o que preparar, passos curtos com os nomes da tela, como conferir o resultado e o que fazer se algo sair errado. Mostre um exemplo fictício. Inclua um atalho que apenas abra a tela permitida. Avise antes de ações com efeito real e deixe a confirmação com a pessoa. Na implantação, peça ao usuário final que repita a tarefa sem ajuda.

4. Facilite a consulta e a retomada
Mostre a próxima ação e o progresso manual. Permita pular, voltar, desmarcar e reabrir uma etapa. Grave localmente só identificadores de etapas e posição, com escopo por produto, versão, ambiente, conta, organização e trilha. Evite dados pessoais, segredos e texto digitado. Se o navegador bloquear o armazenamento, mantenha o guia utilizável e explique a limitação. Diferencie etapa lida de operação concluída no sistema.

Inclua busca por termos usados pelo público, com e sem acentos. Ofereça perguntas frequentes ligadas às etapas, recuperação de busca sem resultados e indicação clara de restrições de acesso. Separe conteúdo e interface para facilitar revisão.

5. Projete para celular
Use a marca oficial, a tipografia e os componentes existentes. Nos produtos HelpDigital, use o arquivo oficial do logotipo adequado ao fundo. Priorize objetivo, próxima ação e índice. Garanta navegação por teclado, foco visível, contraste, alvos confortáveis e estados compreensíveis sem depender de cor. Use movimento apenas para explicar uma mudança de estado e respeite prefers-reduced-motion.

6. Demonstre e revise
Siga o fluxo de entrega do projeto. Forneça prévia navegável isolada, roteiro reproduzível por público, resultados dos testes e limitações. Use apenas dados fictícios. Não dispare mensagens, compras ou alterações reais. Faça revisão independente do código, da experiência e dos links. Corrija os achados e reteste. Identifique onde atualizar cada tarefa e qual teste repetir quando mudar uma tela, permissão ou regra. Aguarde aprovação do resultado antes de integrar ou publicar.
```

## Exemplo preenchido para HelpVitae

- **Produto** — HelpVitae, repositório `fernandohelpdigital/pulse`.
- **Implantação** — O franqueado apresenta a agenda na demonstração e acompanha a equipe até que consiga repetir o percurso.
- **Operação** — A recepção localiza o dia e o profissional, abre “Novo encaixe” e confere o horário na agenda após “Confirmar encaixe” em ambiente de teste.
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

O piloto proposto é pedir a uma pessoa da recepção que localize o horário livre e a um franqueado que prepare a demonstração. Observe se distinguem a simulação da conta real e se conseguem reabrir o tópico sem ajuda. Se confundirem os ambientes, interrompa a apresentação e revise a indicação de contexto. Este piloto com pessoas é separado dos testes automatizados.

### Manutenção

- Em cada mudança de menu, papel ou operação, confira os rótulos e os atalhos na tela real antes de editar `src/guia/conteudo.ts`. Cada etapa precisa de um identificador estável. Troque o identificador se o objetivo mudar.
- O progresso manual usa a chave versionada de `Guia.tsx`. Reavalie a versão ao alterar a estrutura do armazenamento. Nunca guarde nome de paciente, texto da busca ou conteúdo de formulários.
- Execute `node --experimental-strip-types --test scripts/guia.test.mjs`, a checagem de tipos e o build. Teste o retorno do painel com duas abas, uma conta sem Gestão, sessão bloqueada e os links salvos antes da mudança.
- O movimento local usa o momento de confirmação da [receita Checkmark Animation](https://motionboard.app/recipes/checkmark-animation/). O círculo, o traço e o pulso começam com a ação manual. A abertura e o encerramento do filme foram omitidos para manter a leitura contínua. A preferência por movimento reduzido exibe o estado final.
