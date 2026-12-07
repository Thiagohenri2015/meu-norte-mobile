import { dark, light, Palette } from '../../src/presentation/theme/tokens';
import { greeting, longDate } from '../../src/shared/utils/greeting';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high! + 0.05) / (low! + 0.05);
}

describe('saudação e data', () => {
  it('acompanham o horário', () => {
    expect(greeting(new Date(2026, 11, 7, 8))).toBe('Bom dia');
    expect(greeting(new Date(2026, 11, 7, 15), 'Ana')).toBe('Boa tarde, Ana');
    expect(greeting(new Date(2026, 11, 7, 2))).toBe('Boa noite');
  });
  it('mostram a data por extenso', () => {
    expect(longDate(new Date(2026, 11, 7))).toBe('Segunda-feira, 7 de dezembro');
  });
});

describe('contraste dos temas', () => {
  const check = (palette: Palette) => {
    for (const text of [palette.text, palette.textMuted, palette.successText, palette.warningText]) {
      expect(contrast(text, palette.card)).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(palette.onPrimary, palette.primary)).toBeGreaterThanOrEqual(4.5);
  };
  it('tema claro é legível', () => check(light));
  it('tema escuro é legível', () => check(dark));
});
