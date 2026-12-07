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

      <div className="max-w-[92rem] mx-auto px-3 sm:px-6 lg:px-8 pt-5 sm:pt-8 pb-12 sm:pb-24">
        <div className="relative isolate grid min-h-[610px] overflow-hidden border-2 border-surface-container-highest sm:min-h-[660px] lg:grid-cols-12">
          <Image
            src={mainPageBackground}
            alt=""
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 92vw"
            className="-z-20 object-cover object-[66%_center] opacity-80"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-background via-background/90 to-background/20" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-transparent to-background/25" />

          <div className="relative z-10 min-w-0 w-full lg:col-span-12 p-6 sm:p-12 flex flex-col justify-center">
            <div className="inline-flex items-center gap-2 text-primary text-[11px] sm:text-xs font-bold uppercase tracking-[0.16em] sm:tracking-[0.2em] mb-5 sm:mb-6">
              <span className="w-3 h-3 bg-primary" />
              Live Challenge
            </div>

            <h1 className="max-w-full whitespace-nowrap text-[2rem] sm:text-6xl lg:text-7xl xl:text-8xl font-extrabold leading-[0.9] tracking-[-0.04em] mb-7 sm:mb-8">
              Test Your <br />
              <span className="text-primary">Football</span> <br />
              Knowledge
            </h1>

            <p className="min-w-0 max-w-xl break-words text-base sm:text-xl text-on-background/70 leading-tight mb-8 sm:mb-10 font-medium uppercase">
              Solve the 3x3 grid. Beat the clock. Top the leaderboard. Join thousands of fans in the ultimate daily trivia game.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 sm:gap-6">
              {session?.user ? (
                <>
                  <Link
                    href="/dashboard"
                    className="h-16 w-full sm:w-auto px-6 sm:px-10 bg-primary text-black text-base sm:text-lg font-extrabold font-display transition-all hover:-translate-x-1 hover:-translate-y-1 active:translate-x-0 active:translate-y-0 hard-shadow-white flex items-center justify-center gap-3"
                  >
                    Play Today&apos;s Grid
                  </Link>
                  <Link
                    href="/leaderboard"
                    className="h-16 px-8 border-2 border-white font-display font-bold text-sm uppercase tracking-wider hover:bg-white hover:text-black transition-colors flex items-center justify-center"
                  >
                    Leaderboard
                  </Link>
                </>
              ) : (
                <>
                  <button
                    onClick={handleGoogleSignIn}
                    className="h-16 w-full sm:w-auto px-6 sm:px-10 bg-primary text-black text-base sm:text-lg font-extrabold font-display transition-all hover:-translate-x-1 hover:-translate-y-1 active:translate-x-0 active:translate-y-0 hard-shadow-white flex items-center justify-center"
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
