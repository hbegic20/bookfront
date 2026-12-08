import { describe, expect, it } from 'vitest';
import { barber, carUpholstery } from '../tenant/presets';
import { checkThemeContrast, contrastRatio, googleFontsHref, themeToCssVars } from './theme';

describe('contrastRatio', () => {
  it('is 21 for black on white and 1 for equal colours', () => {
    expect(Math.round(contrastRatio('#000000', '#FFFFFF'))).toBe(21);
    expect(contrastRatio('#C9955F', '#C9955F')).toBe(1);
  });
});

describe('preset themes', () => {
  it('both presets pass WCAG AA for every text pair', () => {
    expect(checkThemeContrast(carUpholstery.config.theme)).toEqual([]);
    expect(checkThemeContrast(barber.config.theme)).toEqual([]);
  });

  it('flags a theme that is hard to read', () => {
    const bad = { ...barber.config.theme, colors: { ...barber.config.theme.colors, muted: '#C8C8C8' } };
    const issues = checkThemeContrast(bad);
    expect(issues.map((i) => i.pair)).toContain('muted text on background');
  });
});

describe('themeToCssVars', () => {
  it('maps colours, radius and fonts to --brand-* variables', () => {
    const vars = themeToCssVars(carUpholstery.config.theme);
    expect(vars['--brand-primary']).toBe('#C9955F');
    expect(vars['--brand-radius']).toBe('12px');
    expect(vars['--brand-font-heading']).toBe("'Space Grotesk', system-ui, sans-serif");
    expect(vars['color-scheme']).toBe('dark');
  });

  it('builds one Google Fonts URL with both families', () => {
    const href = googleFontsHref(carUpholstery.config.theme);
    expect(href).toContain('family=Space+Grotesk');
    expect(href).toContain('family=Inter');
  });
});
