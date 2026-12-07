# Meu Norte (mobile)

Organização pessoal e espiritual para Android. Os dados ficam em SQLite no aparelho, sem login e sem servidor.

**Estado:** Fase 1 (fundação). Plano completo em [docs/PLANEJAMENTO.md](docs/PLANEJAMENTO.md); relatório em [docs/FASE-1.md](docs/FASE-1.md).

## Telas

<img src="docs/telas/inicio.jpg" alt="Tela inicial do Meu Norte no tema escuro" width="300">

## Instalação

Precisa de Node.js 22 ou superior. Na pasta do projeto:

```bash
npm run deps          # instala as bibliotecas nas versões compatíveis com o Expo SDK 58
npx expo-doctor       # confere a compatibilidade
npm run typecheck
npm test
```

Depois do primeiro `npm run deps`, guarde `package.json` e `package-lock.json` no Git.

## Execução

```bash
npm start
```

Leia o QR code com o aplicativo Expo Go (versão compatível com o SDK 58). O celular e o computador precisam estar na mesma rede. A internet serve só para o desenvolvimento.

## Gerar o APK (EAS, gratuito)

1. Crie uma conta em expo.dev.
2. `npx eas-cli@latest login`
3. `npm run apk` e aceite gerar a chave de assinatura.
4. Baixe o APK pelo link e instale no celular.

**Chave de assinatura:** o Expo a guarda na sua conta. Baixe uma cópia com `npx eas-cli@latest credentials` e guarde em local seguro. Sem a mesma chave, uma atualização não instala por cima, e desinstalar apaga os dados.

A cada novo APK, aumente `android.versionCode` no `app.json`.

## Estrutura

```
app/        rotas (Expo Router); apenas apontam para as telas
src/domain, application, infrastructure, presentation, shared, config
tests/      unit e integration
docs/       planejamento e relatórios por fase
```

## Banco de dados

Migrações em `src/infrastructure/database/migrations`. Nunca edite uma já publicada: crie `002_nome.ts` e acrescente em `index.ts`.
