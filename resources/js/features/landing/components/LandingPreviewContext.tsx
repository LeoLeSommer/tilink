"use client";

import { createContext, useContext, type ReactNode } from "react";

const PREVIEW_SLUG = "mon-lien";

const PreviewBaseUrlContext = createContext<string | null>(null);

export function previewHandle(baseUrl: string): string {
  const host = baseUrl
    .trim()
    .replace(/^[a-z][a-z0-9+.-]*:\/\//i, "")
    .replace(/\/+$/, "");

  return `${host}/${PREVIEW_SLUG}`;
}

export function LandingPreviewProvider({
  baseUrl,
  children,
}: {
  baseUrl: string;
  children: ReactNode;
}) {
  return (
    <PreviewBaseUrlContext.Provider value={baseUrl}>
      {children}
    </PreviewBaseUrlContext.Provider>
  );
}

export function usePreviewHandle(): string {
  const baseUrl = useContext(PreviewBaseUrlContext);

  if (baseUrl === null) {
    throw new Error(
      "usePreviewHandle must be used within LandingPreviewProvider",
    );
  }

  return previewHandle(baseUrl);
}
