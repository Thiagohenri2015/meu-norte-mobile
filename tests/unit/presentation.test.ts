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
    for (const text of [palette.text, palette.textMuted, palette.successText, palette.warningText, palette.primaryText, palette.dangerText]) {
      expect(contrast(text, palette.card)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(text, palette.background)).toBeGreaterThanOrEqual(4.5);
    }
    // Texto sobre os fundos suaves (selos, faixas, chips selecionados).
    expect(contrast(palette.primaryText, palette.primarySoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.successText, palette.successSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.warningText, palette.warningSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.dangerText, palette.dangerSoft)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.text, palette.fill)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.textMuted, palette.fill)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.onPrimary, palette.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.onInverse, palette.inverse)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.inversePrimary, palette.inverse)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(palette.inverseSuccess, palette.inverse)).toBeGreaterThanOrEqual(3);
    expect(contrast(palette.inverseDanger, palette.inverse)).toBeGreaterThanOrEqual(3);
    expect(contrast(palette.onAccent, palette.success)).toBeGreaterThanOrEqual(3);
    expect(contrast(palette.onAccent, palette.primary)).toBeGreaterThanOrEqual(3);
    // Texto de apoio menos importante: pelo menos 3:1 (nível AA para texto grande e elementos gráficos).
    expect(contrast(palette.textFaint, palette.card)).toBeGreaterThanOrEqual(3);
  };
  it('tema claro é legível', () => check(light));
  it('tema escuro é legível', () => check(dark));
});
