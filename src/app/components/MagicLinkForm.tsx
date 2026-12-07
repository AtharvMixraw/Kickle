"use client";

import { FormEvent, useState } from "react";
import { authClient } from "@/lib/auth-client";

interface MagicLinkFormProps {
  callbackURL: string;
  onGoogleSignIn: () => void;
  onClose?: () => void;
}

export default function MagicLinkForm({ callbackURL, onGoogleSignIn, onClose }: MagicLinkFormProps) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const result = await authClient.signIn.magicLink({ email, callbackURL });
    if (result.error) setError(result.error.message || "Could not send the sign-in link.");
    else setSent(true);
    setLoading(false);
  };

  if (sent) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-primary font-bold">Check your inbox</p>
        <p className="text-sm text-on-background/70">We sent a sign-in link to {email}. It expires in 10 minutes.</p>
        <button type="button" onClick={() => setSent(false)} className="text-sm text-primary underline">Use a different email</button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-3">
        <label className="block text-left text-xs font-bold uppercase tracking-wider" htmlFor="magic-link-email">Email address</label>
        <input id="magic-link-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="w-full border-2 border-outline bg-surface-container px-4 py-3 text-white outline-none focus:border-primary" />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button type="submit" disabled={loading} className="w-full bg-primary text-black font-bold py-3 px-4 uppercase tracking-wider disabled:opacity-50">
          {loading ? "Sending link..." : "Email me a sign-in link"}
        </button>
      </form>
      <div className="flex items-center gap-3 text-xs text-outline"><span className="h-px flex-1 bg-outline/40" />OR<span className="h-px flex-1 bg-outline/40" /></div>
      <button type="button" onClick={onGoogleSignIn} className="w-full border-2 border-outline text-on-background font-bold py-3 px-4 uppercase tracking-wider hover:border-primary hover:text-primary">Continue with Google</button>
      {onClose && <button type="button" onClick={onClose} className="w-full text-sm text-outline">Cancel</button>}
    </div>
  );
}
