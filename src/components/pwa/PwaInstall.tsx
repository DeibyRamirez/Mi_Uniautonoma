"use client";

import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  AlertTriangle,
  Download,
  Share,
  Smartphone,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

type Platform = "ios" | "android" | "desktop";

function subscribeStandalone(onChange: () => void) {
  const media = window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function getStandaloneSnapshot() {
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
    true;
  return (
    iosStandalone || window.matchMedia("(display-mode: standalone)").matches
  );
}

function getStandaloneServerSnapshot() {
  return false;
}

function detectPlatform(): Platform {
  if (typeof navigator === "undefined") return "desktop";
  const ua = navigator.userAgent;
  const isPadOS = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
  if (/iPad|iPhone|iPod/.test(ua) || isPadOS) return "ios";
  if (/Android/i.test(ua)) return "android";
  return "desktop";
}

function isInAppBrowser(): boolean {
  if (typeof navigator === "undefined") return false;
  return /WhatsApp|Instagram|FBAN|FBAV|FB_IAB|Line\/|MicroMessenger|TikTok|LinkedInApp|Twitter/i.test(
    navigator.userAgent,
  );
}

/** Estado compartido de instalación PWA. */
function usePwaInstall() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null,
  );
  const [justInstalled, setJustInstalled] = useState(false);
  const standalone = useSyncExternalStore(
    subscribeStandalone,
    getStandaloneSnapshot,
    getStandaloneServerSnapshot,
  );

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setJustInstalled(true);
      setDeferred(null);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
  }, [deferred]);

  return {
    installed: standalone || justInstalled,
    hasPrompt: Boolean(deferred),
    promptInstall,
  };
}

const STEPS: Record<Platform, { label: string; steps: string[] }> = {
  ios: {
    label: "iPhone / iPad · Safari",
    steps: [
      "Abre esta página en Safari (no dentro de WhatsApp, Instagram u otra app).",
      "Toca el botón Compartir en la barra inferior.",
      "Elige “Añadir a pantalla de inicio”.",
      "Toca “Añadir”. La app quedará como un icono en tu inicio.",
    ],
  },
  android: {
    label: "Android · Chrome",
    steps: [
      "Abre esta página en Chrome (no dentro de WhatsApp, Instagram u otra app).",
      "Toca el menú ⋮ en la esquina superior derecha.",
      "Elige “Instalar aplicación” o “Añadir a pantalla de inicio”.",
      "Confirma con “Instalar”.",
    ],
  },
  desktop: {
    label: "Computador · Chrome o Edge",
    steps: [
      "En Chrome o Edge busca el icono de instalar en la barra de direcciones.",
      "Si no aparece, abre el menú del navegador y elige “Instalar Mi Uniautónoma”.",
      "Confirma con “Instalar”.",
    ],
  },
};

function InstallDialog({
  open,
  onClose,
  hasPrompt,
  onNativeInstall,
}: {
  open: boolean;
  onClose: () => void;
  hasPrompt: boolean;
  onNativeInstall: () => Promise<void>;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const platform = detectPlatform();
  const inApp = isInAppBrowser();
  const guide = STEPS[platform];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-[#14092e]/55 backdrop-blur-[2px]"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-dialog-title"
        className="max-h-[90dvh] w-full max-w-[430px] overflow-y-auto rounded-t-[26px] bg-white px-5 pb-[calc(22px+env(safe-area-inset-bottom))] pt-5 shadow-[0_-20px_50px_rgba(20,9,46,0.28)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-line" />
        <div className="mt-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="icon-tile h-11 w-11 rounded-[14px]">
              <Smartphone size={20} aria-hidden="true" />
            </span>
            <div>
              <h2
                id="install-dialog-title"
                className="text-[17px] font-bold leading-tight tracking-[-0.01em] text-ink"
              >
                Instalar Mi Uniautónoma
              </h2>
              <p className="mt-0.5 text-[11px] text-muted">
                Es una PWA: se instala desde el navegador, no es un APK.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar guía de instalación"
            className="round-btn h-8 w-8 shrink-0"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        {inApp ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-[16px] bg-peach px-3.5 py-3 text-[11.5px] leading-[1.55] text-ink">
            <AlertTriangle
              size={16}
              className="mt-0.5 shrink-0 text-brand-orange"
              aria-hidden="true"
            />
            <p>
              Estás abriendo la app dentro de otra aplicación (WhatsApp,
              Instagram u otra). Para poder instalarla, copia el enlace y ábrelo
              en{" "}
              <strong className="font-semibold">
                {platform === "ios" ? "Safari" : "Chrome"}
              </strong>
              .
            </p>
          </div>
        ) : null}

        {hasPrompt ? (
          <button
            type="button"
            onClick={() => void onNativeInstall()}
            className="btn btn-primary mt-4"
          >
            <Download size={16} aria-hidden="true" />
            Instalar ahora
          </button>
        ) : null}

        <div className={cn(!hasPrompt && "mt-4")}>
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-semibold text-ink">
              {hasPrompt ? "O instálala paso a paso" : "Cómo instalarla"}
            </h3>
            <span className="pill pill-lavender">{guide.label}</span>
          </div>
          <ol className="mt-3 space-y-2.5">
            {guide.steps.map((step, index) => (
              <li key={step} className="flex items-start gap-3">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-lavender-strong text-[11px] font-bold text-brand-purple">
                  {index + 1}
                </span>
                <span className="pt-0.5 text-[12px] leading-[1.55] text-muted">
                  {step}
                </span>
              </li>
            ))}
          </ol>
          {platform === "ios" ? (
            <p className="mt-3 flex items-center gap-2 rounded-[14px] bg-lavender px-3 py-2.5 text-[11px] leading-snug text-muted">
              <Share
                size={14}
                className="shrink-0 text-brand-purple"
                aria-hidden="true"
              />
              El botón Compartir es el cuadrito con la flecha hacia arriba en
              Safari.
            </p>
          ) : null}
        </div>

        <button type="button" onClick={onClose} className="btn btn-secondary mt-4">
          Entendido
        </button>
      </div>
    </div>
  );
}

/** Botón completo para Perfil. */
export function InstallAppButton() {
  const { installed, hasPrompt, promptInstall } = usePwaInstall();
  const [open, setOpen] = useState(false);

  const handleClick = async () => {
    if (installed) return;
    if (hasPrompt) {
      await promptInstall();
      return;
    }
    setOpen(true);
  };

  const handleNativeInstall = async () => {
    await promptInstall();
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        disabled={installed}
        className="btn btn-secondary w-full justify-between text-[13px]"
      >
        <span className="flex items-center gap-2.5">
          {installed ? <Smartphone size={17} /> : <Download size={17} />}
          {installed ? "Aplicación instalada" : "Instalar Mi Uniautónoma"}
        </span>
        {!installed ? (
          <span className="text-[11px] font-medium text-muted">
            {hasPrompt ? "Instalar" : "Cómo instalar"}
          </span>
        ) : null}
      </button>
      <InstallDialog
        open={open}
        onClose={() => setOpen(false)}
        hasPrompt={hasPrompt}
        onNativeInstall={handleNativeInstall}
      />
    </>
  );
}

/** Enlace compacto para la pantalla de Login. */
export function InstallAppLink({ children }: { children?: ReactNode }) {
  const { installed, hasPrompt, promptInstall } = usePwaInstall();
  const [open, setOpen] = useState(false);

  if (installed) return null;

  const handleNativeInstall = async () => {
    await promptInstall();
    setOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2.5 text-[11.5px] font-semibold text-brand-purple shadow-[0_4px_12px_rgba(59,30,138,0.06)] transition hover:bg-lavender"
      >
        <Download size={14} aria-hidden="true" />
        {children ?? "Instalar app en mi teléfono"}
      </button>
      <InstallDialog
        open={open}
        onClose={() => setOpen(false)}
        hasPrompt={hasPrompt}
        onNativeInstall={handleNativeInstall}
      />
    </>
  );
}
