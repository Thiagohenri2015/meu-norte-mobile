export interface Palette {
  background: string;
  card: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  onPrimary: string;
  /** Ícones, selos e preenchimentos. */
  success: string;
  warning: string;
  /** Versões com contraste suficiente para texto. */
  successText: string;
  warningText: string;
}

export const light: Palette = {
  background: '#F5F6F8', card: '#FFFFFF', text: '#202633', textMuted: '#5B6475', border: '#E2E5EB',
  primary: '#4169E1', onPrimary: '#FFFFFF', success: '#239B75', warning: '#E9A23B',
  successText: '#17704F', warningText: '#8A5A0F',
};

export const dark: Palette = {
  background: '#12151C', card: '#1C212B', text: '#EDEFF4', textMuted: '#A7AFC0', border: '#2C3340',
  primary: '#8EA6F2', onPrimary: '#12151C', success: '#3FBF95', warning: '#F0B457',
  successText: '#5BD0A9', warningText: '#F0B457',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;
export const radius = { sm: 8, md: 14, full: 999 } as const;
export const font = { small: 13, body: 16, title: 20, large: 26 } as const;
/** Tamanho mínimo de alvo de toque. */
export const TOUCH = 48;
