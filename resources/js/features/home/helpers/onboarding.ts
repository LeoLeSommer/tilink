export const PROFILE_NAME_MAX_LENGTH = 200;

export type ProfileNameError = "required" | "tooLong";

export type OnboardingStep = "slot" | "profile" | "done";

export type OnboardingState = {
  step: OnboardingStep;
  menuOpen: boolean;
  name: string;
  description: string;
  touched: boolean;
  submitting: boolean;
  saveError: boolean;
};

export const INITIAL_ONBOARDING_STATE: OnboardingState = {
  step: "slot",
  menuOpen: false,
  name: "",
  description: "",
  touched: false,
  submitting: false,
  saveError: false,
};

export type OnboardingAction =
  | { type: "openMenu" }
  | { type: "closeMenu" }
  | { type: "selectProfile" }
  | { type: "setName"; name: string }
  | { type: "setDescription"; description: string }
  | { type: "submitStart" }
  | { type: "submitFailure" }
  | { type: "completed" };

export function trimProfileDescription(description: string): string {
  return description.replace(/\s+$/, "");
}

export function validateProfileName(name: string): ProfileNameError | null {
  const trimmed = name.trim();

  if (trimmed.length === 0) {
    return "required";
  }

  if (Array.from(trimmed).length > PROFILE_NAME_MAX_LENGTH) {
    return "tooLong";
  }

  return null;
}

export function canConfirmProfileName(name: string): boolean {
  return validateProfileName(name) === null;
}

export function onboardingReducer(
  state: OnboardingState,
  action: OnboardingAction,
): OnboardingState {
  switch (action.type) {
    case "openMenu":
      if (state.step !== "slot" || state.menuOpen) {
        return state;
      }

      return { ...state, menuOpen: true };
    case "closeMenu":
      if (!state.menuOpen) {
        return state;
      }

      return { ...state, menuOpen: false };
    case "selectProfile":
      if (state.step !== "slot") {
        return state;
      }

      return {
        ...state,
        step: "profile",
        menuOpen: false,
        description: "",
        touched: false,
        saveError: false,
      };
    case "setName":
      if (state.step !== "profile") {
        return state;
      }

      return {
        ...state,
        name: action.name,
        touched: true,
        saveError: false,
      };
    case "setDescription":
      if (state.step !== "profile") {
        return state;
      }

      return {
        ...state,
        description: action.description,
        saveError: false,
      };
    case "submitStart":
      if (state.step !== "profile") {
        return state;
      }

      if (state.submitting || validateProfileName(state.name) !== null) {
        return { ...state, touched: true };
      }

      return { ...state, touched: true, submitting: true, saveError: false };
    case "submitFailure":
      if (state.step !== "profile") {
        return state;
      }

      return { ...state, submitting: false, saveError: true };
    case "completed":
      return {
        ...state,
        step: "done",
        menuOpen: false,
        submitting: false,
        saveError: false,
      };
  }
}
