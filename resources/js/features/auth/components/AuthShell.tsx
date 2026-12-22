"use client";

import { Link } from "@inertiajs/react";
import { cn } from "cn";
import { ArrowLeft } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

import { splitTitleForWriting } from "@/features/auth/helpers/titleWrite";
import SkipLink from "@/shared/components/SkipLink";
import { buttonVariants } from "@/shared/components/ui/button";

export type AuthShellProps = {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  backHref?: string;
  backLabel?: string;
};

export default function AuthShell({
  title,
  description,
  children,
  className,
  backHref,
  backLabel,
}: AuthShellProps) {
  const writing = splitTitleForWriting(title);
  const style = {
    "--auth-title-end": `${writing.endMs}ms`,
  } as CSSProperties;

  return (
    <>
      <SkipLink />
      <main
        className={cn(
          "relative z-10 flex min-h-dvh items-center justify-center px-5 py-16 text-foreground",
          className,
        )}
        id="main-content"
        style={style}
      >
        {backHref ? (
          <Link
            aria-label={backLabel}
            className={cn(
              buttonVariants({ variant: "ghost", size: "icon" }),
              "auth-back absolute top-5 left-5 size-11 rounded-full",
            )}
            href={backHref}
          >
            <ArrowLeft aria-hidden="true" />
          </Link>
        ) : null}
        <div className="flex w-full max-w-lg flex-col items-center gap-10">
          <header className="flex max-w-md flex-col items-center gap-3 text-center">
            <h1 className="font-script auth-title-writing text-balance text-[clamp(2.5rem,8vw,3.75rem)] leading-[1.06]">
              <span className="sr-only">{title}</span>
              <span aria-hidden="true">
                {writing.words
                  .map((word, wordIndex) => (
                    <span
                      key={wordIndex}
                      className="inline-block whitespace-nowrap"
                    >
                      {word.chars.map((char, charIndex) => (
                        <span
                          key={charIndex}
                          className="auth-title-char"
                          style={
                            {
                              "--auth-char-delay": char.delayMs,
                              "--auth-ink": char.ink,
                            } as CSSProperties
                          }
                        >
                          {char.char}
                        </span>
                      ))}
                    </span>
                  ))
                  .flatMap((node, wordIndex, nodes) =>
                    wordIndex < nodes.length - 1 ? [node, " "] : [node],
                  )}
              </span>
            </h1>
            {description ? (
              <p className="auth-reveal auth-reveal-description max-w-sm text-pretty text-[15px] leading-relaxed text-muted-foreground">
                {description}
              </p>
            ) : null}
          </header>
          <div className="flex w-full max-w-sm flex-col">{children}</div>
        </div>
      </main>
    </>
  );
}
