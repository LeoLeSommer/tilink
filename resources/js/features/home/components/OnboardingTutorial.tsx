"use client";

import { cn } from "cn";
import { Plus, UserRound } from "lucide-react";
import { useCallback, useEffect, useReducer, useRef } from "react";
import { useTranslation } from "react-i18next";

import {
  INITIAL_ONBOARDING_STATE,
  onboardingReducer,
  trimProfileDescription,
  validateProfileName,
  type ProfileNameError,
} from "@/features/home/helpers/onboarding";
import { getProfileInitials } from "@/features/home/helpers/profile";
import ThemeProfileDecoration from "@/shared/components/theme/ThemeProfileDecoration";
import { Button } from "@/shared/components/ui/button";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/components/ui/popover";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/shared/components/ui/sheet";
import WidgetCatalogList from "./WidgetCatalogList";

const SLOT_CLASSNAME =
  "theme-slot flex aspect-square w-full cursor-pointer items-center justify-center rounded-3xl border-2 border-dashed border-primary/25 bg-primary/5 transition hover:border-primary/40 hover:bg-primary/10 active:scale-[0.98]";

const DESCRIPTION_MIN_HEIGHT = 20;
const DESCRIPTION_MAX_HEIGHT = 80;

export type OnboardingTutorialProps = {
  compact: boolean;
  leaving?: boolean;
  onSave: (name: string, description: string) => Promise<boolean>;
  onDone: () => void;
};

export default function OnboardingTutorial({
  compact,
  leaving = false,
  onSave,
  onDone,
}: OnboardingTutorialProps) {
  const [state, dispatch] = useReducer(
    onboardingReducer,
    INITIAL_ONBOARDING_STATE,
  );

  if (state.step === "done" && !leaving) {
    return null;
  }

  if (state.step === "profile" || state.step === "done") {
    const error =
      state.step === "profile" && state.touched
        ? validateProfileName(state.name)
        : null;

    return (
      <OnboardingProfileCard
        description={state.description}
        disabled={leaving || error !== null || state.submitting}
        error={error}
        name={state.name}
        onChange={(name) => dispatch({ type: "setName", name })}
        onConfirm={() => {
          if (leaving) {
            return;
          }

          if (validateProfileName(state.name) !== null) {
            dispatch({ type: "submitStart" });
            return;
          }

          dispatch({ type: "submitStart" });
          void onSave(
            state.name.trim(),
            trimProfileDescription(state.description),
          ).then((saved) => {
            if (saved) {
              dispatch({ type: "completed" });
              onDone();
            } else {
              dispatch({ type: "submitFailure" });
            }
          });
        }}
        onDescriptionChange={(description) =>
          dispatch({ type: "setDescription", description })
        }
        saveError={state.saveError}
        submitting={state.submitting}
      />
    );
  }

  return (
    <OnboardingAddSlot
      compact={compact}
      onOpenChange={(open) =>
        dispatch({ type: open ? "openMenu" : "closeMenu" })
      }
      onSelectProfile={() => dispatch({ type: "selectProfile" })}
      open={state.menuOpen}
    />
  );
}

export function OnboardingProfileEntry({ onSelect }: { onSelect: () => void }) {
  const { t } = useTranslation();

  return (
    <button
      className="flex w-full items-center gap-3 rounded-xl p-3 text-left transition hover:bg-accent"
      data-onboarding-entry="profile"
      onClick={onSelect}
      type="button"
    >
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface text-surface-foreground">
        <UserRound aria-hidden size={20} strokeWidth={1.8} />
      </span>
      <span className="flex flex-1 flex-col">
        <span className="text-sm font-semibold text-foreground">
          {t("home.onboarding.profileLabel")}
        </span>
        <span className="text-xs text-muted-foreground">
          {t("home.onboarding.profileHint")}
        </span>
      </span>
    </button>
  );
}

export function OnboardingMenuEntries({
  onSelectProfile,
}: {
  onSelectProfile: () => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <OnboardingProfileEntry onSelect={onSelectProfile} />
      <WidgetCatalogList disabled onSelect={() => undefined} />
    </div>
  );
}

type OnboardingAddSlotProps = {
  compact: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelectProfile: () => void;
};

function OnboardingAddSlot({
  compact,
  open,
  onOpenChange,
  onSelectProfile,
}: OnboardingAddSlotProps) {
  const { t } = useTranslation();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const restoreTriggerFocus = () => {
    if (typeof window === "undefined") {
      return;
    }

    window.requestAnimationFrame(() => triggerRef.current?.focus());
  };
  const handleOpenChange = (nextOpen: boolean) => {
    onOpenChange(nextOpen);

    if (!nextOpen) {
      restoreTriggerFocus();
    }
  };
  const slotFace = (
    <span className="theme-slot-face flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary">
      <Plus className="size-8" strokeWidth={1.5} />
    </span>
  );
  const entries = <OnboardingMenuEntries onSelectProfile={onSelectProfile} />;
  const tooltip = !open ? (
    <span
      className="pointer-events-none absolute top-full left-1/2 z-40 mt-4 flex w-max max-w-[min(16rem,80vw)] -translate-x-1/2 items-center rounded-lg bg-primary px-3 py-2 text-center text-xs font-medium text-primary-foreground shadow-md"
      id="onboarding-widget-tooltip"
      role="tooltip"
    >
      <span
        aria-hidden="true"
        className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rotate-45 bg-primary"
      />
      {t("home.onboarding.tooltip")}
    </span>
  ) : null;

  return (
    <div className="relative w-full" data-onboarding="add-widget">
      {compact ? (
        <>
          <button
            aria-describedby={tooltip ? "onboarding-widget-tooltip" : undefined}
            aria-label={t("home.widgets.common.addWidget")}
            className={SLOT_CLASSNAME}
            onClick={() => onOpenChange(true)}
            ref={triggerRef}
            type="button"
          >
            {slotFace}
          </button>
          {tooltip}
          <Sheet open={open} onOpenChange={handleOpenChange}>
            <SheetContent
              className="max-h-[90dvh] overflow-y-auto px-5 pb-8 pt-4"
              showCloseButton={false}
              side="bottom"
            >
              <SheetHeader>
                <SheetTitle>{t("home.widgets.common.addWidget")}</SheetTitle>
              </SheetHeader>
              <SheetClose render={<button className="sr-only" type="button" />}>
                {t("home.widgets.common.addWidgetClose")}
              </SheetClose>
              {entries}
            </SheetContent>
          </Sheet>
        </>
      ) : (
        <Popover modal="trap-focus" open={open} onOpenChange={handleOpenChange}>
          <PopoverTrigger
            render={
              <button
                aria-describedby={
                  tooltip ? "onboarding-widget-tooltip" : undefined
                }
                aria-expanded={open}
                aria-label={t("home.widgets.common.addWidget")}
                className={SLOT_CLASSNAME}
                ref={triggerRef}
                type="button"
              >
                {slotFace}
              </button>
            }
          />
          {tooltip}
          <PopoverContent align="start" className="w-80 p-2">
            <PopoverClose render={<button className="sr-only" type="button" />}>
              {t("home.widgets.common.addWidgetClose")}
            </PopoverClose>
            {entries}
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}

export type OnboardingProfileCardProps = {
  name: string;
  description: string;
  error: ProfileNameError | null;
  saveError: boolean;
  submitting: boolean;
  disabled: boolean;
  onChange: (name: string) => void;
  onDescriptionChange: (description: string) => void;
  onConfirm: () => void;
};

export function OnboardingProfileCard({
  name,
  description,
  error,
  saveError,
  submitting,
  disabled,
  onChange,
  onDescriptionChange,
  onConfirm,
}: OnboardingProfileCardProps) {
  const { t } = useTranslation();
  const inputRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const errorMessage =
    error === "required"
      ? t("home.onboarding.nameRequired")
      : error === "tooLong"
        ? t("home.onboarding.nameTooLong")
        : null;
  const showNameHint = name.trim().length === 0 && !submitting;
  const initials = getProfileInitials(name);
  const describedBy = [
    showNameHint ? "onboarding-name-tooltip" : null,
    errorMessage ? "onboarding-name-error" : null,
  ]
    .filter(Boolean)
    .join(" ");

  const resizeDescription = useCallback(() => {
    const element = descriptionRef.current;

    if (!element) {
      return;
    }

    element.style.height = "auto";
    element.style.height = `${Math.min(
      Math.max(element.scrollHeight, DESCRIPTION_MIN_HEIGHT),
      DESCRIPTION_MAX_HEIGHT,
    )}px`;
  }, []);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    resizeDescription();
  }, [description, resizeDescription]);

  useEffect(() => {
    if (errorMessage !== null || saveError) {
      inputRef.current?.focus();
    }
  }, [errorMessage, saveError]);

  return (
    <div className="relative w-full" data-onboarding="profile-card">
      <p className="sr-only" role="status">
        {t("home.onboarding.profileStep")}
      </p>
      <div className="theme-profile aspect-square w-full rounded-3xl bg-card shadow-md">
        <div className="theme-profile-surface relative flex h-full w-full flex-col overflow-hidden rounded-3xl bg-surface">
          <ThemeProfileDecoration />
          {showNameHint ? (
            <div
              aria-hidden="true"
              className="pointer-events-auto absolute inset-0 z-10 rounded-3xl bg-background/70 backdrop-blur-[2px]"
              data-onboarding="profile-overlay"
            />
          ) : null}
          <form
            aria-busy={submitting}
            className={cn(
              "relative flex flex-1 flex-col items-center justify-center gap-5 px-6",
              (errorMessage !== null || saveError) && "pb-11",
            )}
            onSubmit={(event) => {
              event.preventDefault();
              onConfirm();
            }}
          >
            <div className="theme-avatar relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-card bg-primary shadow-md">
              {initials !== "" ? (
                <span className="text-3xl font-bold text-primary-foreground">
                  {initials}
                </span>
              ) : (
                <UserRound
                  className="size-11 text-primary-foreground"
                  strokeWidth={1.8}
                />
              )}
            </div>
            <div className="relative z-20 flex w-full flex-col items-center gap-2">
              {showNameHint ? (
                <span
                  className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-3 flex w-max max-w-[min(16rem,80vw)] -translate-x-1/2 items-center rounded-lg bg-primary px-3 py-2 text-center text-xs font-medium text-primary-foreground shadow-md"
                  id="onboarding-name-tooltip"
                  role="tooltip"
                >
                  <span
                    aria-hidden="true"
                    className="absolute top-full left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-primary"
                  />
                  {t("home.onboarding.nameTooltip")}
                </span>
              ) : null}
              <input
                aria-describedby={describedBy || undefined}
                aria-invalid={error !== null}
                aria-label={t("home.onboarding.nameLabel")}
                className="w-full rounded-md bg-transparent p-0 text-center text-xl font-bold text-foreground placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                id="onboarding-name"
                onChange={(event) => onChange(event.target.value)}
                placeholder={t("home.onboarding.namePlaceholder")}
                ref={inputRef}
                type="text"
                value={name}
              />
              <span className="h-1 w-8 rounded-full bg-primary/30" />
              <textarea
                aria-label={t("home.profileDescriptionLabel")}
                className="w-full resize-none overflow-y-auto rounded-md bg-transparent p-0 text-center text-sm leading-5 text-muted-foreground placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                onChange={(event) => onDescriptionChange(event.target.value)}
                placeholder={t("home.profileDescriptionPlaceholder")}
                ref={descriptionRef}
                rows={1}
                style={{
                  minHeight: DESCRIPTION_MIN_HEIGHT,
                  maxHeight: DESCRIPTION_MAX_HEIGHT,
                }}
                value={description}
              />
              {errorMessage ? (
                <p
                  className="text-center text-xs text-destructive"
                  id="onboarding-name-error"
                  role="alert"
                >
                  {errorMessage}
                </p>
              ) : null}
              {saveError ? (
                <p
                  className="text-center text-xs text-destructive"
                  role="alert"
                >
                  {t("home.onboarding.saveError")}
                </p>
              ) : null}
            </div>
            <Button
              className="absolute bottom-4 left-1/2 -translate-x-1/2"
              disabled={disabled}
              size="sm"
              type="submit"
            >
              {t("home.onboarding.confirm")}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
