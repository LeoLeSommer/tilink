import { slugErrorKey, slugPreviewUrl } from "@/features/auth/helpers/slug";

describe("slugErrorKey", () => {
  it("maps known server errors to translation keys", () => {
    expect(slugErrorKey("This address is already taken.")).toBe(
      "slug.errors.taken",
    );
    expect(slugErrorKey("This address is not available.")).toBe(
      "slug.errors.unavailable",
    );
  });

  it("returns null for unknown messages", () => {
    expect(slugErrorKey("The slug field is required.")).toBeNull();
  });
});

describe("slugPreviewUrl", () => {
  it("builds the page address from the base URL and slug", () => {
    expect(slugPreviewUrl("http://localhost:8000", "my-profile")).toBe(
      "http://localhost:8000/my-profile",
    );
  });

  it("trims the slug and strips leading slashes", () => {
    expect(slugPreviewUrl("https://tilink.app/", "  /miku  ")).toBe(
      "https://tilink.app/miku",
    );
  });

  it("keeps the address usable while the slug field is empty", () => {
    expect(slugPreviewUrl("https://tilink.app", "")).toBe(
      "https://tilink.app/",
    );
  });
});
