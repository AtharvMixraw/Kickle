"use client";

import { authClient } from "@/lib/auth-client";
import MagicLinkForm from "./MagicLinkForm";

interface SignInPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  score: number;
  callbackURL?: string;
}

export default function SignInPromptModal({
  isOpen,
  onClose,
  score,
  callbackURL = "/leaderboard",
}: SignInPromptModalProps) {
  const handleGoogleSignIn = async () => {
    await authClient.signIn.social({ provider: "google", callbackURL });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4">
      <div className="bg-background border-2 border-primary p-8 w-full max-w-md hard-shadow-white">
        <div className="text-center mb-6">
          <h2 className="text-3xl font-extrabold text-primary mb-3">
            Awesome Score!
          </h2>
          <div className="text-5xl font-bold text-white mb-2">
            {score} pts
          </div>
          <p className="text-on-background text-sm leading-relaxed">
            Sign in to see your score on the leaderboard and track your progress!
          </p>
        </div>

        <MagicLinkForm callbackURL={callbackURL} onGoogleSignIn={handleGoogleSignIn} onClose={onClose} />
        <button onClick={onClose} className="mt-3 w-full border-2 border-outline text-on-background font-bold py-3 px-4 uppercase tracking-wider hover:border-primary hover:text-primary transition-all">Skip for Now</button>

        <p className="text-xs text-outline mt-4 text-center">
          You can always sign in later from the navbar to see the leaderboard.
        </p>
      </div>
    </div>
  );
}
