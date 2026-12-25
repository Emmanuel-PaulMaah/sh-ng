import { Download } from 'lucide-react';
import { useInstallAvailable } from '../lib/pwa';
import { useToast } from './Toast';

export function InstallButton() {
  const [available, install] = useInstallAvailable();
  const toast = useToast();
  if (!available) return null;

  return (
    <button
      type="button"
      className="text-btn"
      onClick={() => {
        void install().then((accepted) => {
          if (accepted) toast('shēng is installed. Open it from your home screen or app list.');
        });
      }}
    >
      <Download size={14} aria-hidden="true" />
      Install app
    </button>
  );
}
