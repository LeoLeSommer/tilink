import { useState } from "react";

import HomeGrid from "@/features/home/components/HomeGrid";
import PublicPageFooter from "@/features/report/components/PublicPageFooter";
import Providers from "@/shared/components/Providers";
import ThemeProvider from "@/shared/components/theme/ThemeProvider";
import ThemeScene from "@/shared/components/theme/ThemeScene";
import PageDocumentProvider from "@/shared/page/PageDocumentProvider";
import SaveIndicator from "@/shared/page/SaveIndicator";
import type { PageDocument } from "@/shared/page/types";

interface Props {
  slug: string;
  content: PageDocument;
  revision: number;
  edited: boolean;
  ownerId: number | null;
  onboarding: boolean;
  branded: boolean;
  locale: string;
  pageUrl: string;
}

export default function Show({
  slug,
  content,
  revision,
  ownerId,
  onboarding,
  branded,
  locale,
}: Props) {
  const supportedLocale = locale === "fr" ? "fr" : "en";
  const [chromeInert, setChromeInert] = useState(false);

  return (
    <PageDocumentProvider
      initialContent={content}
      initialRevision={revision}
      key={slug}
      slug={slug}
    >
      <Providers locale={supportedLocale}>
        <ThemeProvider>
          <HomeGrid
            onChromeInertChange={setChromeInert}
            onboarding={onboarding}
            ownerId={ownerId}
          />
          <ThemeScene />
        </ThemeProvider>
        <PublicPageFooter branded={branded} inert={chromeInert} slug={slug} />
        <SaveIndicator />
      </Providers>
    </PageDocumentProvider>
  );
}
