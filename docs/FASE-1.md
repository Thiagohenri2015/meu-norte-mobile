# Relatório da Fase 1: fundação

**Situação: código escrito, aguardando validação no seu computador e celular.** O Expo e o React Native não estavam disponíveis onde o código foi criado, então o aplicativo nunca foi executado.

## Arquivos criados

| Local | Conteúdo |
|---|---|
| `package.json`, `app.json`, `eas.json`, `tsconfig.json`, `.gitignore` | configuração |
| `app/` | layout raiz, cinco abas e configurações |
| `src/domain`, `src/application` | preferências: entidade, contrato e casos de uso |
| `src/infrastructure/database/` | adaptador `expo-sqlite`, fila de operações, migrações, repositório de preferências |
| `src/infrastructure/storage/` | cache do tema em AsyncStorage |
| `src/presentation/` | temas, componentes, telas e provedor do app |
| `src/config/container.ts` | composição das dependências |
| `tests/` | testes de banco, regras e contraste |
| `assets/` | ícones reaproveitados do projeto anterior |

## Funcionalidades

- Navegação inferior com as cinco áreas e captura em destaque.
- Início com saudação e data.
- Configurações: nome, tema (aparelho, claro, escuro) e informações do app.
- Banco SQLite com as 12 tabelas, restrições, índices e migração versionada.
- As áreas ainda não feitas informam a fase em que chegam; não há botões vazios.

## Decisões técnicas

| Decisão | Motivo |
|---|---|
| Transações próprias sobre uma única conexão, com fila | A transação exclusiva do `expo-sqlite` abre outra conexão, sem `foreign_keys` |
| Versões das bibliotecas definidas por `npx expo install` | Evitar números de versão não conferidos |
| `allowBackup: false` | Decisão aprovada: nada vai sozinho para a nuvem |
| Data por extenso sem `Intl` | Mesmo resultado em qualquer aparelho |
| Pacote Android `br.com.meunorte.app` | **Mude agora se quiser outro:** depois do primeiro uso, trocar cria um app diferente, sem os dados |

## Testes realizados

13 testes passaram, com SQLite real do Node: criação das tabelas, atualização sem perda de dados, migração com erro desfeita, recusa de banco mais novo, restrições, exclusões em cascata, parâmetros, concorrência, preferências, saudação e contraste.

Como o Jest não estava disponível, foram rodados com o executor do Node e uma imitação das funções do Jest. Também foi conferida a sintaxe de todos os arquivos e os tipos das partes sem React Native.

## Não verificado

- Execução do app, navegação, temas e ícones na tela.
- Instalação das dependências e compatibilidade entre versões.
- Checagem de tipos das telas.
- Execução dos testes dentro do Jest (o acesso ao `node:sqlite` pelo Jest é o ponto mais provável de ajuste).
- Driver `expo-sqlite` no aparelho e geração do APK.
- Testes de interface: entram quando o ambiente permitir rodá-los.

## Problemas encontrados

- Há relato de falha do `expo-background-task` em APK de produção no SDK 58. Afeta o backup semanal (Fase 6).

## Para validar

1. `npm run deps`, `npx expo-doctor`, `npm run typecheck`, `npm test`.
2. `npm run apk` e instale no celular.
3. Em modo avião: abrir o app, trocar o tema, digitar seu nome, fechar e abrir de novo. As escolhas devem permanecer.

Envie as mensagens de erro, se houver.

## Próxima etapa

Fase 2: Início completo, tarefas, categorias e anotações.
