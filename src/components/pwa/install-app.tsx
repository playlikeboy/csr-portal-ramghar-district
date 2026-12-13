'use client';

import {useSyncExternalStore} from 'react';
import {RiDownload2Line, RiSmartphoneLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Announcement} from '@/components/base/announcement/announcement';
import {Popover, PopoverHeader, PopoverTrigger} from '@/components/base/popover/popover';
import {useT} from '@/lib/i18n/client';

/** Chrome/Edge/Android event (not in the DOM typings). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'}>;
}

type InstallState = {mode: 'none' | 'prompt' | 'ios'};

const DISMISS_KEY = 'pwa-install-dismissed-at';
const DISMISS_DAYS = 30;

let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
let state: InstallState = {mode: 'none'};
const listeners = new Set<() => void>();
const SERVER_STATE: InstallState = {mode: 'none'};

function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & {standalone?: boolean}).standalone === true;
}

function isIosSafari(): boolean {
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && navigator.maxTouchPoints > 1);
  const otherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua);
  return ios && !otherBrowser;
}

function compute(): InstallState {
  if (installed || isStandalone()) return {mode: 'none'};
  if (deferred) return {mode: 'prompt'};
  if (isIosSafari()) return {mode: 'ios'};
  return {mode: 'none'};
}

function update() {
  const next = compute();
  if (next.mode !== state.mode) {
    state = next;
    listeners.forEach((l) => l());
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    update();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    deferred = null;
    update();
  });
  state = compute();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

function useInstallState(): InstallState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => SERVER_STATE,
  );
}

async function promptInstall() {
  const e = deferred;
  if (!e) return;
  deferred = null;
  await e.prompt();
  await e.userChoice.catch(() => undefined);
  update();
}

export function InstallAppButton({size = 'small', variant = 'secondary'}: {size?: 'small' | 'medium'; variant?: 'secondary' | 'ghost' | 'primary'}) {
  const {mode} = useInstallState();
  const p = useT().pwa;
  if (mode === 'none') return null;

  if (mode === 'prompt') {
    return (
      <Button size={size} variant={variant} leadingIcon={RiDownload2Line} onClick={() => void promptInstall()}>
        {p.install}
      </Button>
    );
  }

  return (
    <PopoverTrigger>
      <Button size={size} variant={variant} leadingIcon={RiDownload2Line}>
        {p.install}
      </Button>
      <Popover showArrow placement="top">
        <PopoverHeader title={p.iosTitle} description={p.iosSteps} />
      </Popover>
    </PopoverTrigger>
  );
}

function wasDismissed(): boolean {
  if (navigator.webdriver) return true;
  try {
    const at = Number(window.localStorage.getItem(DISMISS_KEY));
    return Number.isFinite(at) && at > 0 && Date.now() - at < DISMISS_DAYS * 864e5;
  } catch {
    return false;
  }
}

const dismissListeners = new Set<() => void>();
function useDismissed(): boolean {
  return useSyncExternalStore(
    (cb) => {
      dismissListeners.add(cb);
      return () => dismissListeners.delete(cb);
    },
    wasDismissed,
    () => true,
  );
}

export function InstallBanner() {
  const {mode} = useInstallState();
  const dismissed = useDismissed();
  const p = useT().pwa;
  if (mode === 'none' || dismissed) return null;

  const dismiss = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // ignore storage failure
    }
    dismissListeners.forEach((l) => l());
  };

  return (
    <aside className="fixed end-4 bottom-4 z-90 w-80 max-w-[calc(100vw-2rem)] shadow-dropdown" aria-label={p.install}>
      <Announcement
        icon={RiSmartphoneLine}
        title={p.install}
        description={mode === 'ios' ? p.iosSteps : p.installHint}
        actionLabel={mode === 'prompt' ? p.install : undefined}
        onAction={mode === 'prompt' ? () => void promptInstall() : undefined}
        dismissible
        closeLabel={p.dismiss}
        onClose={dismiss}
      />
    </aside>
  );
}
