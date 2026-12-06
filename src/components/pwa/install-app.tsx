'use client';

import {useSyncExternalStore} from 'react';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {Popover} from '@astryxdesign/core/Popover';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/Stack';
import {Icon} from '@astryxdesign/core/Icon';
import {ArrowDownTrayIcon} from '@heroicons/react/24/outline';
import {useT} from '@/lib/i18n/client';

/** Chrome/Edge/Android event (not in the DOM typings). */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'}>;
}

type InstallState = {mode: 'none' | 'prompt' | 'ios'};

const DISMISS_KEY = 'pwa-install-dismissed-at';
const DISMISS_DAYS = 30;

/*
 * One shared store for every install button: `beforeinstallprompt` fires once per page load, so it is captured at
 * module load (as early as possible) and kept here.
 */
let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
let state: InstallState = {mode: 'none'};
const listeners = new Set<() => void>();
const SERVER_STATE: InstallState = {mode: 'none'};

function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & {standalone?: boolean}).standalone === true;
}

/** iPhone/iPad Safari has no install prompt; people add the site from the Share menu. */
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
    e.preventDefault(); // show our own button instead of the browser's mini bar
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

/**
 * "Install app" button for the footer and the phone menu. Hidden when the browser cannot install the site
 * or it already runs as an installed app. On iPhone/iPad it opens short "Add to Home Screen" steps.
 */
export function InstallAppButton({size = 'sm', variant = 'secondary'}: {size?: 'sm' | 'md'; variant?: 'secondary' | 'ghost' | 'primary'}) {
  const {mode} = useInstallState();
  const p = useT().pwa;
  if (mode === 'none') return null;
  const button = <Button label={p.install} size={size} variant={variant} icon={<Icon icon={ArrowDownTrayIcon} size="sm" />} onClick={mode === 'prompt' ? () => void promptInstall() : undefined} />;
  if (mode === 'prompt') return button;
  return (
    <Popover label={p.iosTitle} closeButtonLabel={p.close} placement="above" content={<IosSteps />}>
      {button}
    </Popover>
  );
}

function IosSteps() {
  const p = useT().pwa;
  return (
    <VStack gap={1} maxWidth={280}>
      <Text weight="semibold">{p.iosTitle}</Text>
      <Text as="p" size="sm">
        {p.iosSteps}
      </Text>
    </VStack>
  );
}

function wasDismissed(): boolean {
  // Automated browsers (tests, crawlers) never see the floating banner, so it cannot cover what they click.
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

/** Small dismissible install banner (bottom corner) on public pages. "Not now" hides it for 30 days. */
export function InstallBanner() {
  const {mode} = useInstallState();
  const dismissed = useDismissed();
  const p = useT().pwa;
  if (mode === 'none' || dismissed) return null;
  const dismiss = () => {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // storage blocked: the banner just comes back next visit
    }
    dismissListeners.forEach((l) => l());
  };
  return (
    <aside className="pwa-install-banner" aria-label={p.install}>
      <Banner
        status="info"
        elevation="high"
        title={p.install}
        description={mode === 'ios' ? p.iosSteps : p.installHint}
        isDismissable
        dismissLabel={p.dismiss}
        onDismiss={dismiss}
        endContent={mode === 'prompt' ? <Button label={p.install} size="sm" variant="primary" onClick={() => void promptInstall()} /> : undefined}
      />
    </aside>
  );
}
