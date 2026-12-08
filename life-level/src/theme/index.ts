export const C = {
  bg: '#07080C',
  surface: '#0F1117',
  card: '#141720',
  cardHi: '#1A1E2A',
  border: '#232838',
  text: '#F2F4F8',
  sub: '#9AA3B5',
  dim: '#5E6678',
  blue: '#3B82F6',
  violet: '#8B5CF6',
  cyan: '#22D3EE',
  green: '#4ADE80',
  amber: '#F59E0B',
  red: '#F43F5E',
  orange: '#F97316',
};
export const R = { sm: 10, md: 16, lg: 22, xl: 28 };
export const glow = (color: string, radius = 16) => ({
  shadowColor: color, shadowOpacity: 0.55, shadowRadius: radius, shadowOffset: { width: 0, height: 0 }, elevation: 8,
});
export const fmt = (n: number, d = 0) => n.toLocaleString('de-DE', { maximumFractionDigits: d, minimumFractionDigits: d });
