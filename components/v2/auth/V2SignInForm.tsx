"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail } from "lucide-react";
import { getBrowserSupabase } from "@/lib/db/supabaseBrowser";
import { V2AuthShell } from "./V2AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

export function V2SignInForm() {
  return (
    <Suspense fallback={<V2SignInFallback />}>
      <V2SignInFormInner />
    </Suspense>
  );
}

function V2SignInFallback() {
  return (
    <V2AuthShell footer="Single-org workspace · 21 CFR Part 11 e-signatures · audit-logged access">
      <h1 className="text-[19px] font-semibold text-ink">Sign in</h1>
      <p className="ui-body mt-1.5 text-ink-secondary">Loading…</p>
    </V2AuthShell>
  );
}

function V2SignInFormInner() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/v2/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [forgotNote, setForgotNote] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: signInError } = await getBrowserSupabase().auth.signInWithPassword({
      email,
      password,
    });
    setBusy(false);
    if (signInError) {
      setError(signInError.message);
      return;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <V2AuthShell footer="Single-org workspace · 21 CFR Part 11 e-signatures · audit-logged access">
      <h1 className="text-[19px] font-semibold text-ink">Sign in</h1>
      <p className="ui-body mt-1.5 text-ink-secondary">
        Access your equipment qualification workspace.
      </p>

      <form onSubmit={onSubmit} className="mt-[22px] flex flex-col gap-4">
        <div>
          <label htmlFor="v2-email" className="ui-label mb-1.5 block text-ink-secondary">
            Work email
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
              strokeWidth={1.6}
              aria-hidden
            />
            <Input
              id="v2-email"
              type="email"
              autoComplete="email"
              inputMode="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="h-[38px] pl-9"
              placeholder="you@company.com"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "v2-signin-error" : undefined}
            />
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="v2-password" className="ui-label text-ink-secondary">
              Password
            </label>
            <button
              type="button"
              className="text-[11.5px] font-semibold text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              onClick={() => setForgotNote(true)}
            >
              Forgot?
            </button>
          </div>
          <PasswordInput
            id="v2-password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="h-[38px]"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "v2-signin-error" : undefined}
          />
        </div>

        {forgotNote && (
          <p role="status" className="ui-body text-ink-secondary">
            Password reset is managed by your org admin in this workspace.
          </p>
        )}

        {error && (
          <p id="v2-signin-error" role="alert" className="ui-body text-return-fg">
            {error}
          </p>
        )}

        <Button type="submit" variant="primary" className="w-full" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-hairline" aria-hidden />
        <span className="text-[11.5px] text-ink-muted">new to QualForge?</span>
        <div className="h-px flex-1 bg-hairline" aria-hidden />
      </div>

      <Button variant="secondary" className="w-full" asChild>
        <Link href="/v2/signup">Create an account</Link>
      </Button>
    </V2AuthShell>
  );
}
