import { registerSW } from 'virtual:pwa-register';

/**
 * Registers the service worker. When a new version is deployed, installed
 * apps show a banner instead of silently running stale code.
 */
export function registerPwa(): void {
  if (import.meta.env.DEV) return;

  const updateSW = registerSW({
    onNeedRefresh() {
      showBanner('Neue Version verfügbar', 'Neu laden', () => void updateSW(true));
    },
    onOfflineReady() {
      showBanner('Last Bastion ist jetzt offline spielbar', 'OK');
    },
  });
}

function showBanner(message: string, action: string, onAction?: () => void): void {
  document.querySelector('.lb-banner')?.remove();
  const banner = document.createElement('div');
  banner.className = 'lb-banner';
  banner.setAttribute('role', 'status');
  const text = document.createElement('span');
  text.textContent = message;
  const button = document.createElement('button');
  button.textContent = action;
  button.addEventListener('click', () => {
    banner.remove();
    onAction?.();
  });
  banner.append(text, button);
  document.body.append(banner);
}
