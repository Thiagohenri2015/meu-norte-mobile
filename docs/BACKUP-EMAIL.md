# Backup por e-mail e restauração

## Como funciona

- **Enviar por e-mail agora** (Configurações > Backup e restauração): com o envio configurado, o backup vai direto para o seu e-mail. Sem configuração, o app de e-mail abre com o arquivo anexado e você só toca em enviar.
- **Envio automático**: desligado, todo dia, a cada 3 dias, toda semana, a cada 15 dias ou todo mês. Funciona com o app fechado; o Android escolhe o momento exato. Se atrasar, o envio acontece quando você abrir o app. Precisa de internet.
- **Salvar ou compartilhar arquivo**: gera o mesmo arquivo para guardar no Drive, no computador etc.
- **Importar backup**: escolha o `.txt` recebido por e-mail ou salvo antes.
  - **Substituir**: deixa o app igual ao backup. É o caso de quem reinstalou. Antes, uma cópia dos dados atuais fica guardada dentro do app.
  - **Mesclar**: junta o backup com o que já existe. Se o mesmo item estiver nos dois, vence o editado por último.

## O arquivo

Um `.txt` organizado por seções (tarefas e compromissos, anotações, pedidos de oração, leituras, objetivos, diário), que você pode abrir e ler em qualquer lugar. No final há o bloco **DADOS PARA RESTAURAÇÃO**, que é o que a importação usa. Se o bloco for editado, a importação é recusada, porque a verificação (SHA-256) deixa de conferir.

O arquivo **não é criptografado**: contém suas anotações e orações em texto. O e-mail passa pelo Google.

## Configurar o envio automático (uma vez, cerca de 5 minutos)

O app não consegue enviar e-mail sozinho sem um servidor. Por isso, um pequeno Google Apps Script, gratuito e na sua própria conta Google, recebe o backup e manda o e-mail **para essa mesma conta**. Nenhum outro serviço é usado.

1. No app, abra **Configurações > Backup e restauração > Configurar envio por e-mail** e toque em **Compartilhar código do script**. Envie o texto para você mesmo. O código já vem com a chave deste aparelho.
2. No computador, abra https://script.google.com com a conta que vai receber os backups e clique em **Novo projeto**.
3. Apague o conteúdo do editor, cole o código e salve.
4. No topo, escolha a função **testar** e clique em **Executar**. O Google pede autorização: escolha a conta, clique em **Avançado > Acessar (não seguro)** (o aviso aparece porque o script é seu e não foi revisado pelo Google) e permita. Você recebe um e-mail de teste.
5. Clique em **Implantar > Nova implantação**, depois na engrenagem > **App da Web**:
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
6. Clique em **Implantar** e copie o **URL do app da Web** (termina em `/exec`).
7. No app, cole o URL e toque em **Salvar e testar**. O backup chega no seu e-mail (confira também o spam).
8. Escolha o intervalo em **Envio automático por e-mail**.

**Segurança:** "Qualquer pessoa" só significa que o app consegue chamar o script sem login. O script só envia se receber a chave certa, e só envia para o seu e-mail. Para mandar a outro endereço, preencha `DESTINO` no código.

**Se reinstalar o app:** cole de novo o URL e a mesma chave (a linha `const CHAVE = '...'` do script) nos campos da configuração.

## Atualizar o app sem perder nada

Instalar um APK novo **por cima** do antigo mantém todos os dados, desde que ele seja gerado pelo mesmo `gerar-apk.bat` (mesma chave de assinatura). Não é preciso desinstalar. Mesmo assim, faça um backup antes.

## Limites

- O Android pode atrasar tarefas em segundo plano, principalmente com economia de bateria. Em alguns aparelhos (Xiaomi, Samsung, Motorola), libere o Meu Norte em **Bateria > Sem restrições** para o envio automático ser mais pontual.
- O Gmail tem limite diário de envios pelo Apps Script (100 por dia em contas gratuitas), muito acima do uso normal.
