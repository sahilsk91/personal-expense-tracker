import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip
} from 'chart.js';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler);

/** Chart.js defaults that follow the app theme. */
export const chartDefaults = (theme) => {
  const muted = theme === 'dark' ? '#93A3C4' : '#64748B';
  const grid = theme === 'dark' ? 'rgba(148, 163, 184, 0.12)' : 'rgba(100, 116, 139, 0.14)';
  ChartJS.defaults.color = muted;
  ChartJS.defaults.font.family = "'Inter', system-ui, -apple-system, sans-serif";
  ChartJS.defaults.font.size = 12;
  ChartJS.defaults.plugins.tooltip.backgroundColor = theme === 'dark' ? '#1B2748' : '#0F172A';
  ChartJS.defaults.plugins.tooltip.padding = 10;
  ChartJS.defaults.plugins.tooltip.cornerRadius = 8;
  ChartJS.defaults.plugins.tooltip.titleFont = { weight: '600' };
  return { muted, grid };
};
