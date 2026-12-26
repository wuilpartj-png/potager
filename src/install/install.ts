/**
 * Install page (installer/index.html). Chrome and Edge offer the installation through
 * "beforeinstallprompt"; without it (other browser, app already installed), the button explains
 * what to do instead of staying silent.
 */

/** Chromium only: missing from the TypeScript DOM types. */
interface InstallPromptEvent extends Event {
  prompt(): Promise<unknown>;
}

const button = document.querySelector<HTMLButtonElement>('#install');
const statusLine = document.querySelector<HTMLElement>('#status');
let offer: InstallPromptEvent | null = null;

function say(message: string): void {
  if (statusLine) statusLine.textContent = message;
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  offer = event as InstallPromptEvent;
});

window.addEventListener('appinstalled', () => {
  offer = null;
  say("L'appli est installée. Tu la trouveras dans le menu Démarrer, sous le nom « Mon potager ».");
});

button?.addEventListener('click', () => {
  if (offer) {
    // An offer can be used only once; the browser sends a new one after a refusal.
    void offer.prompt();
    offer = null;
  } else if ('onbeforeinstallprompt' in window) {
    say(
      "Cherche l'icône « Installer » à droite de la barre d'adresse, un écran avec une flèche. " +
        "Si l'appli est déjà installée, ouvre-la depuis le menu Démarrer.",
    );
  } else {
    say("Ce navigateur ne peut pas installer l'appli. Ouvre cette page dans Chrome ou Edge, sur ton PC.");
  }
});
