import { cn } from "cn";
import { useTranslation } from "react-i18next";

import I18nProvider from "@/shared/components/I18nProvider";
import { buttonVariants } from "@/shared/components/ui/button";

interface Props {
  error: {
    status: number;
    message: string;
  };
  locale?: string;
}

function ErrorContent({ error }: { error: Props["error"] }) {
  const { t } = useTranslation();
  const title =
    error.status === 404
      ? t("error.notFound")
      : error.status === 451
        ? t("error.suspended")
        : error.message;

  return (
    <div className="flex min-h-screen items-center justify-center px-6 text-foreground">
      <main
        className="flex flex-col items-center gap-5 text-muted-foreground outline-none"
        tabIndex={-1}
      >
        <h1 className="flex items-center gap-4">
          <span className="border-r border-border pr-4 text-lg font-medium text-foreground">
            {error.status}
          </span>
          <span className="text-sm font-normal">{title}</span>
        </h1>
        <a className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")} href="/">
          {t("error.backHome")}
        </a>
      </main>
    </div>
  );
}

export default function Error({ error, locale }: Props) {
  const supportedLocale = locale === "fr" ? "fr" : "en";

  return (
    <I18nProvider locale={supportedLocale}>
      <ErrorContent error={error} />
    </I18nProvider>
  );
}
