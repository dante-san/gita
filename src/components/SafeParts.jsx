import React, { Component, useEffect, useRef, useState } from "react";
import { LANGS } from "../constants/i18n";
import { parsePath } from "../utils/route";
import { reloadForNewVersion } from "../utils/newVersion";
import { Close, Retry, Spinner } from "./Icons";

// Shows `fallback` in place of a part that broke, so one broken part never blanks the whole page
export class ErrorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    console.error(error);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const button = "inline-flex min-h-11 items-center gap-2 rounded-full bg-rose-700 px-5 font-semibold text-white cursor-pointer hover:bg-rose-800";

// The whole app broke: say so, and offer to load the page again
export const AppFailed = () => {
  const t = LANGS[parsePath(window.location.pathname).lang];
  return (
    <div role="alert" className="grid h-dvh place-items-center p-4 text-center text-amber-900">
      <div className="space-y-3">
        <p className="text-lg">{t.appFailed}</p>
        <button onClick={() => window.location.reload()} className={button}>
          <Retry className="size-4" /> {t.retry}
        </button>
      </div>
    </div>
  );
};

const PartFailed = ({ t, busy, onRetry, onClose }) => {
  const retry = useRef(null);
  useEffect(() => {
    retry.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-rose-950/40 p-3 backdrop-blur-sm" onClick={() => onClose()}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={t.partFailed}
        onClick={(e) => e.stopPropagation()}
        className="sheet-in flex w-full max-w-2xl items-center gap-2 rounded-3xl bg-[#fffaf1] p-3 text-rose-950 shadow-2xl"
      >
        <div className="min-w-0 flex-1 space-y-3 p-3 text-center">
          <p className="text-lg">{t.partFailed}</p>
          <button ref={retry} onClick={() => !busy && onRetry()} aria-busy={busy} className={button}>
            {busy ? <Spinner className="size-4" /> : <Retry className="size-4" />} {t.retry}
          </button>
        </div>
        <button onClick={() => onClose()} aria-label={t.close} title={t.close} className="grid size-11 shrink-0 place-items-center self-start rounded-full text-rose-900 hover:bg-amber-100 cursor-pointer">
          <Close className="size-5" />
        </button>
      </div>
    </div>
  );
};

/**
 * A part of the app whose code loads the first time it is opened.
 * load: () => import("./Part"). name: what to open again if the page has to be loaded again.
 * If the code can't be loaded, or the part breaks, the reader gets a small box to try again or close.
 */
export const LazyPart = ({ load, name, t, onClose, ...props }) => {
  const [attempt, setAttempt] = useState(0);
  const [part, setPart] = useState({ Body: null, failed: false });
  useEffect(() => {
    let alive = true;
    load().then(
      (m) => alive && setPart({ Body: m.default, failed: false }),
      async (error) => {
        console.warn(error);
        if (alive && !(await reloadForNewVersion(name, attempt > 0)) && alive) setPart({ Body: null, failed: true });
      },
    );
    return () => {
      alive = false;
    };
  }, [load, name, attempt]);
  const retry = () => {
    setPart({ Body: null, failed: false });
    setAttempt((n) => n + 1);
  };
  const { Body, failed } = part;
  const box = <PartFailed t={t} busy={!failed && !Body} onRetry={retry} onClose={onClose} />;
  if (!Body) return failed || attempt > 0 ? box : null;
  return (
    <ErrorBoundary fallback={box}>
      <Body onClose={onClose} {...props} />
    </ErrorBoundary>
  );
};
