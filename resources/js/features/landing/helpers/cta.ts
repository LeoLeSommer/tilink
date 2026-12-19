export type LandingCta = {
  href: string;
  labelKey: string;
};

export const GUEST_SIGN_IN_HREF = "/login";

export function resolveLandingCta(dashboardHref: string | null): LandingCta {
  if (dashboardHref) {
    return { href: dashboardHref, labelKey: "landing.cta.mine" };
  }

  return { href: GUEST_SIGN_IN_HREF, labelKey: "landing.cta.create" };
}
