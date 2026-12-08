# Meu Norte (mobile)

Organização pessoal e espiritual para Android. Os dados ficam em SQLite no aparelho, sem login e sem servidor.

**Estado:** versão 1.1.0. Tarefas e compromissos (com repetição), agenda, anotações, captura rápida, área espiritual (orações, leituras, objetivos, diário), backup por e-mail (na hora ou automático) e restauração. Plano em [docs/PLANEJAMENTO.md](docs/PLANEJAMENTO.md); backup em [docs/BACKUP-EMAIL.md](docs/BACKUP-EMAIL.md).

## O que o app faz

| Área | Funções |
|---|---|
| Início | resumo do dia com progresso, atrasadas, hoje, próximos compromissos, resumo espiritual, atalho para a captura e aviso de backup antigo |
| Tarefas | criar, editar, concluir, excluir; filtros Hoje, Atrasadas, Próximas, Sem data, Concluídas; prioridade; repetição diária, semanal, mensal ou anual |
| Capturar (+) | escreva e salve: o app sugere o tipo e reconhece datas e horários escritos naturalmente ("dentista sexta às 14h"), com prévia antes de salvar |
| Agenda | mês e semana com marcações por dia (deslize para os lados para trocar); lista do dia com itens sem horário e linha do tempo por horário; repetições futuras já aparecem |
| Espiritual | pedidos de oração (botão "Orei", histórico, respondida), leituras bíblicas, objetivos e diário |
| Anotações | escrever, buscar (sem acentos), transformar em tarefa |
| Backup | enviar por e-mail agora ou automático (intervalo configurável), salvar arquivo, importar (substituir ou mesclar) |

## Instalação

Precisa de Node.js 22 ou superior. Na pasta do projeto:

```bash
npm install           # instala as bibliotecas
npx expo-doctor       # confere a compatibilidade
npm run typecheck
npm test
```

Os testes de banco usam o SQLite embutido do Node, liberado a partir do Node 22.13. Em versões anteriores, rode `NODE_OPTIONS=--experimental-sqlite npm test`.

## Execução

```bash
npm start
```

Leia o QR code com o aplicativo Expo Go (versão compatível com o SDK 58). O celular e o computador precisam estar na mesma rede. A internet serve só para o desenvolvimento.

## Gerar o APK (EAS, gratuito)

Dê dois cliques em **`gerar-apk.bat`** (ou rode `npm run apk`). O script instala as dependências se faltarem, pede o login do expo.dev só na primeira vez e envia o projeto para compilar. No fim aparece um link e um QR code: abra no celular, baixe e instale (permita "instalar apps desconhecidos").

Na **primeira vez** o EAS faz duas perguntas; responda **Y** nas duas:
- criar o projeto EAS (grava um `projectId` no `app.json`);
- gerar a chave de assinatura (*Generate a new Android Keystore*).

**Chave de assinatura:** o Expo a guarda na sua conta. Baixe uma cópia com `npx eas-cli@latest credentials` e guarde em local seguro. Sem a mesma chave, uma atualização não instala por cima, e desinstalar apaga os dados.

O `versionCode` aumenta sozinho a cada build (`autoIncrement` no `eas.json`). Para mudar a versão exibida ao usuário, altere `version` no `app.json`.

## Estrutura

```
app/        rotas (Expo Router); apenas apontam para as telas
src/domain, application, infrastructure, presentation, shared, config
tests/      unit e integration
docs/       planejamento e relatórios por fase
```

Interface: o sistema de design (cores dos temas claro e escuro, tipografia, espaçamentos, raios, sombras, tamanhos) fica em `src/presentation/theme/tokens.ts`; os componentes reutilizáveis ficam em `src/presentation/components/` e são importados por `components/ui.tsx`. Avisos (toast com "Desfazer") e confirmações ficam em `src/presentation/hooks/Feedback.tsx`.

## Banco de dados

Migrações em `src/infrastructure/database/migrations`. Nunca edite uma já publicada: crie `002_nome.ts` e acrescente em `index.ts`.
