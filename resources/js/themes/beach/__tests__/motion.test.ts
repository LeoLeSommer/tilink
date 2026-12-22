import {
  PREFERS_REDUCED_MOTION_QUERY,
  prefersReducedMotion,
  shouldAnimate,
  shouldReduceMotion,
} from "@/themes/beach/motion";

describe("beach motion", () => {
  it("turns the animation loop off for reduced motion or a hidden tab", () => {
    expect(shouldAnimate(false, false)).toBe(true);
    expect(shouldAnimate(true, false)).toBe(false);
    expect(shouldAnimate(false, true)).toBe(false);
    expect(shouldAnimate(true, true)).toBe(false);
  });

  it("combines the in-app reduced motion preference with the system one", () => {
    expect(shouldReduceMotion(false, false)).toBe(false);
    expect(shouldReduceMotion(true, false)).toBe(true);
    expect(shouldReduceMotion(false, true)).toBe(true);
    expect(shouldReduceMotion(true, true)).toBe(true);
  });

  it("queries the reduced motion media feature", () => {
    expect(
      prefersReducedMotion((query) => {
        expect(query).toBe(PREFERS_REDUCED_MOTION_QUERY);

        return true;
      }),
    ).toBe(true);
    expect(prefersReducedMotion(() => false)).toBe(false);
    expect(prefersReducedMotion()).toBe(false);
  });
});
