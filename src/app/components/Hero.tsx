"use client";

import Navbar from './Navbar';
import { authClient } from "@/lib/auth-client";
import Link from "next/link";
import Image from "next/image";
import mainPageBackground from "../../../assets/main_page_bg.png";

export default function Hero() {
  const { data: session } = authClient.useSession();

  const handleGoogleSignIn = async () => {
    await authClient.signIn.social({
      provider: "google",
      callbackURL: "/",
    });
  };

  return (
    <section className="relative border-b-2 border-surface-container-highest">
      <Navbar />

      <div className="mx-auto max-w-[92rem] px-3 pt-3 pb-8 sm:px-6 sm:pt-8 sm:pb-24 lg:px-8">
        <div className="relative isolate grid min-h-[600px] overflow-hidden border-2 border-surface-container-highest sm:min-h-[660px] lg:grid-cols-12">
          <Image
            src={mainPageBackground}
            alt=""
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 92vw"
            className="-z-20 object-cover object-[72%_center] opacity-80 sm:object-[66%_center]"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-background via-background/90 to-background/20" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-transparent to-background/25" />

          <div className="relative z-10 flex min-w-0 w-full flex-col justify-center p-5 sm:p-12 lg:col-span-12">
            <div className="inline-flex items-center gap-2 text-primary text-[11px] sm:text-xs font-bold uppercase tracking-[0.16em] sm:tracking-[0.2em] mb-5 sm:mb-6">
              <span className="w-3 h-3 bg-primary" />
              Live Challenge
            </div>

            <h1 className="max-w-[10ch] text-[2.65rem] leading-[0.92] tracking-[-0.055em] sm:max-w-full sm:text-6xl lg:text-7xl xl:text-8xl font-extrabold mb-6 sm:mb-8">
              Test Your <br />
              <span className="text-primary">Football</span> <br />
              Knowledge
            </h1>

            <p className="min-w-0 max-w-xl text-sm leading-snug text-on-background/75 sm:text-xl sm:leading-tight mb-7 sm:mb-10 font-medium uppercase">
              Solve the 3x3 grid. Beat the clock. Top the leaderboard. Join thousands of fans in the ultimate daily trivia game.
            </p>

            <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:gap-6">
              {session?.user ? (
                <>
                  <Link
                    href="/dashboard"
                    className="min-h-14 w-full px-5 text-sm sm:h-16 sm:w-auto sm:px-10 sm:text-lg bg-primary text-black font-extrabold font-display transition-all hover:-translate-x-1 hover:-translate-y-1 active:translate-x-0 active:translate-y-0 hard-shadow-white flex items-center justify-center gap-3"
                  >
                    Play Today&apos;s Grid
                  </Link>
                  <Link
                    href="/leaderboard"
                    className="min-h-14 w-full px-5 sm:h-16 sm:w-auto sm:px-8 border-2 border-white font-display font-bold text-sm uppercase tracking-wider hover:bg-white hover:text-black transition-colors flex items-center justify-center"
                  >
                    Leaderboard
                  </Link>
                </>
              ) : (
                <>
                  <button
                    onClick={handleGoogleSignIn}
                    className="min-h-14 w-full px-5 sm:h-16 sm:w-auto sm:px-10 bg-primary text-black text-sm sm:text-lg font-extrabold font-display transition-all hover:-translate-x-1 hover:-translate-y-1 active:translate-x-0 active:translate-y-0 hard-shadow-white flex items-center justify-center"
                  >
                    Play Today&apos;s Grid
                  </button>
                  <span className="text-[10px] font-bold text-on-background/50 uppercase tracking-widest mt-1">
                    Free to play
                  </span>
                </>
              )}
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
