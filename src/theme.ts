export const colors = {
  background: '#EAF3F1',
  surface: '#FFFFFF',
  sheet: 'rgba(255, 255, 255, 0.94)', // Formularios y listas: importa más leer que ver el fondo.
  glassEdge: 'rgba(255, 255, 255, 0.9)',
  text: '#10231B',
  textMuted: '#45564D',
  border: '#74877D',
  primary: '#0B6E4F',
  primaryDark: '#06402E',
  primarySoft: '#DCEFE6',
  onPrimary: '#FFFFFF',
  onPrimaryMuted: '#D3EBE0',
  sky: '#3B8FC2',
  sun: '#F4B942',
  sunSoft: '#FFF4DA',
  warning: '#7A4F00',
  danger: '#A8221B',
};

export const spacing = { xs: 4, s: 8, m: 16, l: 24, xl: 40 };

/** Medidas de los mosaicos. Las reglas están en DISENO.md. */
export const bento = { row: 104, gap: 12, radius: 24, padding: 16, innerRadius: 8 };

export const text = {
  display: { color: colors.text, fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -0.5 },
  title: { color: colors.text, fontSize: 26, lineHeight: 32, fontWeight: '700', letterSpacing: -0.3 },
  heading: { color: colors.text, fontSize: 16, lineHeight: 21, fontWeight: '700' },
  body: { color: colors.text, fontSize: 16, lineHeight: 24 },
  small: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
} as const;
