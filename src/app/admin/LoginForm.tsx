"use client";

import { useActionState } from "react";
import { login } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form
      action={action}
      className="mx-auto max-w-sm rounded-[1.75rem] border border-caramel/40 bg-pearl p-6 shadow-[0_24px_50px_-30px_rgba(16,27,66,0.6)]"
    >
      <h1 className="text-center font-display text-3xl font-semibold text-navy">Sign in</h1>
      <p className="mt-1 text-center text-sm text-navy/60">Enter the dashboard password.</p>
      <label htmlFor="password" className="mb-2 mt-6 block text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-navy/70">
        Password
      </label>
      <input id="password" name="password" type="password" autoComplete="current-password" className="field" required />
      {state?.error && <p className="mt-2 text-sm text-burgundy">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="btn-gold mt-6 w-full rounded-full px-6 py-3.5 text-[0.75rem] font-semibold uppercase tracking-[0.25em] disabled:opacity-70"
      >
        {pending ? "Checking…" : "Enter"}
      </button>
    </form>
  );
}
