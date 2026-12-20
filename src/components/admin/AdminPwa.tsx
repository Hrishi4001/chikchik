'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { Download, Share, PlusSquare, X } from 'lucide-react';
import styles from '@/app/admin/admin.module.css';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const ADMIN_MANIFEST_URL = '/api/admin/manifest.webmanifest';
const ADMIN_SW_URL = '/api/admin/sw.js';
const ADMIN_SW_SCOPE = '/admin';
const ADMIN_APPLE_ICON = '/admin-pwa/apple-touch-icon.png';

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true
  );
}

function isIosDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent;
  return /iPad|iPhone|iPod/.test(ua) || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
}

/**
 * Clears the admin service worker and its cache on sign-out so the PWA registration
 * only lives for an authenticated admin session.
 */
export async function unregisterAdminPwa(): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  try {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      registrations
        .filter((reg) => reg.scope.endsWith('/admin') || reg.scope.endsWith('/admin/'))
        .map(async (reg) => {
          reg.active?.postMessage({ type: 'CLEAR_ADMIN_CACHE' });
          await reg.unregister();
        })
    );
  } catch {
    // Ignore cleanup errors during logout.
  }
}

function setManagedMeta(name: string, content: string): () => void {
  const prev = document.head.querySelector(`meta[name="${name}"]`);
  const prevContent = prev?.getAttribute('content') ?? null;
  if (prev) {
    prev.setAttribute('content', content);
    return () => {
      if (prevContent !== null) prev.setAttribute('content', prevContent);
      else prev.remove();
    };
  }
  const el = document.createElement('meta');
  el.setAttribute('name', name);
  el.setAttribute('content', content);
  el.setAttribute('data-admin-pwa', 'true');
  document.head.appendChild(el);
  return () => el.remove();
}

const noopSubscribe = () => () => {};

function subscribeStandalone(callback: () => void) {
  const mql = window.matchMedia('(display-mode: standalone)');
  mql.addEventListener('change', callback);
  window.addEventListener('appinstalled', callback);
  return () => {
    mql.removeEventListener('change', callback);
    window.removeEventListener('appinstalled', callback);
  };
}

/**
 * Mounts the Admin-only PWA manifest, iOS/Android meta tags, service worker, and
 * install button. Should only be rendered after admin login.
 */
export default function AdminPwa() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const standalone = useSyncExternalStore(subscribeStandalone, isStandaloneMode, () => false);
  const ios = useSyncExternalStore(noopSubscribe, isIosDevice, () => false);
  const [installedNow, setInstalledNow] = useState(false);
  const installed = standalone || installedNow;
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Replace any storefront manifest link with the authenticated admin manifest.
    const removedManifests: Array<{ el: Element; parent: Node; next: ChildNode | null }> = [];
    document.head.querySelectorAll('link[rel="manifest"]:not([data-admin-pwa])').forEach((el) => {
      if (el.parentNode) {
        removedManifests.push({ el, parent: el.parentNode, next: el.nextSibling });
        el.parentNode.removeChild(el);
      }
    });

    const manifestLink = document.createElement('link');
    manifestLink.rel = 'manifest';
    manifestLink.href = ADMIN_MANIFEST_URL;
    manifestLink.crossOrigin = 'use-credentials';
    manifestLink.setAttribute('data-admin-pwa', 'true');
    document.head.appendChild(manifestLink);

    // Swap apple-touch-icon to the Admin icon while inside the admin console.
    const removedAppleIcons: Array<{ el: Element; parent: Node; next: ChildNode | null }> = [];
    document.head.querySelectorAll('link[rel="apple-touch-icon"]:not([data-admin-pwa])').forEach((el) => {
      if (el.parentNode) {
        removedAppleIcons.push({ el, parent: el.parentNode, next: el.nextSibling });
        el.parentNode.removeChild(el);
      }
    });

    const appleIconLink = document.createElement('link');
    appleIconLink.rel = 'apple-touch-icon';
    appleIconLink.sizes = '180x180';
    appleIconLink.href = ADMIN_APPLE_ICON;
    appleIconLink.setAttribute('data-admin-pwa', 'true');
    document.head.appendChild(appleIconLink);

    const restoreMetas = [
      setManagedMeta('theme-color', '#111111'),
      setManagedMeta('mobile-web-app-capable', 'yes'),
      setManagedMeta('apple-mobile-web-app-capable', 'yes'),
      setManagedMeta('apple-mobile-web-app-status-bar-style', 'black-translucent'),
      setManagedMeta('apple-mobile-web-app-title', 'Chikchik Admin'),
    ];

    // Register the authenticated service worker scoped to /admin.
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register(ADMIN_SW_URL, { scope: ADMIN_SW_SCOPE })
        .catch(() => {
          // Silently ignore registration failures on unsupported/insecure origins.
        });
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstalledNow(true);
      setDeferredPrompt(null);
      setShowIosGuide(false);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
      manifestLink.remove();
      appleIconLink.remove();
      removedManifests.forEach(({ el, parent, next }) => parent.insertBefore(el, next));
      removedAppleIcons.forEach(({ el, parent, next }) => parent.insertBefore(el, next));
      restoreMetas.forEach((fn) => fn());
    };
  }, []);

  if (installed) return null;

  const canPromptAndroid = Boolean(deferredPrompt);
  if (!canPromptAndroid && !ios) return null;

  const handleInstall = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') setInstalledNow(true);
      setDeferredPrompt(null);
      return;
    }
    if (ios) {
      setShowIosGuide(true);
    }
  };

  return (
    <>
      {!dismissed && (
        <div className={styles.pwaBanner} role="region" aria-label="Install Chikchik Admin app">
          <div className={styles.pwaBannerInfo}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/admin-pwa/icon-192.png" alt="" className={styles.pwaBannerIcon} width={30} height={30} />
            <div>
              <strong>Install Chikchik Admin</strong>
              <span>{ios ? 'Add to Home Screen for quick access.' : 'Install on your device for app-like access.'}</span>
            </div>
          </div>
          <div className={styles.pwaBannerActions}>
            <button type="button" onClick={handleInstall} className={styles.pwaInstallBtn}>
              <Download size={14} strokeWidth={2} />
              <span>{ios ? 'How to install' : 'Install'}</span>
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className={styles.pwaClose}
              aria-label="Dismiss install prompt"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}

      {showIosGuide && (
        <div
          className={styles.pwaBackdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-pwa-title"
          onClick={() => setShowIosGuide(false)}
        >
          <div className={styles.pwaModal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.pwaModalHead}>
              <strong id="admin-pwa-title">Install Chikchik Admin</strong>
              <button
                type="button"
                className={styles.pwaClose}
                onClick={() => setShowIosGuide(false)}
                aria-label="Close install instructions"
              >
                <X size={16} />
              </button>
            </div>
            <p className={styles.pwaText}>Add the admin console to your iPhone or iPad home screen:</p>
            <ol className={styles.pwaSteps}>
              <li>
                <Share size={15} strokeWidth={1.85} />
                <span>Tap the <strong>Share</strong> button in Safari.</span>
              </li>
              <li>
                <PlusSquare size={15} strokeWidth={1.85} />
                <span>Select <strong>Add to Home Screen</strong>.</span>
              </li>
              <li>
                <span>Tap <strong>Add</strong> to install <strong>CC Admin</strong>.</span>
              </li>
            </ol>
          </div>
        </div>
      )}
    </>
  );
}
