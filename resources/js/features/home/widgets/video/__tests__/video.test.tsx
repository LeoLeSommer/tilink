import type { AnchorHTMLAttributes } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const pageState = vi.hoisted(() => ({ premium: false }));

vi.mock("@inertiajs/react", () => ({
  Link: ({
    href,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props} />
  ),
  usePage: () => ({
    props: {
      auth: { user: null },
      mediaBaseUrl: "https://media.example",
      premium: pageState.premium,
    },
  }),
  router: { post: vi.fn(), visit: vi.fn(), reload: vi.fn() },
}));

import VideoWidget from "@/features/home/widgets/video/VideoWidget";
import Providers from "@/shared/components/Providers";

function render(
  widget: { type: "video"; uri: string; loop?: boolean; captions?: string },
  editing = false,
  premium = false,
): string {
  pageState.premium = premium;

  return renderToStaticMarkup(
    <Providers locale="en">
      <VideoWidget
        accessibilityLabel="Video"
        cardId="card-1"
        contentHeight={200}
        contentWidth={200}
        editing={editing}
        onChange={vi.fn()}
        placeholder=""
        size="2x2"
        widget={widget}
      />
    </Providers>,
  );
}

describe("VideoWidget", () => {
  it("hides native and custom controls by default", () => {
    const markup = render({
      type: "video",
      uri: "media:clip.mp4",
      loop: true,
    });

    expect(markup).toContain('loop=""');
    expect(markup).toContain('crossorigin="anonymous"');
    expect(markup).not.toContain(" controls=");
    expect(markup).toContain("Show controls");
    expect(markup).not.toContain(">Play<");
    expect(markup).not.toContain(">Pause<");
  });

  it("attaches a captions track when subtitles are provided", () => {
    const markup = render({
      type: "video",
      uri: "media:clip.mp4",
      loop: true,
      captions: "media:captions.vtt",
    });

    expect(markup).toContain('kind="captions"');
    expect(markup).toContain('src="https://media.example/captions.vtt"');
    expect(markup).toContain('label="Subtitles"');
  });

  it("renders a locked Premium overlay for free owners editing a video", () => {
    const markup = render(
      { type: "video", uri: "media:clip.mp4", loop: true },
      true,
    );

    expect(markup).toContain('href="/premium"');
    expect(markup).toContain("lucide-lock");
    expect(markup).toContain("Premium");
    expect(markup).not.toContain("<video");
  });

  it("keeps the video editable for premium owners", () => {
    const markup = render(
      { type: "video", uri: "media:clip.mp4", loop: true },
      true,
      true,
    );

    expect(markup).toContain("<video");
    expect(markup).not.toContain('href="/premium"');
    expect(markup).not.toContain("lucide-lock");
  });
});
