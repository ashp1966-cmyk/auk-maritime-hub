"use client";

import { startTransition, useActionState } from "react";

export type ActionState = { error?: string; ok?: string };
type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

// Submits through a transition so that React does not clear the fields after an error.
export function ActionForm({ action, children }: { action: Action; children: React.ReactNode }) {
  const [state, dispatch, pending] = useActionState<ActionState, FormData>(action, {});

  return (
    <form
      action={dispatch}
      onSubmit={(event) => {
        event.preventDefault();
        const submitter = (event.nativeEvent as SubmitEvent).submitter;
        const data = new FormData(event.currentTarget, submitter);
        startTransition(() => dispatch(data));
      }}
    >
      <fieldset disabled={pending} className="grid gap-4 disabled:opacity-60">
        {children}
        {state.error && (
          <p role="alert" className="text-sm text-danger">
            {state.error}
          </p>
        )}
        {state.ok && (
          <p role="status" className="text-sm text-success">
            {state.ok}
          </p>
        )}
      </fieldset>
    </form>
  );
}
