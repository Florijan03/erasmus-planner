import { startTransition, type FormEvent } from "react";

// A form's action that, when the call itself fails (the connection, the
// server, a sign-in that has run out), hands the form an error to show
// instead of throwing: the form stays, with what was typed. Next.js's own
// redirects and "not found" pass through as they are.
export function keepOnFailure<S, P>(action: (state: S, payload: P) => Promise<S>, failed: S) {
  return async (state: S, payload: P): Promise<S> => {
    try {
      return await action(state, payload);
    } catch (error) {
      if (isNavigation(error)) throw error;
      return failed;
    }
  };
}

function isNavigation(error: unknown): boolean {
  const digest = typeof error === "object" && error !== null && "digest" in error ? error.digest : undefined;
  return typeof digest === "string" && /^NEXT_(REDIRECT|HTTP_ERROR_FALLBACK|NOT_FOUND)/.test(digest);
}

// Sends a form to its action without React's reset of the form afterwards,
// which would blank what is shown (the chosen Category, after a failure the
// name and amount too) while the screen still holds it. For forms whose
// fields keep their own state.
export function sendKeeping(dispatch: (data: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => dispatch(data));
  };
}
