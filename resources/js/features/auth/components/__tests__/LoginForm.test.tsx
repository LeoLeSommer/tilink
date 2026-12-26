import type { AnchorHTMLAttributes, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  flash: {} as Record<string, unknown>,
  errors: {} as Record<string, string>,
  csrfToken: "csrf-token-value",
}));

vi.mock("@inertiajs/react", () => ({
  Link: ({
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { children?: ReactNode }) => (
    <a {...props}>{children}</a>
  ),
  router: { post: vi.fn() },
  usePage: () => ({
    flash: state.flash,
    props: { csrfToken: state.csrfToken },
  }),
  useForm: (initial: Record<string, string>) => ({
    data: initial,
    setData: vi.fn(),
    transform: vi.fn(),
    post: vi.fn(),
    processing: false,
    errors: state.errors,
  }),
}));

import LoginForm from "@/features/auth/components/LoginForm";
import I18nProvider from "@/shared/components/I18nProvider";

function render(locale: "en" | "fr" = "en", googleEnabled = false) {
  return renderToStaticMarkup(
    <I18nProvider locale={locale}>
      <LoginForm googleEnabled={googleEnabled} />
    </I18nProvider>,
  );
}

describe("LoginForm Google button", () => {
  it("links to the Google sign-in route when configured", () => {
    state.flash = {};

    const markup = render("fr", true);

    expect(markup).toContain('href="/auth/google/redirect"');
    expect(markup).toContain("Continuer avec Google");
  });

  it("hides the Google button when not configured", () => {
    state.flash = {};

    const markup = render();

    expect(markup).not.toContain("/auth/google/redirect");
    expect(markup).not.toContain("Continue with Google");
  });
});

describe("LoginForm email step back link", () => {
  it("links back to the landing page with the English label", () => {
    state.flash = {};

    const markup = render("en");

    expect(markup).toContain('aria-label="Back to home"');
    expect(markup).toContain('href="/"');
    expect(markup).toContain("auth-back");
  });

  it("links back to the landing page with the French label", () => {
    state.flash = {};

    const markup = render("fr");

    expect(markup).toContain('aria-label="Retour à l&#x27;accueil"');
    expect(markup).toContain('href="/"');
  });

  it("keeps an error alert on the email step without losing the back link", () => {
    state.flash = { error: "Too many attempts. Try again later." };

    const markup = render("en");

    expect(markup).toContain('role="alert"');
    expect(markup).toContain("Too many attempts. Try again later.");
    expect(markup).toContain('aria-label="Back to home"');
    expect(markup).toContain('href="/"');
  });
});

describe("LoginForm code entry step", () => {
  it("shows six code boxes after the email was sent", () => {
    state.flash = { sent: true, email: "you@example.com" };
    state.errors = {};

    const markup = render();

    expect(markup).toContain("Enter your sign-in code");
    expect(markup).toContain("Sign-in code");
    expect(markup).toContain('for="sign-in-code"');
    expect(markup.match(/id="sign-in-code(?:-\d+)?"/g)).toHaveLength(6);
    expect(markup).toContain('id="sign-in-code-6"');
    expect(markup).toContain("Resend code and link");
    expect(markup).not.toContain('role="alert"');
  });

  it("labels each code slot distinctly", () => {
    state.flash = { sent: true, email: "you@example.com" };
    state.errors = {};

    const markup = render("en");

    expect(
      markup.match(/aria-labelledby="sign-in-code-slot-\d"/g),
    ).toHaveLength(6);
    expect(markup).toContain('id="sign-in-code-slot-1"');
    expect(markup).toContain(">Digit 1 of 6<");
    expect(markup).toContain(">Digit 6 of 6<");
    expect(markup).toContain('aria-label="Sign-in code"');

    const french = render("fr");
    expect(french).toContain(">Chiffre 1 sur 6<");
    expect(french).toContain(">Chiffre 6 sur 6<");
  });

  it("shows the code error on the same step", () => {
    state.flash = {
      sent: true,
      email: "you@example.com",
      error: "This sign-in code is invalid or has expired.",
    };
    state.errors = {};

    const markup = render();

    expect(markup).toContain('role="alert"');
    expect(markup).toContain("This sign-in code is invalid or has expired.");
    expect(markup).toContain('id="sign-in-code"');
    expect(markup).toContain('aria-invalid="true"');
  });

  it("renders the French copy", () => {
    state.flash = { sent: true, email: "vous@exemple.com" };
    state.errors = {};

    const markup = render("fr");

    expect(markup).toContain("Saisissez votre code de connexion");
    expect(markup).toContain("Code de connexion");
    expect(markup).toContain("Renvoyer le code et le lien");
  });

  it("keeps the back link to the email step", () => {
    state.flash = { sent: true, email: "you@example.com" };

    const markup = render();

    expect(markup).toContain('aria-label="Back to sign in"');
    expect(markup).toContain('href="/login"');
    expect(markup).not.toContain('aria-label="Back to home"');
  });
});

describe("LoginForm email error wiring", () => {
  it("ties the email error to its field with an id and aria-describedby", () => {
    state.flash = {};
    state.errors = { email: "The email field is required." };

    const markup = render();

    expect(markup).toContain('id="email-error"');
    expect(markup).toContain("The email field is required.");
    expect(markup).toMatch(
      /<input[^>]*id="email"[^>]*aria-describedby="email-error"[^>]*aria-invalid="true"/,
    );

    state.errors = {};
  });
});

describe("LoginForm native submit", () => {
  it("posts the email form natively with the csrf token and a text label", () => {
    state.flash = {};
    state.errors = {};

    const markup = render("en");

    expect(markup).toContain('action="/login"');
    expect(markup).toContain('method="post"');
    expect(markup).toContain(
      '<input type="hidden" name="_token" value="csrf-token-value"/>',
    );
    expect(markup).toMatch(/<button[^>]*aria-label="Continue"[^>]*>/);
    expect(markup).toContain('<span class="sr-only">Continue</span>');
  });

  it("renders the noscript code form with the sent email and csrf token", () => {
    state.flash = { sent: true, email: "you@example.com" };
    state.errors = {};

    const markup = render("en");

    expect(markup).toContain("<noscript>");
    expect(markup).toContain('action="/login/code"');
    expect(markup).toContain(
      '<input type="hidden" name="_token" value="csrf-token-value"/>',
    );
    expect(markup).toContain(
      '<input type="hidden" name="email" value="you@example.com"/>',
    );
    expect(markup).toContain('name="code"');
    expect(markup).toContain('inputMode="numeric"');
    expect(markup).toContain('maxLength="6"');
    expect(markup).toContain('pattern="[0-9]{6}"');
    expect(markup).toContain('for="native-sign-in-code"');
    expect(markup).toContain("Sign-in code");
    expect(markup).toMatch(/<button[^>]*type="submit"[^>]*>Sign in<\/button>/);
  });

  it("renders the French noscript code form", () => {
    state.flash = { sent: true, email: "vous@exemple.com" };
    state.errors = {};

    const markup = render("fr");

    expect(markup).toContain("Code de connexion");
    expect(markup).toMatch(
      /<button[^>]*type="submit"[^>]*>Se connecter<\/button>/,
    );
  });
});
