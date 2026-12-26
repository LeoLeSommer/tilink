import { profileDocumentTitle } from "@/shared/page/documentTitle";

describe("profileDocumentTitle", () => {
  it("formats the saved profile name with the app suffix", () => {
    expect(profileDocumentTitle("A11y Audit")).toBe("A11y Audit · Tilink");
    expect(profileDocumentTitle("  Léa  ")).toBe("Léa · Tilink");
  });

  it("falls back to the bare app title when the name is empty", () => {
    expect(profileDocumentTitle("")).toBe("Tilink");
    expect(profileDocumentTitle("   ")).toBe("Tilink");
  });
});
