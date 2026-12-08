/**
 * Código do Google Apps Script que recebe o backup e envia o e-mail para a conta Google de quem
 * publicou o script. O app compartilha este texto já com a chave preenchida.
 */
export function appsScriptCode(token: string): string {
  return `// Meu Norte: envio do backup por e-mail.
// Cole em script.google.com (Novo projeto), salve e implante como "App da Web".

const CHAVE = '${token.replace(/[^\w-]/g, '')}';
// Deixe vazio para enviar ao e-mail da conta Google que publicou o script.
const DESTINO = '';

function doPost(e) {
  try {
    const pedido = JSON.parse(e.postData.contents);
    if (pedido.token !== CHAVE) return responder({ ok: false, error: 'Chave inválida.' });
    const para = DESTINO || Session.getEffectiveUser().getEmail();
    const anexo = Utilities.newBlob(pedido.content, 'text/plain', pedido.fileName);
    MailApp.sendEmail({ to: para, subject: pedido.subject, body: pedido.body, attachments: [anexo] });
    return responder({ ok: true });
  } catch (erro) {
    return responder({ ok: false, error: String(erro) });
  }
}

function responder(dados) {
  return ContentService.createTextOutput(JSON.stringify(dados)).setMimeType(ContentService.MimeType.JSON);
}

// Rode esta função uma vez pelo editor para autorizar o envio de e-mails.
function testar() {
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'Meu Norte: teste', 'O script está autorizado.');
}
`;
}
