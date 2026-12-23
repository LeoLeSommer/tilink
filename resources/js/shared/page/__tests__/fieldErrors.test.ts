import { describe, expect, it } from "vitest";

import { parseFieldErrors } from "@/shared/page/fieldErrors";

describe("parseFieldErrors", () => {
  it("maps widget field paths to their error kind", () => {
    expect(
      parseFieldErrors([
        "widgets.card-10.url: must be an http(s) URL",
        "widgets.card-3.label: too long",
        "widgets.card-4.image.uri: required",
      ]),
    ).toEqual({
      "widgets.card-10.url": "invalidUrl",
      "widgets.card-3.label": "tooLong",
      "widgets.card-4.image.uri": "required",
    });
  });

  it("maps profile and layout errors and ignores free-form messages", () => {
    expect(
      parseFieldErrors([
        "profile.name: too long",
        "profile.description: too long",
        "document: too large",
      ]),
    ).toEqual({
      "profile.name": "tooLong",
      "profile.description": "tooLong",
      document: "tooLong",
    });
  });

  it("returns an empty map for messages without a field path", () => {
    expect(
      parseFieldErrors(["Saving the page failed with status 500"]),
    ).toEqual({});
  });
});
