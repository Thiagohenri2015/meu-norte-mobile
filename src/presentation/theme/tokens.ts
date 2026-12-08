import { TextStyle } from 'react-native';

/**
 * Sistema de design do Meu Norte.
 * Toda cor, tamanho, espaço e sombra usados nas telas sai daqui.
 */
export interface Palette {
  /** Fundo das telas. */
  background: string;
  /** Superfícies (listas, folhas, barras). */
  card: string;
  /** Preenchimento discreto: campos, segmentos, chips não selecionados. */
  fill: string;
  /** Preenchimento pressionado. */
  fillStrong: string;
  text: string;
  textMuted: string;
  /** Texto de apoio menos importante (ainda com contraste AA em tamanho grande). */
  textFaint: string;
  border: string;
  divider: string;
  primary: string;
  onPrimary: string;
  /** Fundo suave da cor principal (selecionado, destaque leve). */
  primarySoft: string;
  /** Texto e ícones na cor principal sobre superfícies. */
  primaryText: string;
  /** Ícones, selos e preenchimentos. */
  success: string;
  warning: string;
  /** Versões com contraste suficiente para texto. */
  successText: string;
  warningText: string;
  successSoft: string;
  warningSoft: string;
  /** Preenchimento de ações destrutivas (texto branco por cima). */
  danger: string;
  dangerText: string;
  dangerSoft: string;
  /** Véu atrás de folhas e diálogos. */
  overlay: string;
  /** Fundo do aviso flutuante (toast). */
  inverse: string;
  onInverse: string;
  inversePrimary: string;
  inverseSuccess: string;
  inverseDanger: string;
  /** Ícone sobre preenchimentos de cor (caixa de conclusão marcada). */
  onAccent: string;
}

export const light: Palette = {
  background: '#F5F6F8',
  card: '#FFFFFF',
  fill: '#EEF0F4',
  fillStrong: '#E2E5EB',
  text: '#202633',
  textMuted: '#5B6475',
  textFaint: '#8A93A5',
  border: '#E2E5EB',
  divider: '#ECEEF2',
  primary: '#4169E1',
  onPrimary: '#FFFFFF',
  primarySoft: '#EAEFFC',
  primaryText: '#3A5FD0',
  success: '#239B75',
  warning: '#E9A23B',
  successText: '#17704F',
  warningText: '#8A5A0F',
  successSoft: '#E6F4EF',
  warningSoft: '#FCF3E4',
  danger: '#C62828',
  dangerText: '#B3261E',
  dangerSoft: '#FBEAEA',
  overlay: 'rgba(16, 20, 28, 0.42)',
  inverse: '#202633',
  onInverse: '#F5F6F8',
  inversePrimary: '#A9BCF7',
  inverseSuccess: '#5BD0A9',
  inverseDanger: '#F28B82',
  onAccent: '#FFFFFF',
};

/** Tema escuro próprio: azul-ardósia profundo, superfícies em camadas e cores dessaturadas. */
export const dark: Palette = {
  background: '#0F1218',
  card: '#181C24',
  fill: '#222833',
  fillStrong: '#2C3340',
  text: '#E9ECF2',
  textMuted: '#A3ACBD',
  textFaint: '#7A8396',
  border: '#2A303C',
  divider: '#232934',
  primary: '#7F9CF5',
  onPrimary: '#0F1218',
  primarySoft: '#1E2843',
  primaryText: '#9DB3F7',
  success: '#45C095',
  warning: '#EDB25A',
  successText: '#63D1AA',
  warningText: '#F0BD6E',
  successSoft: '#15302A',
  warningSoft: '#33281A',
  danger: '#D9534F',
  dangerText: '#F2B8B5',
  dangerSoft: '#3A1E1F',
  overlay: 'rgba(0, 0, 0, 0.6)',
  inverse: '#E9ECF2',
  onInverse: '#181C24',
  inversePrimary: '#3A5FD0',
  inverseSuccess: '#17704F',
  inverseDanger: '#B3261E',
  onAccent: '#0F1218',
};

/** Escala de espaçamento (múltiplos de 4). */
export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { xs: 6, sm: 10, md: 14, lg: 20, full: 999 } as const;

/**
 * Escala tipográfica (fonte do sistema: Roboto no Android, que respeita o tamanho de fonte do aparelho).
 * display: data no topo do Início · title: título de tela · heading: título de seção
 * item: título de itens de lista · body: texto corrido · label: botões e rótulos
 * caption: informações auxiliares · overline: rótulos de grupo em caixa alta.
 */
export const type = {
  display: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.4 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '700', letterSpacing: -0.3 },
  heading: { fontSize: 18, lineHeight: 24, fontWeight: '600', letterSpacing: -0.1 },
  item: { fontSize: 16, lineHeight: 22, fontWeight: '500' },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  label: { fontSize: 15, lineHeight: 20, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  overline: { fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
} as const satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

/** Tamanhos fixos de componentes. */
export const size = {
  /** Alvo de toque mínimo. */
  touch: 48,
  button: 50,
  buttonSmall: 38,
  fab: 58,
  icon: 22,
  iconSmall: 16,
  checkbox: 24,
  tabBar: 62,
  /** Barra fixa de ação no rodapé dos formulários. */
  actionBar: 74,
} as const;

/** Sombras discretas (elevation no Android). */
export const shadow = {
  sm: { elevation: 1, shadowColor: '#0F1218', shadowOpacity: 0.05, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  md: { elevation: 4, shadowColor: '#0F1218', shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  lg: { elevation: 10, shadowColor: '#0F1218', shadowOpacity: 0.18, shadowRadius: 20, shadowOffset: { width: 0, height: 8 } },
} as const;

/** Durações de animação (curtas, para não atrasar o uso). */
export const motion = { fast: 140, normal: 220, slow: 320 } as const;
