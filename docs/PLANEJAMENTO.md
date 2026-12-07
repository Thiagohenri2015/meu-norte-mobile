# Meu Norte (mobile local-first): análise e planejamento

Plano **aprovado** em 07/12/2026 (as seis decisões da seção 14), com o acréscimo do backup por e-mail (seção 9.1).

## 1. O que muda em relação ao projeto anterior

| Antes (web/PWA) | Agora (mobile) |
|---|---|
| React na web, backend próprio, PostgreSQL/Supabase | React Native + Expo, SQLite no aparelho |
| Login e sincronização entre dispositivos | Sem login e **sem sincronização**; backup manual em arquivo |
| IA externa (Gemini e outras) | Nenhuma API na v1; processamento local atrás de `IAssistantProvider` |
| Push pelo servidor | Notificações locais agendadas no aparelho |
| Publicação em Cloudflare/Supabase | APK Android; nada a hospedar |

O guia `PUBLICACAO.md` deixa de ser necessário, assim como Supabase e Cloudflare.

**Proposta:** criar um projeto novo (`meu-norte-mobile/`) e manter o anterior intacto.

**Reaproveitamento:** as regras de domínio já escritas em TypeScript podem ser portadas: interpretação de datas em português, classificação, recorrência, organização de tarefas, planejamento de lembretes e detecção de duplicados. Rodei os três exemplos do seu documento no interpretador atual:

| Entrada | Resultado hoje | Ajuste necessário |
|---|---|---|
| "Amanhã preciso pagar a internet e quero orar pela minha família." | Tarefa "Pagar a internet" (amanhã) + oração "Minha família" | título deve ser "Orar pela minha família" |
| "Amanhã preciso terminar o relatório do trabalho." | Tarefa para amanhã, categoria Trabalho | nenhum |
| "Quero orar pela minha família." | Oração "Minha família" | mesmo ajuste do título |

## 2. Análise dos requisitos: pontos a resolver

| # | Ponto encontrado | Proposta |
|---|---|---|
| 1 | Há objetivos espirituais, diário e histórico de orações, mas não há tabelas para eles na lista | Criar `spiritual_goals`, `journal_entries` e `prayer_events` |
| 2 | "Histórico de atividades" sem tabela | Criar `activity_log` |
| 3 | "Compromissos" sem entidade própria | `tasks.kind` = `task` ou `appointment` |
| 4 | "Caixa de entrada" sem definição | Anotação com `is_inbox = 1`, aguardando classificação |
| 5 | AsyncStorage e `app_settings` podem duplicar preferências | Preferências ficam no SQLite (entram no backup). AsyncStorage só para conveniências de tela: tema da abertura e último filtro |
| 6 | O backup automático do Android pode copiar o banco para a nuvem do Google, contrariando a regra 6 | Desligar (`android.allowBackup: false`). Consequência: desinstalar apaga tudo; o app lembrará de exportar |
| 7 | SQLite não é cifrado por padrão | v1 sem cifragem (o Android já isola os dados do app); avaliar SQLCipher depois |
| 8 | Android limita alarmes exatos | Ver seção 8 |
| 9 | Verde e âmbar têm pouco contraste como texto | Ver seção 10 |
| 10 | Atualizar o app preserva os dados só se a assinatura do APK for a mesma | Guardar a chave de assinatura desde o primeiro APK |

## 3. Arquitetura proposta

```mermaid
flowchart TD
  P["Presentation<br/>telas, componentes, hooks, tema"] --> A["Application<br/>casos de uso, DTOs"]
  A --> D["Domain<br/>entidades, regras, contratos"]
  I["Infrastructure<br/>SQLite, notificações, backup, assistente"] --> D
  C["Config<br/>composição das dependências"] -.monta.-> P
  C -.monta.-> I
```

| Decisão | Justificativa |
|---|---|
| Dependências apontam para o domínio | Regras testáveis sem aparelho e sem Expo |
| Telas só chamam casos de uso | Nenhum SQL na interface |
| `app/` contém apenas rotas que apontam para `presentation/screens` | Navegação separada da tela |
| Interface `SqlDatabase` entre repositórios e `expo-sqlite` | Testar os repositórios no computador |
| Sem biblioteca de estado global: contexto + hooks que recarregam após cada escrita | O SQLite é a única fonte da verdade |
| SQL escrito à mão, sem ORM | Poucas tabelas; você controla índices e migrações |
| Datas locais como texto (`AAAA-MM-DD`, `HH:MM`) e auditoria em ISO UTC | "Amanhã" não muda com o fuso |
| IDs UUID | Importar backup sem colisão |
| Classes em entidades e casos de uso; funções puras no restante | Evitar classes sem benefício |

## 4. Estrutura física

```
meu-norte-mobile/
├── app/                      # rotas (Expo Router)
│   ├── (tabs)/               # index, tarefas, captura, calendario, espiritual
│   ├── tarefa/               # novo, [id]
│   ├── anotacao/             # index, [id]
│   ├── espiritual/           # oracao, leitura, objetivo, diario
│   ├── historico.tsx
│   ├── configuracoes/
│   └── _layout.tsx
├── src/
│   ├── domain/               # entities, enums, interfaces, services, value-objects
│   ├── application/          # use-cases, services, dto
│   ├── infrastructure/
│   │   ├── database/         # database.ts, migrations, repositories
│   │   ├── notifications/
│   │   ├── storage/
│   │   ├── backup/
│   │   └── integrations/ai/  # LocalRulesProvider (futuros: Gemini, OpenAI, LocalAI)
│   ├── presentation/         # components, screens, hooks, theme, navigation
│   ├── shared/               # utils, constants, types
│   └── config/               # container.ts
├── assets/  docs/  tests/    # tests: unit, integration, ui
└── app.json  eas.json  package.json  tsconfig.json
```

## 5. Modelo do banco de dados

Configuração: `PRAGMA foreign_keys = ON`, modo WAL. Migrações numeradas, aplicadas em transação e controladas por `PRAGMA user_version`. Uma migração publicada nunca é editada.

| Tabela | Colunas principais | Regras |
|---|---|---|
| `categories` | id, name, color, icon, scope, is_default | nome único (sem diferenciar maiúsculas); scope `general` ou `spiritual` |
| `recurrence_rules` | id, frequency, interval, weekdays, day_of_month, ends_on | frequency `daily/weekly/monthly/yearly`; interval ≥ 1; dia 1–31 |
| `tasks` | id, kind, title, description, category_id, priority, status, due_date, due_time, recurrence_id, series_id, completed_at | prioridade `low/medium/high/urgent`; status `pending/in_progress/completed/cancelled`; horário exige data |
| `notes` | id, title, content, search_text, category_id, is_inbox | `search_text` sem acentos para a busca |
| `prayer_requests` | id, title, description, category_id, status, answered_at | status `active/answered/archived`; respondido exige data |
| `prayer_events` | id, prayer_id, kind, content | `prayed/note/status_change`; apagado junto com o pedido |
| `bible_readings` | id, book, chapter, verses, scheduled_date, read_at, reflection | capítulo ≥ 1 |
| `spiritual_goals` | id, title, description, status, target_date | `active/achieved/archived` |
| `journal_entries` | id, entry_date, title, content | |
| `reminders` | id, task_id, prayer_id, title, offset_minutes, remind_at, recurrence_id, active | no máximo um vínculo; avulso exige `remind_at` |
| `app_settings` | key, value (JSON) | chave primária `key` |
| `activity_log` | id, entity_type, entity_id, action, summary | base do histórico |

Todas as entidades editáveis têm `created_at` e `updated_at`. Excluir uma categoria deixa os registros sem categoria. Excluir tarefa ou pedido apaga seus lembretes.

**Índices:** tasks(status, due_date), tasks(due_date, due_time), tasks(category_id), notes(is_inbox, updated_at), prayer_requests(status), prayer_events(prayer_id, created_at), bible_readings(scheduled_date), reminders(task_id), reminders(prayer_id), activity_log(created_at).

```mermaid
erDiagram
  categories |o--o{ tasks : classifica
  categories |o--o{ notes : classifica
  categories |o--o{ prayer_requests : classifica
  recurrence_rules |o--o{ tasks : repete
  recurrence_rules |o--o{ reminders : repete
  tasks |o--o{ reminders : avisa
  prayer_requests |o--o{ reminders : avisa
  prayer_requests ||--o{ prayer_events : registra
  bible_readings
  spiritual_goals
  journal_entries
  app_settings
  activity_log
```

## 6. Entidades e relacionamentos

```mermaid
classDiagram
  class Task {
    +complete(now)
    +reschedule(date, time)
    +isOverdue(moment) boolean
    +nextOccurrence() Task
  }
  class Recurrence {
    +next(date) LocalDate
  }
  class Reminder {
    +occurrences(from, to) Date[]
  }
  class PrayerRequest {
    +markAnswered(date)
    +archive()
  }
  class Note {
    +classify()
  }
  class BibleReading {
    +markRead(date)
  }
  class Category
  class UserPreferences
  Task --> "0..1" Category
  Task --> "0..1" Recurrence
  Task "1" --> "*" Reminder
  PrayerRequest "1" --> "*" Reminder
  PrayerRequest --> "0..1" Category
  Note --> "0..1" Category
  Reminder --> "0..1" Recurrence
```

Também entram `SpiritualGoal` e `JournalEntry`.

**Contratos:** `ITaskRepository`, `INoteRepository`, `IPrayerRequestRepository`, `ICategoryRepository`, `IBibleReadingRepository`, `ISpiritualGoalRepository`, `IJournalRepository`, `IReminderRepository`, `ISettingsRepository`, `IActivityRepository`, `IBackupService`, `INotificationService`, `IAssistantProvider`, `IClock`.

**Regras de negócio centrais**

- Tarefa atrasada: não concluída nem cancelada e com data anterior a hoje, ou de hoje com horário já passado.
- Concluir tarefa recorrente cria a próxima ocorrência.
- "Dia 31" em mês menor cai no último dia.
- Ordem de prioridade no início: atrasadas, urgentes, com horário hoje, demais.
- Informação espiritual nunca vira tarefa comum nem entra nos indicadores de progresso.
- Nada vindo da captura rápida é salvo sem confirmação.

## 7. Principais casos de uso

| Área | Casos de uso |
|---|---|
| Tarefas | CreateTask, UpdateTask, DeleteTask, CompleteTask, ChangeTaskStatus, GetTasksByDate, ListTasks (filtros), GetDashboard |
| Anotações | CreateNote, UpdateNote, DeleteNote, SearchNotes, ClassifyInboxItem |
| Captura | ProcessQuickCapture (gera prévia), ConfirmCapture (salva o escolhido) |
| Espiritual | CreatePrayerRequest, AnswerPrayerRequest, RegisterPrayer, CreateBibleReading, CreateGoal, WriteJournalEntry |
| Aparelho | ScheduleReminder, SyncNotifications, ExportBackup, PreviewBackup, ImportBackup |
| Apoio | ManageCategories, UpdatePreferences, GetHistory, GetCalendar |

**Inteligência local**

`texto → separar intenções → datas e horários → prioridade → categoria → intenção + confiança → prévia → confirmação`

Confiança baixa vira anotação na caixa de entrada. `ProcessQuickCaptureUseCase` conhece apenas `IAssistantProvider`. Limite esperado: regras entendem frases comuns, não qualquer frase.

## 8. Notificações

- Permissão pedida somente quando você ativar um lembrete. No Android 13+, o canal é criado antes do pedido.
- A partir do Android 12, horário exato exige permissão específica, e no 14 ela vem negada. Sem ela o aviso pode atrasar. O app explicará e oferecerá o atalho para liberar.
- `SyncNotifications` compara o que deveria estar agendado com o que está, usando identificadores previsíveis (lembrete + data). Roda ao criar, editar, concluir, excluir, importar e abrir o app.
- Recorrências são agendadas em uma janela (proposta: 30 dias). **Limitação:** sem abrir o app por mais tempo que isso, recorrências complexas param até a próxima abertura.
- Economia de bateria de alguns fabricantes pode atrasar avisos.

## 9. Backup e segurança

Arquivo JSON: `app`, `formatVersion`, `schemaVersion`, `createdAt`, `counts`, `checksum` (SHA-256) e `data`.

Importação: validar estrutura → versão → checksum → referências → mostrar prévia → escolher **Mesclar** (vence o mais recente) ou **Substituir** (salva antes uma cópia automática) → aplicar em uma única transação → informar o resultado.

O arquivo exportado **não é cifrado**: contém anotações e orações em texto. O app avisará. Logs nunca registram conteúdo.

### 9.1 Backup por e-mail (acrescentado)

Em **Configurações > Backup por e-mail**, desligado por padrão:

- botão **Enviar agora**;
- chave **Enviar toda semana**, com a data e o resultado do último envio;
- anexo `.txt` legível com tudo o que foi escrito: tarefas, anotações, pedidos de oração e seu histórico, leituras, objetivos, diário e categorias;
- anexo `.json` opcional. **Só o JSON permite restaurar**; o TXT é para leitura.

**Como enviar sozinho sem servidor.** Um aplicativo não consegue disparar e-mail em silêncio pelo app de e-mail do celular. A solução proposta é um pequeno Google Apps Script na sua própria conta Google, gratuito:

- o app envia o conteúdo ao script, e o script manda o e-mail;
- o destinatário fica fixo dentro do script, então a chave não serve para enviar a terceiros;
- a chave fica no armazenamento seguro do aparelho e não entra no backup;
- sem o script configurado, **Enviar agora** abre o app de e-mail com o anexo para você tocar em enviar, e o semanal vira um lembrete.

**Limites**

- Precisa de internet. O restante do app continua offline.
- O horário semanal é aproximado: o Android decide quando rodar tarefas em segundo plano. Se passar de 7 dias, o envio é feito na próxima abertura do app.
- O e-mail não é cifrado e passa pelo Google, inclusive pedidos de oração. É a única exceção à regra de não enviar dados, e só vale se você ligar.
- Há relato de falha do `expo-background-task` em APK de produção no SDK 58. Conferir a correção na Fase 6, antes de depender dele.

**Peças novas:** contratos `IEmailSender` e `ITextExporter`; casos de uso `SendEmailBackup` e `RunWeeklyBackupIfDue`; bibliotecas `expo-background-task`, `expo-task-manager`, `expo-mail-composer` e `expo-secure-store`. Entra na **Fase 6**.

## 10. Design

Cinco abas: Início, Tarefas, **Capturar** (botão central em destaque), Calendário, Espiritual. Anotações, histórico e configurações ficam em atalhos no topo do Início.

Contraste calculado sobre fundo branco (texto normal pede 4,5:1):

| Cor | Contraste | Uso |
|---|---|---|
| Texto `#202633` | 15,2 | qualquer texto |
| Azul `#4169E1` | 4,9 | botões e links (sobre `#F5F6F8` fica em 4,48: usar em cards) |
| Verde `#239B75` | 3,5 | ícones, selos e texto grande |
| Âmbar `#E9A23B` | 2,2 | preenchimentos e detalhes, nunca texto |

Para texto verde ou âmbar haverá tons mais escuros no tema. Estados nunca dependem só de cor. Alvos de toque de 48 dp e rótulos para leitor de tela.

## 11. Testes

| Tipo | Como | Limite |
|---|---|---|
| Unitários (domínio, datas, intenção, atraso, recorrência, prioridade, casos de uso) | Jest | |
| Integração (repositórios, migrações, CRUD, backup) | Jest com SQLite do Node (`node:sqlite`) atrás de `SqlDatabase` | mesmo tipo de banco, mas não é o driver `expo-sqlite` |
| Interface (fluxos principais) | React Native Testing Library | não substitui o aparelho |
| Offline e notificações | roteiro manual no celular em modo avião | feito por você |

## 12. Stack e APK

- Versão estável atual: Expo SDK 58 (React Native 0.88). Dependências instaladas com `npx expo install`, que escolhe versões compatíveis.
- Bibliotecas além das pedidas: `zod` (validar backup), `expo-crypto`, `expo-file-system`, `expo-sharing`, `expo-document-picker`, `react-native-svg` (exigida pelo Lucide).
- **APK, opção A:** EAS Build gratuito (15 builds Android por mês, fila lenta; exige conta Expo e envia o código, não os seus dados).
- **APK, opção B:** no seu computador, com Android Studio: `npx expo prebuild` e `gradlew assembleRelease`. Sem conta e sem cota, com configuração mais trabalhosa.
- Nos dois casos: mesma chave de assinatura sempre e `versionCode` crescente.

## 13. Plano de desenvolvimento

| Fase | Entrega | Você valida |
|---|---|---|
| 1. Fundação | projeto Expo, TypeScript, abas, temas, SQLite, migrações, docs iniciais, **primeiro APK** | app instala, abre em modo avião e troca de tema |
| 2. Principais | Início, tarefas, categorias, anotações | criar, editar, concluir, excluir; dados sobrevivem a atualização |
| 3. Organização | calendário, filtros, histórico, captura rápida (como anotação) | navegar por datas e filtrar |
| 4. Espiritual | pedidos, leituras, objetivos, diário; resumo no Início | histórico de um pedido |
| 5. Inteligência local | datas, intenções, classificação, prévia | suas frases reais |
| 6. Aparelho | lembretes, notificações, backup e restauração, **backup por e-mail** | avisos com app fechado; restaurar em instalação limpa; receber o e-mail |
| 7. Finalização | testes, correções, desempenho, APK final, documentação | uso diário por alguns dias |

Cada fase só mostra o que funciona (sem botões vazios) e termina com o relatório: arquivos, funcionalidades, decisões, testes, problemas e próximos passos.

O APK já na Fase 1 antecipa problemas de ambiente. Evite colocar dados importantes antes da Fase 6, quando existirá backup.

## 14. Decisões aprovadas

1. Projeto novo em `meu-norte-mobile/`, mantendo o anterior.
2. v1 somente Android.
3. Sem cifragem do banco e backup automático do Android desligado.
4. Quatro tabelas extras (seção 2).
5. APK por EAS (A).
6. Janela de 30 dias para lembretes recorrentes.
