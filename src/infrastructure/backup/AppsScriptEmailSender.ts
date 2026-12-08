import { BackupSettings } from '../../domain/entities/Backup';
import { EmailMessage, IEmailSender } from '../../domain/interfaces/repositories';

/**
 * Envia o backup a um Google Apps Script publicado na conta do próprio usuário; o script manda o
 * e-mail para essa conta. Código do script em docs/BACKUP-EMAIL.md.
 */
export class AppsScriptEmailSender implements IEmailSender {
  constructor(private readonly fetchFn: typeof fetch = fetch, private readonly timeoutMs = 60_000) {}

  async send(settings: BackupSettings, message: EmailMessage): Promise<void> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    let response: Response;
    try {
      response = await this.fetchFn(settings.scriptUrl, {
        method: 'POST',
        // text/plain evita a pré-checagem de CORS; o script lê o corpo como JSON.
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ token: settings.token, ...message }),
        signal: controller.signal,
      });
    } catch (error) {
      throw new Error(controller.signal.aborted
        ? 'O envio demorou demais. Verifique a internet e tente de novo.'
        : 'Sem conexão com a internet ou o endereço do script está errado.');
    } finally {
      clearTimeout(timer);
    }
    const body = await response.text();
    let result: { ok?: boolean; error?: string } | null = null;
    try {
      result = JSON.parse(body);
    } catch {
      result = null;
    }
    if (result?.ok) return;
    if (result?.error) throw new Error(`O script recusou: ${result.error}`);
    if (/accounts\.google\.com|ServiceLogin/i.test(body)) {
      throw new Error('O script pede login. Na implantação, escolha "Quem pode acessar: Qualquer pessoa".');
    }
    throw new Error(`Resposta inesperada do script (código ${response.status}). Confira o endereço.`);
  }
}
