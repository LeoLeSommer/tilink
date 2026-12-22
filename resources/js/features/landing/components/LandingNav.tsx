"use client";

import { Link } from "@inertiajs/react";
import { Accessibility, Sparkles } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import AccessibilityDialog from "@/shared/a11y/AccessibilityDialog";

import { GUEST_SIGN_IN_HREF, resolveLandingCta } from "../helpers/cta";
import { LandingButton } from "./chrome";

export default function LandingNav({
  dashboardHref,
  scrolled,
}: {
  dashboardHref: string | null;
  scrolled: boolean;
}) {
  const { t } = useTranslation();
  const cta = resolveLandingCta(dashboardHref);
  const [accessibilityOpen, setAccessibilityOpen] = useState(false);

  return (
    <>
      <a className="landing-skip" href="#landing-main">
        {t("landing.nav.skip")}
      </a>
      <header
        className="landing-nav"
        data-landing-nav="true"
        data-scrolled={scrolled ? "true" : "false"}
      >
        <Link
          aria-label={t("landing.title")}
          className="landing-brand"
          href="/"
        >
          <span aria-hidden="true" className="landing-brand-mark" />
          <span className="landing-brand-name">{t("landing.title")}</span>
        </Link>
        <nav
          aria-label={t("landing.nav.label")}
          className="landing-nav-actions"
        >
          <button
            aria-haspopup="dialog"
            aria-label={t("a11y.open")}
            className="landing-nav-a11y"
            onClick={() => setAccessibilityOpen(true)}
            type="button"
          >
            <Accessibility aria-hidden="true" className="landing-nav-icon" />
            <span className="landing-nav-a11y-label">{t("a11y.open")}</span>
          </button>
          <Link className="landing-nav-link" href="/premium">
            <Sparkles aria-hidden="true" className="landing-nav-icon" />
            {t("landing.premium")}
          </Link>
          {dashboardHref === null ? (
            <Link
              className="landing-nav-link landing-nav-signin"
              href={GUEST_SIGN_IN_HREF}
            >
              {t("landing.cta.signIn")}
            </Link>
          ) : null}
          <LandingButton
            arrow
            className="landing-btn-nav"
            compact
            href={cta.href}
          >
            {t(cta.labelKey)}
          </LandingButton>
        </nav>
      </header>
      <AccessibilityDialog
        open={accessibilityOpen}
        onOpenChange={setAccessibilityOpen}
      />
    </>
  );
}
