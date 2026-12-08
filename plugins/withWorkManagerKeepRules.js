/**
 * Plugin de configuração do Expo (roda no Node durante o build, por isso é JavaScript).
 *
 * O build de release otimiza o código com R8. Ele removia o construtor de
 * androidx.work.impl.WorkDatabase_Impl (banco interno do WorkManager, usado pelo
 * expo-background-task), que o Room cria por reflexão. Resultado: o app fechava ao abrir com
 * "NoSuchMethodException: WorkDatabase_Impl.<init>". Estas regras mantêm essas classes.
 */
const fs = require('fs');
const path = require('path');
const { withDangerousMod } = require('expo/config-plugins');

const MARKER = '# meu-norte: WorkManager/Room';
const RULES = `
${MARKER}
-keep class * extends androidx.room.RoomDatabase { <init>(...); }
-keep class androidx.work.impl.WorkDatabase_Impl { *; }
-keep class androidx.work.** { *; }
-keep class androidx.room.** { *; }
`;

/** @param {import('expo/config').ExpoConfig} config */
module.exports = function withWorkManagerKeepRules(config) {
  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const file = path.join(cfg.modRequest.platformProjectRoot, 'app', 'proguard-rules.pro');
      const current = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      if (!current.includes(MARKER)) fs.writeFileSync(file, current + RULES);
      return cfg;
    },
  ]);
};
