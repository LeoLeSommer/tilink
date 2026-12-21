import {
  EMPTY_PROFILE,
  getProfileInitials,
  trimProfileText,
} from "@/features/home/helpers/profile";

describe("getProfileInitials", () => {
  it("returns an empty string for a blank or whitespace name", () => {
    expect(getProfileInitials("")).toBe("");
    expect(getProfileInitials("   ")).toBe("");
  });

  it("returns up to two characters for a single word", () => {
    expect(getProfileInitials("Élise")).toBe("ÉL");
    expect(getProfileInitials("A")).toBe("A");
  });

  it("returns the first and last initials for a multi-word name with extra spaces", () => {
    expect(getProfileInitials("  Élise   Marie  Dupont ")).toBe("ÉD");
  });

  it("does not split emoji surrogate pairs", () => {
    expect(getProfileInitials("😀😀😀")).toBe("😀😀");
    expect(getProfileInitials("🦊 Élise")).toBe("🦊É");
  });
});

describe("trimProfileText", () => {
  it("trims trailing whitespace on the name and description", () => {
    expect(
      trimProfileText({
        ...EMPTY_PROFILE,
        name: "Miku ",
        description: "Bonjour\n\n",
      }),
    ).toEqual({ name: "Miku", description: "Bonjour" });
  });

  it("keeps the avatar untouched", () => {
    const avatar = {
      uri: "file:///avatar.jpg",
      scale: 1,
      offsetX: 0,
      offsetY: 0,
    };
    const profile = { ...EMPTY_PROFILE, name: "Miku ", avatar };

    expect(trimProfileText(profile)).toEqual({
      ...profile,
      name: "Miku",
    });
  });

  it("returns the same object when nothing needs trimming", () => {
    const profile = { ...EMPTY_PROFILE, name: "Miku", description: "Bonjour" };

    expect(trimProfileText(profile)).toBe(profile);
  });
});
