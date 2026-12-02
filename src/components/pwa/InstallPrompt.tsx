"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import styles from "./InstallPrompt.module.css";

type Platform = "ios" | "android";
interface NativeInstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}
const DISMISS_KEY = "tuoc_install_prompt_dismissed_at_v1";
const COOLDOWN = 7 * 24 * 60 * 60 * 1000;
const PUBLIC_ROUTES = ["/", "/today", "/free-picks", "/statistics", "/guides", "/about", "/stats/over-2-5-leagues"];

function standalone() {
  return window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export default function InstallPrompt({ enabled }: { enabled: boolean }) {
  const pathname = usePathname();
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [open, setOpen] = useState(false);
  const [nativeAvailable, setNativeAvailable] = useState(false);
  const [installing, setInstalling] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const nativeEvent = useRef<NativeInstallEvent | null>(null);
  const shown = useRef(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/i.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const android = /Android/i.test(ua) && !/Windows/i.test(ua);
    if ((!ios && !android) || standalone()) return;

    const handleInstall = (event: Event) => {
      if (!android || standalone()) return;
      event.preventDefault();
      nativeEvent.current = event as NativeInstallEvent;
      setNativeAvailable(true);
    };
    const installed = () => {
      shown.current = true;
      nativeEvent.current = null;
      setNativeAvailable(false);
      setOpen(false);
    };
    window.addEventListener("beforeinstallprompt", handleInstall);
    window.addEventListener("appinstalled", installed);
    setPlatform(ios ? "ios" : "android");
    return () => {
      window.removeEventListener("beforeinstallprompt", handleInstall);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  useEffect(() => {
    const eligible = PUBLIC_ROUTES.includes(pathname) || pathname.startsWith("/guides/");
    if (!enabled || !platform || !eligible || shown.current || standalone()) return;
    try {
      const previous = Number(window.localStorage.getItem(DISMISS_KEY) || 0);
      if (previous > 0 && Date.now() - previous < COOLDOWN) return;
    } catch { /* Storage restrictions should not prevent the visitor from dismissing. */ }
    const timer = window.setTimeout(() => {
      if (standalone() || shown.current) return;
      shown.current = true;
      setOpen(true);
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [enabled, platform, pathname]);

  useEffect(() => {
    if (!open) return;
    const element = dialog.current;
    if (!element) return;
    if (!element.open) element.showModal();
    return () => { if (element.open) element.close(); };
  }, [open]);

  function dismiss() {
    shown.current = true;
    try { window.localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch {}
    setOpen(false);
  }

  async function install() {
    const event = nativeEvent.current;
    if (!event || installing) return;
    setInstalling(true);
    nativeEvent.current = null;
    setNativeAvailable(false);
    try {
      await event.prompt();
      await event.userChoice;
      dismiss();
    } catch {
      // The manual Android instructions remain available if the native prompt fails.
    } finally {
      setInstalling(false);
    }
  }

  if (!open || !platform) return null;
  const ios = platform === "ios";
  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="tuoc-install-title"
      aria-describedby="tuoc-install-description"
      onCancel={(event) => { event.preventDefault(); dismiss(); }}
      onClick={(event) => { if (event.target === event.currentTarget) dismiss(); }}
    >
      <div className={styles.panel}>
        <button type="button" className={styles.close} aria-label="Close install instructions" onClick={dismiss}>×</button>
        <Image src="/icon.png" alt="" width={76} height={76} className={styles.icon} />
        <h2 id="tuoc-install-title">The Under Over Club, on your Home Screen</h2>
        <p id="tuoc-install-description" className={styles.description}>
          Open the Club directly from your phone, in an app-style window where supported. No app store download needed.
        </p>
        {ios ? (
          <ol className={styles.steps}>
            <li><span>1</span><p>Open this website in <strong>Safari</strong>. Tap the <strong>Share</strong> button (or find Share in the browser menu).</p></li>
            <li><span>2</span><p>Scroll down and choose <strong>Add to Home Screen</strong>.</p></li>
            <li><span>3</span><p>Enable <strong>Open as Web App</strong> if offered, then tap <strong>Add</strong>.</p></li>
          </ol>
        ) : (
          <>
            {nativeAvailable && <button className={styles.install} type="button" disabled={installing} onClick={install}>Install app</button>}
            <ol className={styles.steps}>
              <li><span>1</span><p>Open this website in <strong>Chrome</strong> and tap the three-dot menu.</p></li>
              <li><span>2</span><p>Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>, if available.</p></li>
              <li><span>3</span><p>Confirm to add the Club to your Home Screen.</p></li>
            </ol>
          </>
        )}
        <button type="button" className={styles.dismiss} onClick={dismiss}>Got it</button>
      </div>
    </dialog>
  );
}
