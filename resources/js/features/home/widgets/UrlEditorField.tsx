"use client";

import { Check, Loader2 } from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";

export type UrlEditorFieldProps = {
  value: string;
  onChange: (value: string) => void;
  onValidate: () => void;
  label: string;
  placeholder: string;
  validateLabel: string;
  invalid?: boolean;
  busy?: boolean;
  inputType?: "url" | "text";
};

export default function UrlEditorField({
  value,
  onChange,
  onValidate,
  label,
  placeholder,
  validateLabel,
  invalid = false,
  busy = false,
  inputType = "url",
}: UrlEditorFieldProps) {
  return (
    <div className="flex flex-1 items-center gap-2">
      <Input
        aria-invalid={invalid ? true : undefined}
        aria-label={label}
        autoCapitalize="off"
        autoCorrect="off"
        autoFocus
        className={`h-8 flex-1 border-0 bg-transparent px-0 text-xs shadow-none focus-visible:ring-2 focus-visible:ring-ring ${
          invalid ? "text-destructive" : ""
        }`}
        disabled={busy}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onValidate();
          }
        }}
        placeholder={placeholder}
        spellCheck={false}
        type={inputType}
        value={value}
      />

      <Button
        aria-label={validateLabel}
        disabled={busy}
        onClick={onValidate}
        size="icon-sm"
        type="button"
      >
        {busy ? <Loader2 className="motion-safe:animate-spin" /> : <Check />}
      </Button>
    </div>
  );
}
