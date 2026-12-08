/** Monta o contêiner com as implementações do aparelho (Expo). */
import Constants from 'expo-constants';
import { CryptoDigestAlgorithm, digestStringAsync, randomUUID } from 'expo-crypto';
import { AppsScriptEmailSender } from '../infrastructure/backup/AppsScriptEmailSender';
import { saveLocalCopy } from '../infrastructure/backup/backupFiles';
import { openAppDatabase } from '../infrastructure/database/database';
import { buildContainer, Container } from './container';

let shared: Promise<Container> | null = null;

/** Uma única conexão por processo: a tela e o envio em segundo plano usam a mesma. */
export function getAppContainer(): Promise<Container> {
  shared ??= (async () => {
    const { db, schemaVersion } = await openAppDatabase();
    return buildContainer(db, schemaVersion, {
      newId: randomUUID,
      sha256: (text) => digestStringAsync(CryptoDigestAlgorithm.SHA256, text),
      email: new AppsScriptEmailSender(),
      saveLocalCopy,
      appVersion: Constants.expoConfig?.version ?? '?',
    });
  })();
  // Se falhar, a próxima chamada tenta de novo.
  shared.catch(() => { shared = null; });
  return shared;
}
