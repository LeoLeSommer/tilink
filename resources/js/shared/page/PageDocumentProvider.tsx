"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { profileDocumentTitle } from "./documentTitle";
import { parseFieldErrors, type FieldErrors } from "./fieldErrors";
import { patchPage } from "./pageApi";
import {
  planAfterAttempt,
  planFlush,
  saveAttemptPolicy,
  shouldWarnBeforeUnload,
  type SaveState,
} from "./savePolicy";
import type { PageDocument } from "./types";

export type { SaveState } from "./savePolicy";
export type { FieldErrorKind, FieldErrors } from "./fieldErrors";

export type PageDocumentContextValue = {
  slug: string;
  document: PageDocument;
  revision: number;
  saveState: SaveState;
  fieldErrors: FieldErrors;
  update: (updater: (document: PageDocument) => PageDocument) => void;
  completeOnboarding: (name: string, description: string) => Promise<boolean>;
  retry: () => void;
};

const PageDocumentContext = createContext<PageDocumentContextValue | null>(
  null,
);

const SAVE_DELAY_MS = 600;

export type PageDocumentProviderProps = {
  slug: string;
  initialContent: PageDocument;
  initialRevision: number;
  children: React.ReactNode;
};

export default function PageDocumentProvider({
  slug,
  initialContent,
  initialRevision,
  children,
}: PageDocumentProviderProps) {
  const [pageDocument, setPageDocument] = useState(initialContent);
  const [revision, setRevision] = useState(initialRevision);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const documentRef = useRef(initialContent);
  const revisionRef = useRef(initialRevision);
  const dirtyRef = useRef(false);
  const sendingRef = useRef(false);
  const pendingRef = useRef(false);
  const versionRef = useRef(0);
  const onboardingPendingRef = useRef(false);
  const savedTitleRef = useRef<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const flush = useCallback(
    async (keepalive = false, onboardingComplete = false): Promise<boolean> => {
      const plan = planFlush({
        dirty: dirtyRef.current,
        inFlight: sendingRef.current,
      });

      if (plan === "queue") {
        pendingRef.current = true;
        return false;
      }

      if (plan === "idle") {
        return false;
      }

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      sendingRef.current = true;
      dirtyRef.current = false;
      const startingVersion = versionRef.current;
      setSaveState("saving");
      const complete = onboardingComplete || onboardingPendingRef.current;
      let policy = saveAttemptPolicy({ status: "error" });
      let saved = false;
      let redirectTo: string | null = null;
      let nextFieldErrors: FieldErrors = {};

      try {
        const result = await patchPage(
          slug,
          {
            revision: revisionRef.current,
            content: documentRef.current,
            ...(complete ? { onboardingComplete: true } : {}),
          },
          keepalive,
        );
        policy = saveAttemptPolicy(result);
        redirectTo = policy.redirectTo;

        if (result.status === "saved") {
          saved = true;
          onboardingPendingRef.current = false;
          revisionRef.current = result.revision;
          setRevision(result.revision);
        } else if (result.status === "invalid") {
          nextFieldErrors = parseFieldErrors(result.errors);
        }
      } catch {
        policy = saveAttemptPolicy({ status: "error" });
      } finally {
        const settle = planAfterAttempt(policy, {
          changedDuringFlight: versionRef.current !== startingVersion,
          pending: pendingRef.current,
        });

        pendingRef.current = false;
        dirtyRef.current = settle.dirty;
        sendingRef.current = false;
        setFieldErrors(nextFieldErrors);

        if (settle.saveState !== null) {
          setSaveState(settle.saveState);
        }

        if (redirectTo !== null) {
          window.location.assign(redirectTo);
        }

        if (settle.followUp === "immediate") {
          void flush();
        } else if (
          settle.followUp === "debounced" &&
          timerRef.current === null
        ) {
          timerRef.current = window.setTimeout(() => {
            timerRef.current = null;
            void flush();
          }, SAVE_DELAY_MS);
        }
      }

      return saved;
    },
    [slug],
  );

  const update = useCallback(
    (updater: (current: PageDocument) => PageDocument) => {
      const next = updater(documentRef.current);

      if (next === documentRef.current) {
        return;
      }

      documentRef.current = next;
      versionRef.current += 1;
      dirtyRef.current = true;
      setPageDocument(next);
      setSaveState("saving");

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }

      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        void flush();
      }, SAVE_DELAY_MS);
    },
    [flush],
  );

  const completeOnboarding = useCallback(
    async (name: string, description: string): Promise<boolean> => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }

      const next = {
        ...documentRef.current,
        profile: { ...documentRef.current.profile, name, description },
      };

      documentRef.current = next;
      versionRef.current += 1;
      dirtyRef.current = true;
      onboardingPendingRef.current = true;
      setPageDocument(next);
      setSaveState("saving");

      return flush(false, true);
    },
    [flush],
  );

  const retry = useCallback(() => {
    versionRef.current += 1;
    dirtyRef.current = true;
    void flush();
  }, [flush]);

  useEffect(() => {
    if (saveState !== "saved" || typeof document === "undefined") {
      return;
    }

    const title = profileDocumentTitle(pageDocument.profile.name);

    if (savedTitleRef.current === title) {
      return;
    }

    savedTitleRef.current = title;
    document.title = title;
  }, [pageDocument.profile.name, saveState]);

  useEffect(() => {
    if (!shouldWarnBeforeUnload(dirtyRef.current, saveState)) {
      return;
    }

    const warnBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };

    window.addEventListener("beforeunload", warnBeforeUnload);

    return () => {
      window.removeEventListener("beforeunload", warnBeforeUnload);
    };
  }, [saveState]);

  useEffect(() => {
    const flushBeforeLeaving = () => {
      if (dirtyRef.current) {
        void flush(true);
      }
    };

    const flushWhenHidden = () => {
      if (document.visibilityState === "hidden") {
        flushBeforeLeaving();
      }
    };

    window.addEventListener("pagehide", flushBeforeLeaving);
    document.addEventListener("visibilitychange", flushWhenHidden);

    return () => {
      window.removeEventListener("pagehide", flushBeforeLeaving);
      document.removeEventListener("visibilitychange", flushWhenHidden);

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, [flush]);

  const value = useMemo(
    () => ({
      slug,
      document: pageDocument,
      revision,
      saveState,
      fieldErrors,
      update,
      completeOnboarding,
      retry,
    }),
    [
      slug,
      pageDocument,
      revision,
      saveState,
      fieldErrors,
      update,
      completeOnboarding,
      retry,
    ],
  );

  return (
    <PageDocumentContext.Provider value={value}>
      {children}
    </PageDocumentContext.Provider>
  );
}

export function usePageDocument(): PageDocumentContextValue {
  const context = useContext(PageDocumentContext);

  if (!context) {
    throw new Error(
      "usePageDocument must be used within a PageDocumentProvider",
    );
  }

  return context;
}
