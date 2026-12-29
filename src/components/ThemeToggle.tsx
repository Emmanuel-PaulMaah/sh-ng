import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../lib/theme';

interface ThemeToggleProps {
  className?: string;
  withLabel?: boolean;
}

export function ThemeToggle({ className = '', withLabel = false }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const nextLabel = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
  return (
    <button
      type="button"
      className={`theme-toggle ${withLabel ? 'theme-toggle--labeled' : ''} ${className}`.trim()}
      onClick={toggleTheme}
      aria-label={nextLabel}
      title={nextLabel}
      data-theme-state={theme}
    >
      {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
      {withLabel ? <span>{theme === 'dark' ? 'Light' : 'Dark'}</span> : null}
    </button>
  );
}
