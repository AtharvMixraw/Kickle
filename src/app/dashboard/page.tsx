"use client";

import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import PlayerInputModal from "../components/PlayerInputModal";
import LoadingScreen from "../components/LoadingScreen";
import AnswerValidationLoadingScreen from "../components/AnswerValidationLoadingScreen";
import ResultsModal from "../components/ResultsModal";
import AnonymousResultsModal from "../components/AnonymousResultsModal";
import SignInPromptModal from "../components/SignInPromptModal";
import type { Grid, GridCell, CellAnswer, GridSubmission, RowCriteriaType, ColCriteriaType } from "@/types/grid";
import { getClubMetadata, getCountryMetadata, getAwardMetadata } from "@/lib/grid/constants";
import Image from "next/image";
import type { LeagueTier } from "@/lib/league";
import Link from "next/link";

export default function DashboardPage() {
  const { data: session } = authClient.useSession();
  const router = useRouter();

  // Grid data
  const [grid, setGrid] = useState<Grid | null>(null);
  const [gridState, setGridState] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [recheckWrongAnswers, setRecheckWrongAnswers] = useState(true);
  const [noGridAvailable, setNoGridAvailable] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerStarted, setTimerStarted] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Modal states
  const [editingCell, setEditingCell] = useState<{ row: number; col: number; cell: GridCell } | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [showAnonymousResults, setShowAnonymousResults] = useState(false);
  const [showPartialWarning, setShowPartialWarning] = useState(false);
  const [showSignInPrompt, setShowSignInPrompt] = useState(false);
  const [signInToReplay, setSignInToReplay] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<{
    score: number;
    answers: CellAnswer[];
    correctAnswers: number;
    wrongAnswers: number;
    timeTakenSeconds?: number | null;
  } | null>(null);

  // Existing submission
  const [existingSubmission, setExistingSubmission] = useState<GridSubmission | null>(null);
  const [anonymousSubmissionComplete, setAnonymousSubmissionComplete] = useState(false);
  const [playerStats, setPlayerStats] = useState<{
    totalScore: number;
    gamesPlayed: number;
    league: LeagueTier;
  } | null>(null);

  const hasCompletedGrid = Boolean(existingSubmission) || (!session?.user && anonymousSubmissionComplete);

  useEffect(() => {
    fetchGrid();
  }, []);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  const fetchGrid = async () => {
    try {
      setLoading(true);
      setNoGridAvailable(false);
      const response = await fetch("/api/grid/current");

      if (response.status === 404) {
        setNoGridAvailable(true);
        return;
      }

      if (!response.ok) {
        throw new Error("Failed to fetch grid");
      }

      const data = await response.json();
      setGrid(data.grid);
      setPlayerStats(data.playerStats ?? null);
      setAnonymousSubmissionComplete(
        !session?.user && localStorage.getItem(`kickle_anonymous_submission_${data.grid.gridNumber}`) === "true"
      );

      if (data.userSubmission) {
        setExistingSubmission(data.userSubmission);
        const existingCorrectAnswers = data.userSubmission.answers.filter((answer: CellAnswer) => answer.isCorrect).length;
        const existingWrongAnswers = data.userSubmission.answers.length - existingCorrectAnswers;

        // Populate submissionResult from existing submission so "View Results" works
        setSubmissionResult({
          score: data.userSubmission.score,
          answers: data.userSubmission.answers,
          correctAnswers: existingCorrectAnswers,
          wrongAnswers: existingWrongAnswers,
          timeTakenSeconds: data.userSubmission.timeTakenSeconds ?? null,
        });

        // Populate grid with submitted answers
        const answers: Record<string, string> = {};
        data.userSubmission.answers.forEach((answer: CellAnswer) => {
          const cell = data.grid.cells.find((c: GridCell) => c.id === answer.cellId);
          if (cell) {
            answers[`${cell.row}-${cell.col}`] = answer.playerName;
          }
        });
        setGridState(answers);
      }
    } catch (error) {
      console.error("Error fetching grid:", error);
      setNoGridAvailable(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      setSigningOut(true);
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
      await authClient.signOut();
      router.push("/");
    } catch (error) {
      console.error("Error signing out:", error);
      setSigningOut(false);
    }
  };

  const startTimer = () => {
    if (timerStarted) return;
    setTimerStarted(true);
    timerRef.current = setInterval(() => setTimerSeconds((s) => s + 1), 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  };

  const formatTime = (secs: number): string => {
    const m = Math.floor(secs / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  const handleCellClick = (row: number, col: number) => {
    if (hasCompletedGrid) return;
    startTimer();
    const cell = grid?.cells.find((c) => c.row === row && c.col === col);
    if (cell) {
      setEditingCell({ row, col, cell });
    }
  };

  const handlePlayerSubmit = (playerName: string) => {
    if (editingCell) {
      setGridState({
        ...gridState,
        [`${editingCell.row}-${editingCell.col}`]: playerName,
      });
    }
  };

  // Format row criteria (club or award)
  const formatRowCriteria = (type: RowCriteriaType, value: string): string => {
    if (type === "club") {
      return getClubMetadata(value as never).name;
    } else if (type === "award") {
      return getAwardMetadata(value as never).description;
    }
    return value;
  };

  // Format column criteria (country or award)
  const formatColCriteria = (type: ColCriteriaType, value: string): string => {
    if (type === "country") {
      return getCountryMetadata(value as never).name;
    } else if (type === "award") {
      return getAwardMetadata(value as never).description;
    }
    return value;
  };

  // Called from the partial warning modal to bypass the count check
  const submitAnyway = async () => {
    setShowPartialWarning(false);
    await doSubmit();
  };

  const handleSubmitGrid = async () => {
    const filledCells = Object.keys(gridState).length;
    if (filledCells < 9) {
      setShowPartialWarning(true);
      return;
    }
    await doSubmit();
  };

  const doSubmit = async () => {
    if (!grid || hasCompletedGrid) return;

    try {
      stopTimer();
      setSubmitting(true);

      const answers = grid.cells.map((cell) => ({
        cellId: cell.id,
        playerName: gridState[`${cell.row}-${cell.col}`] || "",
      }));

      const response = await fetch("/api/grid/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gridId: grid.id,
          answers,
          timeTakenSeconds: timerSeconds,
          recheckWrongAnswers,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to submit");
      }

      const result = await response.json();
      setSubmissionResult({
        score: result.score,
        answers: result.answers,
        correctAnswers: result.correctAnswers,
        wrongAnswers: result.wrongAnswers,
        timeTakenSeconds: result.timeTakenSeconds ?? timerSeconds,
      });
      setExistingSubmission(result.submission);
      
      // Show anonymous results modal if user is not authenticated
      if (!session?.user) {
        localStorage.setItem(`kickle_anonymous_submission_${grid.gridNumber}`, "true");
        setAnonymousSubmissionComplete(true);
        setShowAnonymousResults(true);
      } else {
        setShowResults(true);
      }
    } catch (error) {
      console.error("Error submitting grid:", error);
      alert(error instanceof Error ? error.message : "Failed to submit grid");
    } finally {
      setSubmitting(false);
    }
  };

  const getCellAnswer = (row: number, col: number): CellAnswer | undefined => {
    if (!existingSubmission) return undefined;
    const cell = grid?.cells.find((c) => c.row === row && c.col === col);
    return existingSubmission.answers.find((a) => a.cellId === cell?.id);
  };

  if (signingOut) {
    return <LoadingScreen message="Signing you out..." />;
  }

  if (loading && !grid) {
    return (
      <div className="min-h-screen bg-[#050505] text-white p-6 sm:p-10">
        <div className="mx-auto max-w-6xl animate-pulse space-y-6">
          <div className="h-8 w-48 rounded bg-white/10" />
          <div className="h-24 rounded-2xl bg-white/10" />
          <div className="grid grid-cols-3 gap-3 sm:gap-6">
            {Array.from({ length: 9 }).map((_, index) => <div key={index} className="aspect-square rounded-xl bg-white/10" />)}
          </div>
        </div>
      </div>
    );
  }

  if (noGridAvailable) {
    return (
      <div className="min-h-screen bg-[#050505] text-white font-sans flex overflow-hidden">
        {/* Sidebar - only show if authenticated */}
        {session?.user ? (
        <aside className="hidden lg:flex flex-col w-[280px] bg-gradient-to-b from-[#121212] to-[#0f0f0f] border-r border-white/10 h-screen p-6 gap-6 overflow-y-auto">
          <div className="flex flex-col items-center gap-4 py-4 rounded-2xl bg-white/[0.02] p-4 backdrop-blur-sm">
            <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-[#36e27b] p-1 bg-[#1a1a1a]">
              {session.user.image && (
                <Image
                  src={session.user.image}
                  alt={session.user.name || "User"}
                  width={88}
                  height={88}
                  className="w-full h-full rounded-full object-cover"
                />
              )}
            </div>
            <div className="text-center">
              <h2 className="text-lg font-bold text-white">{session.user.name || "Player"}</h2>
              <p className="text-gray-500 text-xs mt-1.5">{session.user.email}</p>
            </div>
          </div>

          <div className="flex-1"></div>

          <button
            onClick={handleSignOut}
            className="flex items-center justify-center gap-2 w-full h-11 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-xl transition-all border border-white/10 hover:border-white/20 text-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Sign Out
          </button>
        </aside>
        ) : null}

        <section className="flex-1 flex flex-col h-screen bg-[#050505] relative overflow-y-auto">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#0f3d31_0%,transparent_50%)] pointer-events-none z-0"></div>
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-[#36e27b]/4 blur-[120px] rounded-full pointer-events-none z-0"></div>
          <div className="relative z-10 flex flex-col items-center justify-center min-h-full py-8 px-4 sm:px-6">
            <div className="text-center max-w-md">
              <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-[#36e27b]/15 border border-[#36e27b]/30 mb-6">
                <svg className="w-12 h-12 text-[#36e27b]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h1 className="text-4xl sm:text-5xl font-black text-white mb-4 leading-tight">No Grid Available</h1>
              <p className="text-gray-400 text-sm sm:text-base mb-8 leading-relaxed">Today&apos;s grid hasn&apos;t been created yet. Check back soon for a new challenge!</p>
              <button
                onClick={fetchGrid}
                className="px-8 py-4 bg-gradient-to-r from-[#36e27b] to-[#2dd670] hover:from-[#2dd670] hover:to-[#25c364] text-black font-bold rounded-xl transition-all transform hover:scale-105 shadow-[0_0_30px_rgba(54,226,123,0.4)]"
              >
                Refresh
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (!grid) return null;

  const rowCriteria = [0, 1, 2].map((row) => {
    const cell = grid.cells.find((c) => c.row === row);
    return cell ? { type: cell.rowType, value: cell.rowValue } : null;
  });

  const colCriteria = [0, 1, 2].map((col) => {
    const cell = grid.cells.find((c) => c.col === col);
    return cell ? { type: cell.colType, value: cell.colValue } : null;
  });

  if (submitting) {
    return <AnswerValidationLoadingScreen />;
  }

  const submittedCorrectAnswers = submissionResult?.answers.filter((a) => a.isCorrect).length ?? 0;
  const submittedWrongAnswers = submissionResult ? submissionResult.answers.length - submittedCorrectAnswers : 0;

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans flex overflow-hidden">
      {/* Left Sidebar - only show if authenticated */}
      {session?.user && (
      <aside className="hidden lg:flex flex-col w-[280px] bg-gradient-to-b from-[#121212] to-[#0f0f0f] border-r border-white/10 h-screen p-6 gap-6 overflow-y-auto">
        <div className="flex flex-col items-center gap-4 py-4 rounded-2xl bg-white/[0.02] p-4 backdrop-blur-sm">
          <div className="relative group cursor-pointer">
            <div className="absolute inset-0 rounded-full bg-gradient-to-br from-[#36e27b]/50 to-transparent blur-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-[#36e27b] p-1 bg-[#1a1a1a]">
              {session.user.image && (
                <Image
                  src={session.user.image}
                  alt={session.user.name || "User"}
                  width={88}
                  height={88}
                  className="w-full h-full rounded-full object-cover"
                />
              )}
            </div>
          </div>
          <div className="text-center">
            <h2 className="text-lg font-bold text-white">{session.user.name || "Player"}</h2>
            <p className="text-gray-500 text-xs mt-1.5">{session.user.email}</p>
          </div>
        </div>

        {existingSubmission && (
          <>
            <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>
            <div className="bg-gradient-to-br from-[#36e27b]/10 to-[#36e27b]/5 p-5 rounded-2xl border border-[#36e27b]/30 backdrop-blur-sm">
              <p className="text-xs text-gray-400 mb-2 uppercase tracking-wider font-semibold">Your Score</p>
              <p className="text-4xl font-black text-[#36e27b]">{existingSubmission.score}</p>
              <p className="text-xs text-gray-400 mt-2 uppercase tracking-wider font-semibold">
                +1 per correct, -1 per wrong
              </p>
            </div>
          </>
        )}

        {playerStats && (
          <div className={`p-5 rounded-2xl border backdrop-blur-sm ${playerStats.league.bgClass} ${playerStats.league.borderClass}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-gray-400 mb-2 uppercase tracking-wider font-semibold">Your League</p>
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{playerStats.league.emoji}</span>
                  <div>
                    <p className={`text-lg font-bold ${playerStats.league.accentClass}`}>{playerStats.league.name}</p>
                    <p className="text-xs text-gray-400">{playerStats.totalScore} pts · {playerStats.gamesPlayed} game{playerStats.gamesPlayed !== 1 ? "s" : ""}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="flex-1"></div>

        <div className="flex flex-col gap-3">
          <Link
            href="/"
            className="flex items-center justify-center gap-2 w-full h-11 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-xl transition-all border border-white/10 hover:border-white/20 text-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back Home
          </Link>
          <button
            onClick={handleSignOut}
            className="flex items-center justify-center gap-2 w-full h-11 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-xl transition-all border border-white/10 hover:border-white/20 text-sm"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Sign Out
          </button>
        </div>
      </aside>
      )}

      {/* Center Grid */}
      <section className="flex-1 flex flex-col h-screen bg-[#050505] relative overflow-y-auto">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,#0f3d31_0%,transparent_50%)] pointer-events-none z-0"></div>
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-[#36e27b]/4 blur-[120px] rounded-full pointer-events-none z-0"></div>

        <div className="relative z-10 flex flex-col items-center justify-start min-h-full py-10 px-4 sm:px-6">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 mb-4 px-3 py-1.5 rounded-full bg-[#36e27b]/15 border border-[#36e27b]/30 backdrop-blur-sm">
              <span className="w-2 h-2 rounded-full bg-[#36e27b] animate-pulse"></span>
              <span className="text-[#36e27b] text-xs font-bold uppercase tracking-widest">
                Daily Challenge
              </span>
            </div>
            <h1 className="text-5xl sm:text-6xl font-black text-white tracking-tight mb-6 leading-tight">
              Football Grid
            </h1>

            {/* Live timer — only shows while playing */}
            {!existingSubmission && (
              <div className="inline-flex items-center gap-3 px-5 py-3 rounded-full bg-white/5 border border-white/15 backdrop-blur-sm hover:bg-white/8 transition-colors">
                <svg className="w-4 h-4 text-[#36e27b] animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className={`text-sm font-mono font-bold tabular-nums transition-colors ${timerStarted ? "text-[#36e27b]" : "text-gray-400"}`}>
                  {timerStarted ? formatTime(timerSeconds) : "00:00"}
                </span>
                {!timerStarted && (
                  <span className="text-gray-500 text-xs">click to start</span>
                )}
              </div>
            )}
          </div>

          {/* Grid */}
          <div className="w-full max-w-4xl">
            {/* Column Headers */}
            <div className="grid grid-cols-4 mb-3 gap-2 sm:gap-3">
              <div className="col-span-1"></div>
              {colCriteria.map((criteria, idx) => {
                if (!criteria) return null;
                const icon =
                  criteria.type === "country"
                    ? getCountryMetadata(criteria.value as never).flag
                    : getAwardMetadata(criteria.value as never).icon;

                return (
                  <div key={idx} className="flex flex-col items-center justify-center bg-gradient-to-br from-white/10 to-white/5 p-3 sm:p-4 rounded-xl border border-white/10 hover:border-[#36e27b]/50 transition-colors backdrop-blur-sm aspect-[4/3]">
                    <div className="text-3xl sm:text-4xl mb-2">{icon}</div>
                    <span className="text-xs sm:text-sm font-bold text-center text-gray-200 line-clamp-2">
                      {criteria.type === "award" ? getAwardMetadata(criteria.value as never).name : criteria.value}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Grid Rows */}
            <div className="flex flex-col gap-2 sm:gap-3">
              {[0, 1, 2].map((rowIndex) => {
                const rowCrit = rowCriteria[rowIndex];
                if (!rowCrit) return null;

                const rowIcon = rowCrit.type === "club"
                  ? getClubMetadata(rowCrit.value as never).icon
                  : getAwardMetadata(rowCrit.value as never).icon;

                return (
                  <div key={rowIndex} className="grid grid-cols-4 gap-2 sm:gap-3 h-24 sm:h-32 md:h-40">
                    <div className="col-span-1 flex flex-col items-center justify-center bg-gradient-to-br from-white/10 to-white/5 p-2 sm:p-4 rounded-xl border border-white/10 hover:border-[#36e27b]/50 transition-colors backdrop-blur-sm">
                      {rowCrit.type === "club" && rowIcon ? (
                        <Image src={rowIcon} alt="" width={40} height={40} className="mb-1 size-8 object-contain sm:size-10" />
                      ) : (
                        <span className="text-2xl sm:text-3xl mb-1">{rowIcon}</span>
                      )}
                      <span className="text-xs sm:text-sm font-bold text-center text-gray-200 line-clamp-2">
                        {rowCrit.type === "award" ? getAwardMetadata(rowCrit.value as never).name : rowCrit.value}
                      </span>
                    </div>

                    {[0, 1, 2].map((colIndex) => {
                      const cellKey = `${rowIndex}-${colIndex}`;
                      const playerName = gridState[cellKey];
                      const answer = getCellAnswer(rowIndex, colIndex);

                      if (existingSubmission && answer) {
                        return (
                          <div
                            key={colIndex}
                            className={`col-span-1 rounded-xl border-2 flex flex-col items-center justify-center relative overflow-hidden backdrop-blur-sm transition-all ${
                              answer.isCorrect
                                ? "bg-green-900/30 border-[#36e27b]/60 shadow-lg shadow-green-500/10"
                                : "bg-red-900/30 border-red-500/60 shadow-lg shadow-red-500/10"
                            }`}
                          >
                            <span className="text-xs sm:text-sm font-bold text-white px-2 py-1 rounded-lg backdrop-blur-sm text-center line-clamp-2">
                              {answer.playerName}
                            </span>
                            <div className={`absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center ${answer.isCorrect ? "bg-[#36e27b] shadow-lg shadow-green-500/50" : "bg-red-500 shadow-lg shadow-red-500/50"}`}>
                              {answer.isCorrect ? (
                                <svg className="w-3 h-3 text-black" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                              ) : (
                                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                                </svg>
                              )}
                            </div>
                          </div>
                        );
                      }

                      if (playerName) {
                        return (
                          <button
                            key={colIndex}
                            onClick={() => handleCellClick(rowIndex, colIndex)}
                            className="col-span-1 bg-gradient-to-br from-[#36e27b]/25 to-[#36e27b]/10 rounded-xl border-2 border-[#36e27b]/50 flex items-center justify-center hover:border-[#36e27b]/80 hover:from-[#36e27b]/35 transition-all cursor-pointer backdrop-blur-sm"
                          >
                            <span className="text-xs sm:text-sm font-bold text-[#36e27b] px-2 text-center line-clamp-2">{playerName}</span>
                          </button>
                        );
                      }

                      return (
                        <button
                          key={colIndex}
                          onClick={() => handleCellClick(rowIndex, colIndex)}
                          className="col-span-1 bg-white/5 rounded-xl border-2 border-white/10 flex items-center justify-center hover:border-[#36e27b]/50 hover:bg-white/10 transition-all group"
                        >
                          <span className="text-2xl sm:text-3xl text-gray-500 group-hover:text-[#36e27b] transition-colors">+</span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          {!hasCompletedGrid && (
            <div className="mt-10 sm:mt-12 flex flex-col items-center gap-5 w-full max-w-sm px-4">
              <label className="w-full flex items-start gap-3 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-left cursor-pointer hover:border-[#36e27b]/50 transition-colors">
                <input
                  type="checkbox"
                  checked={recheckWrongAnswers}
                  onChange={(event) => setRecheckWrongAnswers(event.target.checked)}
                  className="mt-1 size-4 accent-[#36e27b]"
                />
                <span className="block">
                  <span className="block text-sm font-bold text-white">Double-check wrong answers</span>
                  <span className="block text-xs text-gray-400 mt-1">
                    Uses the latest web-search model for a second pass. Turn it off to send your answers as-is.
                  </span>
                </span>
              </label>
              <button
                onClick={handleSubmitGrid}
                disabled={submitting || Object.keys(gridState).length === 0}
                className="w-full h-14 sm:h-16 bg-gradient-to-r from-[#36e27b] to-[#2dd670] hover:from-[#2dd670] hover:to-[#25c364] text-black text-base sm:text-lg font-bold rounded-2xl shadow-[0_0_30px_rgba(54,226,123,0.4)] transition-all transform hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:hover:scale-100"
              >
                Submit Grid
                <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
              <p className="text-xs sm:text-sm text-gray-400">{Object.keys(gridState).length}/9 cells filled</p>
            </div>
          )}

          {existingSubmission && (
            <div className="mt-10 sm:mt-12 text-center flex flex-col sm:flex-row items-center gap-4 justify-center px-4">
              <p className="text-gray-400 text-sm sm:text-base">Grid already submitted</p>
              <button
                onClick={() => setShowResults(true)}
                className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-xl transition-all border border-white/20 hover:border-white/40 cursor-pointer text-sm"
              >
                View Results
              </button>
              <Link
                href="/"
                className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-xl transition-all border border-white/20 hover:border-white/40 text-sm"
              >
                Go Home
              </Link>
            </div>
          )}

          {!existingSubmission && anonymousSubmissionComplete && (
            <div className="mt-10 sm:mt-12 text-center flex flex-col sm:flex-row items-center gap-4 justify-center px-4">
              <p className="text-gray-400 text-sm sm:text-base">You&apos;ve already submitted today&apos;s grid.</p>
              <button
                onClick={() => {
                  setSignInToReplay(true);
                  setShowSignInPrompt(true);
                }}
                className="px-6 py-3 bg-[#36e27b] hover:bg-[#2dd670] text-black font-semibold rounded-xl transition-all text-sm"
              >
                Sign in to play again
              </button>
              <Link
                href="/"
                className="px-6 py-3 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-xl transition-all border border-white/20 hover:border-white/40 text-sm"
              >
                Back to Home
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Modals */}
      {editingCell && (
        <PlayerInputModal
          isOpen={!!editingCell}
          onClose={() => setEditingCell(null)}
          onSubmit={handlePlayerSubmit}
          currentValue={gridState[`${editingCell.row}-${editingCell.col}`]}
          rowCriteria={formatRowCriteria(editingCell.cell.rowType, editingCell.cell.rowValue as string)}
          colCriteria={formatColCriteria(editingCell.cell.colType, editingCell.cell.colValue as string)}
        />
      )}

      {/* Partial submission warning */}
      {showPartialWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm px-4">
          <div className="bg-gradient-to-br from-[#1a1a1a] to-[#121212] rounded-2xl border border-yellow-500/40 p-7 w-full max-w-sm shadow-2xl">
            <div className="flex items-start gap-4 mb-5">
              <div className="w-12 h-12 rounded-full bg-yellow-500/15 flex items-center justify-center shrink-0">
                <svg className="w-6 h-6 text-yellow-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="text-white font-bold text-lg">Incomplete Submission</h3>
                <p className="text-gray-400 text-sm">Only {Object.keys(gridState).length}/9 cells filled.</p>
              </div>
            </div>
            <p className="text-gray-300 text-sm mb-6 leading-relaxed">
              Empty cells will be marked as incorrect. Continue editing or submit anyway?
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={submitAnyway}
                className="w-full h-11 bg-gradient-to-r from-[#36e27b] to-[#2dd670] hover:from-[#2dd670] hover:to-[#25c364] text-black font-bold rounded-xl transition-all text-sm"
              >
                Submit anyway
              </button>
              <button
                onClick={() => setShowPartialWarning(false)}
                className="w-full h-11 bg-white/5 hover:bg-white/10 text-white font-semibold rounded-xl transition-colors border border-white/20 hover:border-white/40 text-sm"
              >
                Keep editing
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Anonymous Results Modal */}
      {showAnonymousResults && submissionResult && (
        <AnonymousResultsModal
          isOpen={showAnonymousResults}
          onSkipForNow={() => {
            setShowAnonymousResults(false);
            router.push("/");
          }}
          score={submissionResult.score}
          correctAnswers={submittedCorrectAnswers}
          wrongAnswers={submittedWrongAnswers}
          onViewDetails={() => {
            setShowAnonymousResults(false);
            setShowResults(true);
          }}
        />
      )}
      
      {/* Results Modal */}
      {showResults && submissionResult && (
        <ResultsModal
          isOpen={showResults}
          onClose={() => setShowResults(false)}
          score={submissionResult.score}
          answers={submissionResult.answers}
          timeTakenSeconds={submissionResult.timeTakenSeconds}
          userSession={{ user: session?.user }}
          onSignInPrompt={() => {
            setSignInToReplay(false);
            setShowSignInPrompt(true);
          }}
        />
      )}
      
      {/* Sign In Prompt Modal */}
      {submissionResult && (
        <SignInPromptModal
          isOpen={showSignInPrompt}
          onClose={() => {
            setShowSignInPrompt(false);
            setSignInToReplay(false);
          }}
          score={submissionResult.score}
          callbackURL={signInToReplay ? "/dashboard" : undefined}
        />
      )}
    </div>
  );
}
