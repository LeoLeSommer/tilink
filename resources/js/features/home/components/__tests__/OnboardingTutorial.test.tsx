import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@inertiajs/react", () => ({
  usePage: () => ({
    props: { auth: { user: null }, mediaBaseUrl: "" },
  }),
  router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));

import OnboardingTutorial, {
  OnboardingMenuEntries,
  OnboardingProfileCard,
  OnboardingProfileEntry,
} from "@/features/home/components/OnboardingTutorial";
import Providers from "@/shared/components/Providers";
import ThemeProvider from "@/shared/components/theme/ThemeProvider";
import PageDocumentProvider from "@/shared/page/PageDocumentProvider";
import type { PageDocument } from "@/shared/page/types";

const pageDocument: PageDocument = {
  profile: { name: "", description: "" },
  theme: { themeId: "basic", mode: "light" },
  layouts: { mobile: [], desktop: [] },
  widgets: {},
};

function render(node: React.ReactNode, locale: "en" | "fr" = "en"): string {
  return renderToStaticMarkup(
    <PageDocumentProvider
      initialContent={pageDocument}
      initialRevision={1}
      slug="hello"
    >
      <Providers locale={locale}>
        <ThemeProvider>{node}</ThemeProvider>
      </Providers>
    </PageDocumentProvider>,
  );
}

describe("OnboardingTutorial", () => {
  it("renders the add-widget square in place of the profile card", () => {
    const markup = render(
      <OnboardingTutorial
        compact={false}
        onDone={vi.fn()}
        onSave={vi.fn().mockResolvedValue(true)}
      />,
    );

    expect(markup).toContain('data-onboarding="add-widget"');
    expect(markup).toContain("Add a widget");
    expect(markup).not.toContain('data-onboarding="profile-card"');
  });

  it("shows a tooltip explaining how to create the first widget", () => {
    const markup = render(
      <OnboardingTutorial
        compact={false}
        onDone={vi.fn()}
        onSave={vi.fn().mockResolvedValue(true)}
      />,
    );

    expect(markup).toContain('role="tooltip"');
    expect(markup).toContain("Create your first widget with +");
    expect(markup).toContain('aria-describedby="onboarding-widget-tooltip"');
  });

  it("lists the locked widget options below Profil in the onboarding menu", () => {
    const markup = render(<OnboardingMenuEntries onSelectProfile={vi.fn()} />);

    expect(markup.indexOf('data-onboarding-entry="profile"')).toBeLessThan(
      markup.indexOf("Text"),
    );
    expect(markup).toContain("Text");
    expect(markup).toContain("Link");
    expect(markup).toContain("Images");
    expect(markup).toContain("Video");
    expect(markup).toContain("Music");
    expect(markup).toContain("Shop");
    expect(markup).not.toContain("Essentials");
    expect(markup).not.toContain("Categories");
    expect(markup).not.toContain("Gallery");
    expect(markup.match(/<button[^>]*\sdisabled(?:\s|=|>)/g)).toHaveLength(6);
  });

  it("offers a single Profil entry in the menu", () => {
    const markup = render(<OnboardingProfileEntry onSelect={vi.fn()} />);

    expect(markup).toContain('data-onboarding-entry="profile"');
    expect(markup).toContain("Profile");
    expect(markup).toContain("Your name and photo");
    expect(markup.match(/data-onboarding-entry=/g)).toHaveLength(1);
  });

  it("renders the French label for the Profil entry", () => {
    const markup = render(<OnboardingProfileEntry onSelect={vi.fn()} />, "fr");

    expect(markup).toContain("Profil");
    expect(markup.match(/data-onboarding-entry=/g)).toHaveLength(1);
  });

  it("spots the name field with an overlay and a tooltip until a name is entered", () => {
    const markup = render(
      <OnboardingProfileCard
        disabled
        error={null}
        name=""
        onChange={vi.fn()}
        onConfirm={vi.fn()}
        saveError={false}
        submitting={false}
      />,
    );

    expect(markup).toContain('data-onboarding="profile-overlay"');
    expect(markup).toContain('role="tooltip"');
    expect(markup).toContain("Enter your name to get started");
    expect(markup).toContain('aria-describedby="onboarding-name-tooltip"');

    const typed = render(
      <OnboardingProfileCard
        disabled={false}
        error={null}
        name="Taylor"
        onChange={vi.fn()}
        onConfirm={vi.fn()}
        saveError={false}
        submitting={false}
      />,
    );

    expect(typed).not.toContain('data-onboarding="profile-overlay"');
    expect(typed).not.toContain('role="tooltip"');
  });

  it("disables confirm while the name is invalid and shows the error", () => {
    const empty = render(
      <OnboardingProfileCard
        disabled
        error="required"
        name="   "
        onChange={vi.fn()}
        onConfirm={vi.fn()}
        saveError={false}
        submitting={false}
      />,
    );

    expect(empty).toContain('data-onboarding="profile-card"');
    expect(empty).toContain("Enter your name to continue.");
    expect(empty).toMatch(/<button[^>]*\sdisabled(?:\s|=|>)/);

    const tooLong = render(
      <OnboardingProfileCard
        disabled
        error="tooLong"
        name={"a".repeat(201)}
        onChange={vi.fn()}
        onConfirm={vi.fn()}
        saveError={false}
        submitting={false}
      />,
    );

    expect(tooLong).toContain("200 characters or fewer");
  });

  it("enables confirm for a valid name", () => {
    const markup = render(
      <OnboardingProfileCard
        disabled={false}
        error={null}
        name="Taylor"
        onChange={vi.fn()}
        onConfirm={vi.fn()}
        saveError={false}
        submitting={false}
      />,
    );

    expect(markup).toContain('value="Taylor"');
    expect(markup).toContain("Create my profile");
    expect(markup).not.toMatch(/<button[^>]*\sdisabled(?:\s|=|>)/);
  });
});
