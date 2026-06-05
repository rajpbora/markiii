"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { getBrowserSupabase } from "@/lib/db/supabaseBrowser";
import { V2AuthShell } from "./V2AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { cn } from "@/lib/utils";

const ROLES = [
  "Validation Lead",
  "Validation Engineer",
  "Quality Assurance",
  "Qualification Engineer",
  "SME",
  "Manufacturing Science",
] as const;

export function V2SignUpForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<string>(ROLES[0]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    const { data, error: signUpError } = await getBrowserSupabase().auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName, role } },
    });
    setBusy(false);
    if (signUpError) {
      setError(signUpError.message);
      return;
    }
    if (data.session) {
      router.replace("/v2/dashboard");
      router.refresh();
      return;
    }
    setInfo("Check your email to confirm your account, then sign in.");
  }

  return (
    <V2AuthShell footer="By creating an account you agree to the controlled-use & data-integrity policy.">
      <h1 className="text-[19px] font-semibold text-ink">Create your account</h1>
      <p className="ui-body mt-1.5 text-ink-secondary">
        Join your organization&apos;s qualification workspace.
      </p>

      <form onSubmit={onSubmit} className="mt-[22px] flex flex-col gap-[15px]">
        <div>
          <label htmlFor="v2-full-name" className="ui-label mb-1.5 block text-ink-secondary">
            Full name
          </label>
          <Input
            id="v2-full-name"
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            className="h-[38px]"
            aria-invalid={error ? true : undefined}
          />
        </div>

        <div>
          <label htmlFor="v2-signup-email" className="ui-label mb-1.5 block text-ink-secondary">
            Work email
          </label>
          <Input
            id="v2-signup-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="h-[38px]"
            placeholder="you@company.com"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "v2-signup-error" : info ? "v2-signup-info" : undefined}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="v2-role" className="ui-label mb-1.5 block text-ink-secondary">
              Role
            </label>
            <div className="relative">
              <select
                id="v2-role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className={cn(
                  "flex h-[38px] w-full appearance-none rounded-sm border border-line-strong bg-surface py-0 pl-3 pr-8 text-[14px] text-ink",
                  "focus-visible:border-primary focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_var(--primary-ring)]",
                )}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 top-1/2 size-[15px] -translate-y-1/2 text-ink-muted"
                strokeWidth={1.8}
                aria-hidden
              />
            </div>
          </div>

          <div>
            <label htmlFor="v2-signup-password" className="ui-label mb-1.5 block text-ink-secondary">
              Password
            </label>
            <PasswordInput
              id="v2-signup-password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="h-[38px]"
              aria-invalid={error ? true : undefined}
            />
          </div>
        </div>

        {error && (
          <p id="v2-signup-error" role="alert" className="ui-body text-return-fg">
            {error}
          </p>
        )}
        {info && (
          <p id="v2-signup-info" role="status" className="ui-body text-signed-fg">
            {info}
          </p>
        )}

        <Button type="submit" variant="primary" className="mt-1 w-full" disabled={busy}>
          {busy ? "Creating…" : "Create account"}
        </Button>
      </form>

      <p className="mt-[18px] flex items-center justify-center gap-1.5 text-[13px]">
        <span className="text-ink-secondary">Already have an account?</span>
        <Link
          href="/v2/login"
          className="font-semibold text-primary hover:text-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          Sign in
        </Link>
      </p>
    </V2AuthShell>
  );
}
