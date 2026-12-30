import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockState = vi.hoisted(() => ({
  errors: {} as Record<string, string>,
  processing: false,
}));

vi.mock("@/shared/components/ui/dialog", () => ({
  Dialog: ({ children }: { children?: ReactNode }) => <div>{children}</div>,
  DialogContent: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
  DialogDescription: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
  DialogFooter: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
  DialogHeader: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
  DialogTitle: ({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("@inertiajs/react", () => ({
  useForm: (initial: Record<string, string>) => ({
    data: initial,
    setData: vi.fn(),
    post: vi.fn(),
    processing: mockState.processing,
    errors: mockState.errors,
    reset: vi.fn(),
    clearErrors: vi.fn(),
  }),
}));

import SuggestionDialog, {
  SuggestionSuccess,
  suggestionErrorKey,
} from "@/features/home/components/SuggestionDialog";
import Providers from "@/shared/components/Providers";

beforeEach(() => {
  mockState.errors = {};
  mockState.processing = false;
});

function renderDialog(locale: "en" | "fr" = "en"): string {
  return renderToStaticMarkup(
    <Providers locale={locale}>
      <SuggestionDialog onClose={vi.fn()} visible />
    </Providers>,
  );
}

describe("SuggestionDialog", () => {
  it("renders the empty form with labels, hints and controls", () => {
    const markup = renderDialog("en");

    expect(markup).toContain("Suggest an improvement");
    expect(markup).toContain('for="suggestion-message"');
    expect(markup).toContain("Your idea");
    expect(markup).toContain("<textarea");
    expect(markup).toContain('rows="5"');
    expect(markup).toContain('maxLength="2000"');
    expect(markup).toContain('id="suggestion-message-hint"');
    expect(markup).toContain('aria-describedby="suggestion-message-hint"');
    expect(markup).toContain('for="suggestion-email"');
    expect(markup).toContain("Your email (optional)");
    expect(markup).toContain('type="email"');
    expect(markup).toContain("10 to 2,000 characters.");
    expect(markup).toContain("Send suggestion");
    expect(markup).toContain("Cancel");
    expect(markup).toContain("min-h-[18rem]");
    expect(markup).not.toContain('aria-invalid="true"');
    expect(markup).not.toContain("text-destructive");
  });

  it("maps field errors to localized copy without leaking server messages", () => {
    mockState.errors = {
      message: "The message field must be between 10 and 2000 characters.",
      email: "The email field must be a valid email address.",
    };
    const markup = renderDialog("fr");

    expect(suggestionErrorKey("message")).toBe("suggestions.errors.message");
    expect(suggestionErrorKey("email")).toBe("suggestions.errors.email");
    expect(markup.match(/aria-invalid="true"/g) ?? []).toHaveLength(2);
    expect(markup).toContain(
      'aria-describedby="suggestion-message-error suggestion-message-hint"',
    );
    expect(markup).toContain(
      'aria-describedby="suggestion-email-error suggestion-email-hint"',
    );
    expect(markup).toContain(
      "Décrivez votre idée en 10 à 2\u00a0000 caractères.",
    );
    expect(markup).toContain("Saisissez une adresse e-mail valide.");
    expect(markup).toContain("text-destructive");
    expect(markup).not.toContain("field must be");
  });

  it("renders a pending submit state", () => {
    mockState.processing = true;
    const markup = renderDialog("fr");

    expect(markup).toContain("Envoi…");
    expect(markup).toContain('aria-busy="true"');
    expect(markup).toMatch(/<button[^>]*disabled[^>]*>/);
  });

  it("renders the success state with a check icon and a single close button", () => {
    const markup = renderToStaticMarkup(
      <Providers locale="fr">
        <SuggestionSuccess onClose={vi.fn()} />
      </Providers>,
    );

    expect(markup).toContain("Suggestion envoyée");
    expect(markup).toContain(
      "Merci\u00a0! Nous lisons chaque idée pour améliorer Tilink.",
    );
    expect(markup).toContain("<svg");
    expect(markup).toContain("Fermer");
    expect(markup.match(/<button\b/g) ?? []).toHaveLength(1);
    expect(markup).not.toContain("<form");
    expect(markup).not.toContain("<textarea");
    expect(markup).toContain("min-h-[18rem]");
  });
});
