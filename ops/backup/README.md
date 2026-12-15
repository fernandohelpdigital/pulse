# Backup externo do HelpVitae

O coletor usa Python 3.10 ou superior, o pacote `cryptography` e OpenSSH. A VPS mantém o backup diário que já faz com o SQLite. O PC busca o último arquivo diário concluído por SSH, com autenticação por chave e verificação do host. O coletor não transfere o arquivo de configuração do servidor.

## Preparar

Defina `HELPVITAE_BACKUP_KEY` com 32 bytes aleatórios representados por 64 caracteres hexadecimais em `~/.claude/.env` ou injete o valor pelo cofre do operador. Mantenha uma cópia de recuperação da chave em cofre separado. Sem a chave não há recuperação. Nunca use a pasta do projeto ou a do backup para armazená-la.

Use um host SSH verificado, de preferência com acesso somente de leitura aos arquivos de backup. O destino deve ser uma pasta privada fora do repositório e fora da VPS.

## Validar e coletar

```powershell
python -B ops/backup/test_backup.py -v
python -B ops/backup/backup.py pull HOST_SSH DIRETORIO
python -B ops/backup/backup.py verify DIRETORIO/AAAA-MM-DD.tar.gz.hvb
```

Para selecionar o arquivo de uma data específica, acrescente `--name AAAA-MM-DD.tar.gz`. O fluxo grava somente conteúdo cifrado por AES-256-GCM no destino. Antes de publicar o arquivo final, valida a autenticação e compara o SHA-256 do conteúdo decifrado com o SHA-256 calculado na VPS. Uma nova execução verifica o arquivo existente. Um conflito ou falha interrompe a operação. A rotina não apaga cópias antigas.

Se a máquina estiver desligada, o coletor não executa. Uma cópia local em pasta sincronizada não prova a conclusão do envio à nuvem. Confira a sincronização e teste a recuperação periodicamente.

## Restaurar em ambiente isolado

```powershell
python -B ops/backup/backup.py restore DIRETORIO/AAAA-MM-DD.tar.gz.hvb AREA_PRIVADA/recuperado.tar.gz
```

Use uma área privada fora da sincronização. A saída restaurada contém dados em claro. Confira o SHA-256, extraia em diretório vazio e valide cada SQLite com `PRAGMA integrity_check` em leitura. Não substitua o volume em uso. A reversão do coletor consiste em desligar o agendamento, preservando os arquivos e a chave.
