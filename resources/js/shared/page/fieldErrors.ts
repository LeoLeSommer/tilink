export type FieldErrorKind = "invalidUrl" | "tooLong" | "required" | "invalid";

export type FieldErrors = Record<string, FieldErrorKind>;

const ERROR_PATTERN = /^([A-Za-z0-9_.-]+):\s*(.+)$/;

export function parseFieldErrors(errors: readonly string[]): FieldErrors {
  const fieldErrors: FieldErrors = {};

  for (const error of errors) {
    const match = ERROR_PATTERN.exec(error.trim());

    if (!match) {
      continue;
    }

    fieldErrors[match[1]] = classifyReason(match[2]);
  }

  return fieldErrors;
}

function classifyReason(reason: string): FieldErrorKind {
  if (/URL|URI/i.test(reason)) {
    return "invalidUrl";
  }

  if (/too long|too large/i.test(reason)) {
    return "tooLong";
  }

  if (/required/i.test(reason)) {
    return "required";
  }

  return "invalid";
}
