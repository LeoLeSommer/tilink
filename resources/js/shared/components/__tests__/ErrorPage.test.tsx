import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import ErrorPage from "@/pages/Error";

describe("Error page", () => {
  it("renders a single heading and a link back to the home page", () => {
    const markup = renderToStaticMarkup(
      <ErrorPage error={{ status: 404, message: "Not Found" }} />,
    );

    expect(markup.match(/<h1\b/g) ?? []).toHaveLength(1);
    expect(markup).toContain("Page not found");
    expect(markup).toContain('href="/"');
    expect(markup).toContain("Back to home");
    expect(markup).toContain("focus-visible:ring-3");
  });

  it("localizes the heading and back link for French visitors", () => {
    const markup = renderToStaticMarkup(
      <ErrorPage error={{ status: 404, message: "Not Found" }} locale="fr" />,
    );

    expect(markup).toContain("Page introuvable");
    expect(markup).toContain("Retour à l&#x27;accueil");
  });

  it("keeps the server message for other statuses", () => {
    const markup = renderToStaticMarkup(
      <ErrorPage error={{ status: 500, message: "Server Error" }} />,
    );

    expect(markup).toContain(">500<");
    expect(markup).toContain("Server Error");
    expect(markup.match(/<h1\b/g) ?? []).toHaveLength(1);
  });

  it("localizes the suspended page status as 451", () => {
    const en = renderToStaticMarkup(
      <ErrorPage
        error={{ status: 451, message: "Unavailable For Legal Reasons" }}
      />,
    );
    const fr = renderToStaticMarkup(
      <ErrorPage
        error={{ status: 451, message: "Unavailable For Legal Reasons" }}
        locale="fr"
      />,
    );

    expect(en).toContain(">451<");
    expect(en).toContain("Page unavailable");
    expect(en).not.toContain("Unavailable For Legal Reasons");
    expect(fr).toContain("Page indisponible");
  });
});
