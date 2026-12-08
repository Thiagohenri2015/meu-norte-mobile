import { getDocumentAsync } from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { composeAsync, isAvailableAsync as mailAvailable } from 'expo-mail-composer';
import { isAvailableAsync as shareAvailable, shareAsync } from 'expo-sharing';

async function writeTo(directory: Directory, fileName: string, text: string): Promise<File> {
  if (!directory.exists) directory.create({ intermediates: true });
  const file = new File(directory, fileName);
  file.create({ overwrite: true });
  await file.write(text);
  return file;
}

/** Cópia que fica dentro do app (some se o app for desinstalado). */
export async function saveLocalCopy(fileName: string, text: string): Promise<void> {
  await writeTo(new Directory(Paths.document, 'backups'), fileName, text);
}

/** Abre o menu do Android para salvar ou enviar o arquivo (Drive, Arquivos, WhatsApp, e-mail...). */
export async function shareBackupFile(fileName: string, text: string): Promise<void> {
  if (!(await shareAvailable())) throw new Error('Este aparelho não permite compartilhar arquivos.');
  const file = await writeTo(new Directory(Paths.cache, 'export'), fileName, text);
  await shareAsync(file.uri, { mimeType: 'text/plain', dialogTitle: 'Salvar ou enviar o backup' });
}

/** Abre o app de e-mail com o backup anexado; o usuário só toca em enviar. */
export async function composeBackupEmail(fileName: string, text: string, subject: string, body: string): Promise<boolean> {
  if (!(await mailAvailable())) return false;
  const file = await writeTo(new Directory(Paths.cache, 'export'), fileName, text);
  await composeAsync({ subject, body, attachments: [file.uri] });
  return true;
}

/** Escolhe um arquivo e devolve o texto, ou `null` se o usuário cancelou. */
export async function pickBackupFile(): Promise<string | null> {
  const result = await getDocumentAsync({ type: ['text/plain', 'application/json', 'application/octet-stream', '*/*'], copyToCacheDirectory: true });
  if (result.canceled || !result.assets?.[0]) return null;
  const asset = result.assets[0];
  if (asset.size && asset.size > 50 * 1024 * 1024) throw new Error('Arquivo grande demais para ser um backup.');
  return new File(asset.uri).text();
}
