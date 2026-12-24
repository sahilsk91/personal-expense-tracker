import { useTheme } from '../context/ThemeContext.jsx';

/** One-click light/dark switch used in the top bar. */
export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      className="btn-icon"
      onClick={toggleTheme}
      title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      style={{ fontSize: 18 }}
    >
      {theme === 'dark' ? '☀️' : '🌙'}
    </button>
  );
}
