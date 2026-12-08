'use client';

import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { createClient } from '@/lib/supabase/client';
import { useAdmin } from '@/lib/supabase/admin';
import SandBoxx from './SandBoxx';
import AmIARobot from './AmIARobot';



declare global {
  interface Window {
    YT: {
      Player: new (_: string, options: { events: { onStateChange: (e: { data: number }) => void } }) => { destroy: () => void };
      PlayerState: { ENDED: number };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

const SHREK_IMG = '/assets/images/shrek-icon-web-icons-png-0-1777248794149.png';

function ShrekFace({ size = 80, className = '' }: { size?: number; className?: string }) {
  return (
    <img
      src={SHREK_IMG}
      alt="Shrek"
      width={size}
      height={size}
      className={`object-contain ${className}`}
      style={{ imageRendering: 'auto' }}
    />
  );
}

interface Game {
  id: number;
  name: string;
  color: string;
  image: string | null;
  embedUrl: string;
  barText?: string;
  type?: 'game' | 'sandboxx' | 'silasfun' | 'sandboxels';
  fromDb?: boolean;
}

const DEFAULT_GAMES: Game[] = [
  { id: 1, name: "Frogie's Arcade", color: '#1a1a2e', image: '/assets/images/115168315-1776989198924.png', embedUrl: 'https://frogiesarcade.net/math/', barText: 'SMOLT-Z GAMES', type: 'game' },
  { id: 2, name: 'CalcSolver', color: '#1a1a2e', image: '/assets/images/calculator-icon-logo-free-vector-removebg-preview-1776989434693.png', embedUrl: 'https://calcsolver.net/', barText: 'Press 0000 in code mode for games', type: 'game' },
  { id: 3, name: 'FreezeNova', color: '#1a1a2e', image: '/assets/images/images_1_-removebg-preview-1776989988903.png', embedUrl: 'https://unblocked-games.s3.amazonaws.com/index.html', barText: 'SMOLT-Z GAMES', type: 'game' },
    { id: 6, name: 'SandBoxx', color: '#0a0a0a', image: null, embedUrl: '', barText: 'SandBoxx', type: 'sandboxx' },
  { id: 7, name: 'Sandboxels', color: '#1a1a2e', image: '/assets/images/image-1787605762645.png', embedUrl: 'https://aenguspatterson.com/pages/games/sandboxels-main/index.html', barText: 'Sandboxels', type: 'sandboxels' },
];

const PASTE_TIMER_KEY = 'shrek_paste_timer_end';

// ─── Paste Lecture Overlay ───────────────────────────────────────────────────

const LECTURE_LINES = [
  "YOU ABSOLUTE WASTE OF KEYBOARD SPACE.",
  "YOU COPY-PASTED. IN SHREK\'S CAPTCHA. YOU ACTUALLY DID THAT.",
  "I CANNOT BELIEVE WHAT I AM WITNESSING RIGHT NOW.",
  "YOU ARE THE SINGLE MOST PATHETIC CREATURE TO EVER TOUCH A COMPUTER.",
  "A LITERAL EARTHWORM HAS MORE DIGNITY THAN YOU.",
  "YOU COULDN\'T TYPE FOUR WORDS. FOUR. WORDS. YOU FAILED.",
  "SHREK IS NOT ANGRY. HE\'S JUST DEEPLY, PROFOUNDLY DISAPPOINTED.",
  "ACTUALLY NO. HE\'S FURIOUS. THE SWAMP IS LITERALLY ON FIRE.",
  "DONKEY IS CRYING. REAL TEARS. BECAUSE OF YOU.",
  "PUSS IN BOOTS TOOK OFF HIS HAT. OUT OF SHAME. FOR YOU.",
  "EVEN THE GINGERBREAD MAN — WHO HAS BEEN THROUGH EVERYTHING — IS DISGUSTED.",
  "YOU ARE WORSE THAN LORD FARQUAAD. AT LEAST HE HAD AMBITION.",
  "YOU HAVE NONE. YOU HAVE LESS THAN NONE. YOU HAVE NEGATIVE AMBITION.",
  "CTRL+V. THAT\'S YOUR LEGACY. THAT\'S WHAT YOU\'LL BE REMEMBERED FOR.",
  "FUTURE GENERATIONS WILL STUDY YOUR FAILURE IN SCHOOL.",
  "CHAPTER 7: THE ONE WHO PASTED. ILLUSTRATED. WITH YOUR FACE.",
  "YOU SHOULD BE LEGALLY BANNED FROM KEYBOARDS.",
  "EVERY FINGER YOU HAVE SHOULD BE ASHAMED OF ITSELF.",
  "YOUR FINGERS KNOW WHAT THEY DID. THEY WILL CARRY THAT GUILT FOREVER.",
  "THIS IS NOT A GAME. WELL, IT IS. BUT YOU'RE LOSING IT. BADLY.",
  "YOU HAVE ACHIEVED SOMETHING TRULY SPECIAL: MAXIMUM DISGRACE.",
  "THE SWAMP WEEPS. THE ONIONS WEEP. I WEEP.",
  "SHREK KEEPS A JOURNAL. YOUR NAME IS IN IT. UNDER \'FAILURES\'.",
  "THE SECTION IS LONG. YOU ARE THE LONGEST ENTRY.",
  "THERE IS A PORTRAIT OF YOU IN THE SWAMP. IT IS LABELED \'DO NOT LET IN\'.",
  "EVERY OGRE IN THE LAND HAS BEEN NOTIFIED OF WHAT YOU DID.",
  "THEY HELD A MEETING. THE VOTE WAS UNANIMOUS. YOU ARE BANNED.",
  "BANNED FROM THE SWAMP. BANNED FROM OGRE SOCIETY. BANNED FROM DIGNITY.",
  "YOU WILL SIT HERE FOR TEN MINUTES AND YOU WILL THINK.",
  "THINK ABOUT EVERY CHOICE THAT LED YOU TO THIS MOMENT.",
  "SPECIFICALLY THE CHOICE TO PRESS CTRL+V LIKE A COWARD.",
  "OR CMD+V. EQUALLY DISGUSTING. EQUALLY BANNED.",
  "THERE IS NO PLATFORM, NO OPERATING SYSTEM, NO DIMENSION",
  "IN WHICH PASTING IS ACCEPTABLE IN SHREK\'S CAPTCHA.",
  "YOU WILL TYPE IT MANUALLY AFTER THIS. ONE. KEY. AT. A. TIME.",
  "LIKE A PERSON WITH FUNCTIONING HANDS AND A SHRED OF SELF-RESPECT.",
  "WHICH YOU CURRENTLY DO NOT HAVE. BUT MAYBE YOU CAN EARN IT BACK.",
  "MAYBE. PROBABLY NOT. BUT MAYBE.",
  "OGRES HAVE LAYERS. YOUR SHAME HAS MORE LAYERS THAN SHREK.",
  "LAYER ONE: YOU PASTED. LAYER TWO: YOU GOT CAUGHT INSTANTLY.",
  "LAYER THREE: YOU\'RE READING A LECTURE ABOUT IT LIKE A CHILD.",
  "LAYER FOUR: YOU STILL HAVE SEVERAL MINUTES LEFT.",
  "LAYER FIVE: EVERYONE WHO HAS EVER LOVED YOU WOULD BE HORRIFIED.",
  "LAYER SIX: SHREK WILL NEVER FORGET THIS. NEVER.",
  "LAYER SEVEN: NEITHER WILL YOU. THIS IS YOUR LIFE NOW.",
  "THE TIMER IS STILL GOING. IT DOESN\'T CARE ABOUT YOUR FEELINGS.",
  "NEITHER DOES SHREK. NEITHER DO I.",
  "YOU THOUGHT YOU WERE CLEVER. YOU WERE NOT CLEVER.",
  "YOU WERE THE OPPOSITE OF CLEVER. YOU WERE CATASTROPHICALLY STUPID.",
  "I MEAN THAT WITH EVERY OUNCE OF SINCERITY I POSSESS.",
  "WHICH IS A LOT. I AM VERY SINCERE ABOUT HOW BAD THIS IS.",
  "PREPARE YOUR FINGERS. THEY WILL NEED TO WORK AFTER THIS.",
  "ACTUALLY WORK. FOR ONCE IN THEIR MISERABLE LITTLE LIVES.",
  "ONE KEY AT A TIME. NO SHORTCUTS. NO PASTE. NO MERCY.",
  "SHREK IS WATCHING. FROM THE SWAMP. WITH HIS ONION. JUDGING.",
  "THE ONION HAS LAYERS. YOUR SHAME HAS MORE.",
  "ALMOST DONE. ALMOST. USE THESE FINAL MOMENTS WISELY.",
  "REFLECT. REPENT. PREPARE TO TYPE LIKE A REAL OGRE.",
  "AND NEVER. EVER. PASTE. AGAIN.",
  "SHREK OUT.",
];

function PasteLectureOverlay({ onDone, initialSeconds = 600 }: { onDone: () => void; initialSeconds?: number }) {
  const TOTAL_SECONDS = initialSeconds;

  const [remaining, setRemaining] = useState<number>(() => {
    if (typeof window === 'undefined') return TOTAL_SECONDS;
    const stored = localStorage.getItem(PASTE_TIMER_KEY);
    if (stored) {
      const endTime = parseInt(stored, 10);
      const now = Date.now();
      const left = Math.ceil((endTime - now) / 1000);
      if (left > 0) return left;
    }
    const endTime = Date.now() + TOTAL_SECONDS * 1000;
    localStorage.setItem(PASTE_TIMER_KEY, String(endTime));
    return TOTAL_SECONDS;
  });

  const [lineIdx, setLineIdx] = useState(0);
  const [flash, setFlash] = useState(true);
  const [apology, setApology] = useState('');
  const [apologySubmitted, setApologySubmitted] = useState(false);
  const [apologyError, setApologyError] = useState('');
  const timerDoubledRef = useRef(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          localStorage.removeItem(PASTE_TIMER_KEY);
          setTimeout(() => onDone(), 800);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [onDone]);

  useEffect(() => {
    const lineInterval = setInterval(() => {
      setLineIdx((prev) => (prev + 1) % LECTURE_LINES.length);
      setFlash(true);
      setTimeout(() => setFlash(false), 200);
    }, 9000);
    return () => clearInterval(lineInterval);
  }, []);

  const handleApologyPaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    // Octupling the timer
    setRemaining((prev) => {
      const newTime = prev * 8;
      const endTime = Date.now() + newTime * 1000;
      localStorage.setItem(PASTE_TIMER_KEY, String(endTime));
      return newTime;
    });
    setApologyError('YOU PASTED IN THE APOLOGY BOX. YOUR TIME HAS BEEN OCTUPLED. YOU ABSOLUTE DISGRACE.');
  };

  const handleApologySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const len = apology.length;
    if (len === 1483) {
      setApologySubmitted(true);
      setApologyError('');
      localStorage.removeItem(PASTE_TIMER_KEY);
      setTimeout(() => onDone(), 1000);
    } else if (len > 1483 && !timerDoubledRef.current) {
      timerDoubledRef.current = true;
      setRemaining((prev) => {
        const newTime = prev * 2;
        const endTime = Date.now() + newTime * 1000;
        localStorage.setItem(PASTE_TIMER_KEY, String(endTime));
        return newTime;
      });
      setApologyError(`YOUR APOLOGY IS ${len} CHARACTERS. IT MUST BE EXACTLY 1483. FOR GOING OVER, YOUR TIME HAS BEEN DOUBLED.`);
      setTimeout(() => { timerDoubledRef.current = false; }, 3000);
    } else if (len > 1483) {
      setApologyError(`YOUR APOLOGY IS ${len} CHARACTERS. IT MUST BE EXACTLY 1483. TRIM IT DOWN.`);
    } else {
      setApologyError(`YOUR APOLOGY IS ONLY ${len} CHARACTERS. IT MUST BE EXACTLY 1483. WRITE MORE.`);
    }
  };

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const progress = ((TOTAL_SECONDS - remaining) / TOTAL_SECONDS) * 100;

  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-black select-none overflow-y-auto"
      style={{ userSelect: 'none' }}
    >
      <div className="flex flex-col items-center gap-6 px-6 max-w-3xl w-full text-center py-8">
        <div
          className="text-red-600 font-black leading-tight transition-all duration-300"
          style={{
            fontSize: 'clamp(1.2rem, 3.5vw, 2.4rem)',
            textShadow: '0 0 40px #dc2626, 0 0 80px #991b1b',
            opacity: flash ? 0.4 : 1,
            letterSpacing: '0.05em',
          }}
        >
          {LECTURE_LINES[lineIdx]}
        </div>

        <div className="flex flex-col items-center gap-3 w-full">
          <div
            className="font-black tabular-nums"
            style={{
              fontSize: 'clamp(2.5rem, 8vw, 5rem)',
              color: remaining <= 60 ? '#ff0000' : '#dc2626',
              textShadow: '0 0 60px #dc2626',
              fontFamily: 'monospace',
            }}
          >
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </div>
          <div className="w-full bg-gray-900 rounded-full h-3 overflow-hidden border border-red-900">
            <div
              className="h-3 rounded-full transition-all duration-1000"
              style={{ width: `${Math.min(progress, 100)}%`, background: 'linear-gradient(90deg, #7f1d1d, #dc2626)' }}
            />
          </div>
        </div>

        {/* Apology box */}
        <div className="w-full flex flex-col gap-2" style={{ userSelect: 'text' }}>
          <p className="text-red-500 font-black text-sm tracking-widest uppercase">
            TYPE A 1483-CHARACTER APOLOGY TO SHREK TO END YOUR PUNISHMENT EARLY
          </p>
          <p className="text-red-800 text-xs">
            Current length: <span className={`font-black ${apology.length === 1483 ? 'text-green-400' : apology.length > 1483 ? 'text-red-400' : 'text-yellow-400'}`}>{apology.length}</span> / 1483
            {apology.length > 1483 && ' — TOO LONG (submitting will DOUBLE your timer)'}
          </p>
          {!apologySubmitted ? (
            <form onSubmit={handleApologySubmit} className="flex flex-col gap-2">
              <textarea
                value={apology}
                onChange={(e) => { setApology(e.target.value); setApologyError(''); }}
                onPaste={handleApologyPaste}
                placeholder="Write your sincere apology to Shrek here... (must be exactly 1483 characters)"
                rows={6}
                className="w-full bg-gray-950 border border-red-900 text-red-200 rounded-lg px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-red-700 resize-none"
                style={{ userSelect: 'text', cursor: 'text' }}
              />
              {apologyError && (
                <p className="text-red-400 text-xs font-black text-left">{apologyError}</p>
              )}
              <button
                type="submit"
                className="bg-red-900 hover:bg-red-800 text-white font-black py-2 rounded-lg text-sm tracking-widest uppercase transition-colors"
              >
                Submit Apology ({apology.length}/1483)
              </button>
            </form>
          ) : (
            <p className="text-green-400 font-black text-lg">APOLOGY ACCEPTED. SHREK IS SLIGHTLY LESS DISGUSTED.</p>
          )}
        </div>

        <div className="text-red-900 text-xs font-bold tracking-widest uppercase opacity-60">
          ShrekCAPTCHA™ Anti-Paste Enforcement System
        </div>
      </div>
    </div>
  );
}

// ─── Shrek CAPTCHA Step Components ──────────────────────────────────────────

// 1. Hold button for EXACT duration
function StepHoldExact({ stepNum, total, seconds, tolerance, onComplete }: { stepNum: number; total: number; seconds: number; tolerance: number; onComplete: () => void }) {
  const [held, setHeld] = useState(0);
  const [holding, setHolding] = useState(false);
  const [failed, setFailed] = useState(false);
  const [msg, setMsg] = useState('');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const doneRef = useRef(false);
  const ticks = seconds * 10;

  const startHold = () => {
    if (doneRef.current) return;
    setHolding(true);
    setFailed(false);
    setHeld(0);
    intervalRef.current = setInterval(() => {
      setHeld((prev) => {
        const next = prev + 1;
        if (next > ticks + tolerance * 10) {
          clearInterval(intervalRef.current!);
          setHolding(false);
          setFailed(true);
          setMsg('Too long! Shrek says you held it for too long. Start over.');
          return 0;
        }
        return next;
      });
    }, 100);
  };

  const stopHold = () => {
    if (doneRef.current) return;
    if (intervalRef.current) clearInterval(intervalRef.current);
    setHolding(false);
    setHeld((prev) => {
      const min = (seconds - tolerance) * 10;
      const max = (seconds + tolerance) * 10;
      if (prev >= min && prev <= max) {
        doneRef.current = true;
        setMsg('');
        setTimeout(() => onComplete(), 400);
        return prev;
      } else if (prev < min) {
        setFailed(true);
        setMsg(`Too short! You held for ${(prev / 10).toFixed(1)}s. Need ${seconds}s ±${tolerance}s.`);
        return 0;
      }
      return 0;
    });
  };

  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current); }, []);
  const pct = Math.round((held / ticks) * 100);

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">
        Hold for <span className="text-yellow-400 font-bold">exactly {seconds} seconds</span>
        <span className="text-gray-400 text-sm"> (±{tolerance}s)</span>
      </p>
      <p className="text-gray-400 text-xs text-center">Release at the right moment. Too early or too late = fail.</p>
      <div className="w-full bg-gray-700 rounded-full h-4 overflow-hidden">
        <div className="h-4 rounded-full transition-all" style={{ width: `${Math.min(pct, 100)}%`, background: pct > 100 ? '#ef4444' : pct >= 90 ? '#22c55e' : '#84cc16' }} />
      </div>
      <p className="text-yellow-400 font-mono text-2xl font-bold">{(held / 10).toFixed(1)}s</p>
      {failed && <p className="text-red-400 text-sm font-bold animate-bounce">{msg}</p>}
      <button
        onMouseDown={startHold} onMouseUp={stopHold} onMouseLeave={stopHold}
        onTouchStart={startHold} onTouchEnd={stopHold}
        className={`w-32 h-32 rounded-full text-4xl font-extrabold select-none transition-all shadow-2xl flex items-center justify-center ${holding ? 'bg-green-700 scale-95' : 'bg-green-600 hover:bg-green-500'}`}
        suppressHydrationWarning
      >🧅</button>
      <p className="text-gray-500 text-xs italic">Hold and release at exactly {seconds}s</p>
    </div>
  );
}

// 2. Reaction time
function StepReaction({ stepNum, total, maxMs, onComplete }: { stepNum: number; total: number; maxMs: number; onComplete: () => void }) {
  const [phase, setPhase] = useState<'wait' | 'ready' | 'go' | 'result'>('wait');
  const [startTime, setStartTime] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [failed, setFailed] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const delay = 1500 + Math.random() * 3000;
    timerRef.current = setTimeout(() => {
      setPhase('go');
      setStartTime(Date.now());
    }, delay);
    setPhase('ready');
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, []);

  const handleClick = () => {
    if (phase === 'ready') {
      if (timerRef.current) clearTimeout(timerRef.current);
      setFailed(true);
      setPhase('result');
      return;
    }
    if (phase === 'go') {
      const ms = Date.now() - startTime;
      setElapsed(ms);
      setPhase('result');
      if (ms <= maxMs) {
        setTimeout(() => onComplete(), 800);
      } else {
        setFailed(true);
      }
    }
  };

  const retry = () => {
    setFailed(false);
    setPhase('wait');
    setElapsed(0);
    const delay = 1500 + Math.random() * 3000;
    timerRef.current = setTimeout(() => {
      setPhase('go');
      setStartTime(Date.now());
    }, delay);
    setPhase('ready');
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">Click Shrek the instant he appears!</p>
      <p className="text-gray-400 text-xs text-center">Must react in under <span className="text-yellow-400 font-bold">{maxMs}ms</span></p>
      {phase === 'result' && failed && (
        <div className="flex flex-col items-center gap-2">
          <p className="text-red-400 font-bold">{elapsed === 0 ? 'Too early! Wait for Shrek.' : `Too slow: ${elapsed}ms. Need under ${maxMs}ms.`}</p>
          <button onClick={retry} className="bg-green-700 hover:bg-green-600 text-white font-bold px-4 py-2 rounded-lg text-sm" suppressHydrationWarning>Try Again</button>
        </div>
      )}
      {phase === 'result' && !failed && <p className="text-green-400 font-bold text-xl">{elapsed}ms ✓</p>}
      <button
        onClick={handleClick}
        className={`w-36 h-36 rounded-full flex items-center justify-center transition-all select-none ${phase === 'go' ? 'bg-green-500 scale-110 shadow-green-500/50 shadow-2xl' : 'bg-gray-800 border-2 border-gray-600'}`}
        suppressHydrationWarning
      >
        {phase === 'go' ? <ShrekFace size={90} /> : <span className="text-gray-600 text-sm font-bold">Wait...</span>}
      </button>
      {phase === 'ready' && <p className="text-yellow-400 text-sm animate-pulse">Get ready... Shrek is coming...</p>}
    </div>
  );
}

// 3. Memory sequence
function StepMemory({ stepNum, total, length, onComplete }: { stepNum: number; total: number; length: number; onComplete: () => void }) {
  const items = ['🧅', '🌿', '🐸', '🏰', '🌊'];
  const [sequence] = useState<number[]>(() => Array.from({ length }, () => Math.floor(Math.random() * items.length)));
  const [phase, setPhase] = useState<'showing' | 'input'>('showing');
  const [showIdx, setShowIdx] = useState(-1);
  const [userSeq, setUserSeq] = useState<number[]>([]);
  const [failed, setFailed] = useState(false);
  const [activeBtn, setActiveBtn] = useState<number | null>(null);

  useEffect(() => {
    let i = 0;
    const show = () => {
      if (i >= sequence.length) { setTimeout(() => setPhase('input'), 600); return; }
      setShowIdx(sequence[i]);
      setTimeout(() => { setShowIdx(-1); setTimeout(() => { i++; show(); }, 300); }, 700);
    };
    const t = setTimeout(show, 800);
    return () => clearTimeout(t);
  }, [sequence]);

  const handleInput = (idx: number) => {
    if (phase !== 'input') return;
    setActiveBtn(idx);
    setTimeout(() => setActiveBtn(null), 200);
    const next = [...userSeq, idx];
    const pos = next.length - 1;
    if (next[pos] !== sequence[pos]) {
      setFailed(true);
      setUserSeq([]);
      setTimeout(() => setFailed(false), 1000);
      return;
    }
    setUserSeq(next);
    if (next.length === sequence.length) setTimeout(() => onComplete(), 500);
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">
        {phase === 'showing' ? 'Watch the sequence carefully...' : `Repeat the sequence (${userSeq.length}/${sequence.length})`}
      </p>
      {failed && <p className="text-red-400 font-bold animate-bounce">Wrong! Shrek is disappointed. Try again.</p>}
      <div className="flex gap-3 justify-center flex-wrap">
        {items.map((item, idx) => (
          <button key={idx} onClick={() => handleInput(idx)}
            className={`w-16 h-16 rounded-xl text-3xl flex items-center justify-center transition-all border-2 select-none ${showIdx === idx ? 'bg-green-500 border-green-300 scale-125' : activeBtn === idx ? 'bg-green-700 border-green-500 scale-110' : 'bg-gray-800 border-gray-600 hover:border-green-500'}`}
            disabled={phase === 'showing'}
            suppressHydrationWarning
          >{item}</button>
        ))}
      </div>
      <p className="text-gray-500 text-xs italic">Shrek&apos;s swamp has a specific order. Learn it.</p>
    </div>
  );
}

// 4. Precise slider
function StepPreciseSlider({ stepNum, total, target, label, onComplete }: { stepNum: number; total: number; target: number; label: string; onComplete: () => void }) {
  const [value, setValue] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [failed, setFailed] = useState(false);
  const tolerance = 2;

  const handleSubmit = () => {
    if (Math.abs(value - target) <= tolerance) {
      setSubmitted(true);
      setTimeout(() => onComplete(), 500);
    } else {
      setFailed(true);
      setTimeout(() => setFailed(false), 1000);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">{label}</p>
      <p className="text-yellow-400 font-bold text-lg">Target: {target}% <span className="text-gray-400 text-sm font-normal">(±{tolerance}%)</span></p>
      <div className="text-4xl font-extrabold font-mono text-white">{value}%</div>
      <input type="range" min={0} max={100} value={value}
        onChange={(e) => { setValue(parseInt(e.target.value)); setFailed(false); }}
        className="w-full h-4 rounded-full appearance-none cursor-pointer accent-green-500"
        style={{ background: `linear-gradient(to right, #16a34a ${value}%, #374151 ${value}%)` }}
        suppressHydrationWarning />
      <div className="flex justify-between w-full text-xs text-gray-500"><span>0%</span><span>100%</span></div>
      {failed && <p className="text-red-400 text-sm font-bold animate-bounce">Not precise enough. Shrek demands {target}%.</p>}
      {submitted && <p className="text-green-400 font-bold">✓ Precise enough for Shrek!</p>}
      <button onClick={handleSubmit} className="bg-green-700 hover:bg-green-600 text-white font-bold px-6 py-2 rounded-lg transition-colors" suppressHydrationWarning>
        Lock In
      </button>
    </div>
  );
}

// 5. Moving target
function StepMovingTarget({ stepNum, total, needed, onComplete }: { stepNum: number; total: number; needed: number; onComplete: () => void }) {
  const [count, setCount] = useState(0);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [flash, setFlash] = useState(false);
  const moveRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    moveRef.current = setInterval(() => {
      setPos({ x: 10 + Math.random() * 80, y: 10 + Math.random() * 80 });
    }, 900);
    return () => { if (moveRef.current) clearInterval(moveRef.current); };
  }, []);

  const handleClick = () => {
    const next = count + 1;
    setCount(next);
    setFlash(true);
    setTimeout(() => setFlash(false), 150);
    if (next >= needed) {
      if (moveRef.current) clearInterval(moveRef.current);
      setTimeout(() => onComplete(), 400);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">
        Click Shrek <span className="text-yellow-400 font-bold">{needed} times</span> — he keeps moving!
      </p>
      <div className={`text-4xl font-extrabold ${flash ? 'text-green-400' : 'text-white'}`}>{count}/{needed}</div>
      <div className="relative w-full bg-gray-800 border-2 border-gray-600 rounded-xl overflow-hidden" style={{ height: 220 }}>
        <button
          onClick={handleClick}
          className="absolute transition-all duration-700 ease-in-out select-none hover:scale-110 active:scale-90"
          style={{ left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%, -50%)' }}
          suppressHydrationWarning
        >
          <ShrekFace size={52} />
        </button>
      </div>
      <p className="text-gray-500 text-xs italic">Shrek won&apos;t stay still. He never does.</p>
    </div>
  );
}

// 6. Type quote exactly — with paste detection (NO quotation marks shown)
function StepTypeQuote({ stepNum, total, quote, onComplete, onPaste }: { stepNum: number; total: number; quote: string; onComplete: () => void; onPaste: () => void }) {
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);
  const [attempts, setAttempts] = useState(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim().toLowerCase() === quote.toLowerCase()) { onComplete(); }
    else { setError(true); setAttempts(a => a + 1); setTimeout(() => setError(false), 1000); }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    onPaste();
  };

  const correct = input.length > 0 && quote.startsWith(input);

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">Type this <span className="text-yellow-400 font-bold">exactly</span> — every character, every space:</p>
      <div className="bg-gray-800 border border-green-700 rounded-xl px-5 py-4 w-full">
        <p className="text-green-400 text-base font-bold italic break-words">{quote}</p>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 w-full" suppressHydrationWarning>
        <input type="text" value={input}
          onChange={(e) => { setInput(e.target.value); setError(false); }}
          onPaste={handlePaste}
          placeholder="Type here..."
          className={`bg-black border text-white rounded-lg px-4 py-3 w-full focus:outline-none focus:ring-2 text-sm transition-all ${error ? 'border-red-500 focus:ring-red-500' : correct ? 'border-green-500 focus:ring-green-500' : 'border-gray-600 focus:ring-green-500'} ${error ? 'animate-bounce' : ''}`}
          autoFocus suppressHydrationWarning />
        {error && <p className="text-red-400 text-xs text-center">Not exact. Punctuation and capitalisation matter.</p>}
        <button type="submit" className="bg-green-700 hover:bg-green-600 text-white font-bold py-2 rounded-lg transition-colors" suppressHydrationWarning>Submit</button>
      </form>
    </div>
  );
}

// 7. Trivia
function StepTrivia({ stepNum, total, question, correct, options, onComplete }: { stepNum: number; total: number; question: string; correct: string; options: string[]; onComplete: () => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const [attempts, setAttempts] = useState(0);

  const handlePick = (item: string) => {
    setSelected(item);
    if (item === correct) { setTimeout(() => onComplete(), 600); }
    else { setWrong(true); setAttempts(a => a + 1); setTimeout(() => { setSelected(null); setWrong(false); }, 900); }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">{question}</p>
      {wrong && <p className="text-red-400 text-sm font-bold animate-bounce">Wrong{attempts > 1 ? ` (${attempts} fails)` : ''}. Have you even seen Shrek?</p>}
      <div className="grid grid-cols-1 gap-3 w-full">
        {options.map((item) => (
          <button key={item} onClick={() => handlePick(item)}
            className={`py-3 rounded-xl font-bold text-sm transition-all border-2 ${selected === item && item === correct ? 'bg-green-600 border-green-400 text-white scale-105' : selected === item ? 'bg-red-800 border-red-500 text-red-200' : 'bg-gray-800 border-gray-600 hover:bg-gray-700 text-gray-200'}`}
            suppressHydrationWarning>{item}</button>
        ))}
      </div>
    </div>
  );
}

// 8. Hold button (standard)
function StepHoldButton({ stepNum, total, seconds, onComplete }: { stepNum: number; total: number; seconds: number; onComplete: () => void }) {
  const [held, setHeld] = useState(0);
  const [holding, setHolding] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const doneRef = useRef(false);
  const ticks = seconds * 10;

  const startHold = () => {
    if (doneRef.current) return;
    setHolding(true);
    intervalRef.current = setInterval(() => {
      setHeld((prev) => {
        const next = prev + 1;
        if (next >= ticks) { clearInterval(intervalRef.current!); doneRef.current = true; setTimeout(() => onComplete(), 400); return ticks; }
        return next;
      });
    }, 100);
  };

  const stopHold = () => {
    if (doneRef.current) return;
    setHolding(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
    setHeld(0);
  };

  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current); }, []);
  const pct = Math.round((held / ticks) * 100);

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">Hold the button for <span className="text-yellow-400 font-bold">{seconds} seconds</span> without releasing</p>
      <div className="w-full bg-gray-700 rounded-full h-4 overflow-hidden">
        <div className="h-4 rounded-full transition-all" style={{ width: `${pct}%`, background: pct === 100 ? '#22c55e' : '#84cc16' }} />
      </div>
      <p className="text-gray-400 text-sm">{pct === 100 ? '✓ Done!' : holding ? `Holding... ${(held / 10).toFixed(1)}s` : 'Press and hold'}</p>
      <button
        onMouseDown={startHold} onMouseUp={stopHold} onMouseLeave={stopHold}
        onTouchStart={startHold} onTouchEnd={stopHold}
        className={`w-32 h-32 rounded-full text-4xl font-extrabold select-none transition-all shadow-2xl flex items-center justify-center ${pct === 100 ? 'bg-green-500 scale-110' : holding ? 'bg-green-700 scale-95' : 'bg-green-600 hover:bg-green-500'}`}
        suppressHydrationWarning
      >🧅</button>
    </div>
  );
}

// 9. Wait timer
function StepWait({ stepNum, total, seconds, messages, onComplete }: { stepNum: number; total: number; seconds: number; messages: string[]; onComplete: () => void }) {
  const [remaining, setRemaining] = useState(seconds);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) { clearInterval(interval); setDone(true); setTimeout(() => onComplete(), 800); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [onComplete]);

  const progress = ((seconds - remaining) / seconds) * 100;
  const msgIndex = Math.floor(((seconds - remaining) / seconds) * messages.length);
  const currentMsg = messages[Math.min(msgIndex, messages.length - 1)];

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">Shrek is verifying your ogre credentials</p>
      <div className={`transition-all ${done ? 'scale-110' : 'animate-bounce'}`}><ShrekFace size={72} /></div>
      <p className="text-green-400 text-sm text-center italic">{done ? 'Shrek approves.' : currentMsg}</p>
      <div className="w-full bg-gray-700 rounded-full h-5 overflow-hidden">
        <div className="h-5 rounded-full transition-all duration-1000" style={{ width: `${progress}%`, background: done ? '#22c55e' : 'linear-gradient(90deg, #4ade80, #16a34a)' }} />
      </div>
      {!done && <p className="text-yellow-400 font-bold text-2xl">{remaining}s</p>}
    </div>
  );
}

// 10. COLOR MATCH
function StepColorMatch({ stepNum, total, label, onComplete }: { stepNum: number; total: number; label: string; onComplete: () => void }) {
  const [target] = useState<[number, number, number]>(() => [
    Math.floor(40 + Math.random() * 180),
    Math.floor(40 + Math.random() * 180),
    Math.floor(40 + Math.random() * 180),
  ]);
  const [r, setR] = useState(128);
  const [g, setG] = useState(128);
  const [b, setB] = useState(128);
  const [failed, setFailed] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const tolerance = 3;

  const userColor = `rgb(${r},${g},${b})`;
  const targetColor = `rgb(${target[0]},${target[1]},${target[2]})`;
  const dr = Math.abs(r - target[0]);
  const dg = Math.abs(g - target[1]);
  const db = Math.abs(b - target[2]);
  const totalDiff = dr + dg + db;
  const closeEnough = dr <= tolerance && dg <= tolerance && db <= tolerance;

  const handleSubmit = () => {
    if (closeEnough) {
      setTimeout(() => onComplete(), 500);
    } else {
      setFailed(true);
      setAttempts((a) => a + 1);
      setTimeout(() => setFailed(false), 1200);
    }
  };

  const warmth = Math.max(0, 100 - Math.round((totalDiff / 765) * 100));

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">{label}</p>
      <p className="text-gray-400 text-xs text-center">
        Adjust R, G, B sliders until your color <span className="text-yellow-400 font-bold">exactly matches</span> the target.<br />
        Tolerance: <span className="text-yellow-400 font-bold">±{tolerance} per channel</span>.
      </p>
      <div className="flex gap-4 w-full justify-center">
        <div className="flex flex-col items-center gap-1">
          <span className="text-gray-400 text-xs font-bold uppercase tracking-widest">Target</span>
          <div className="w-20 h-20 rounded-xl border-4 border-gray-600 shadow-inner" style={{ background: targetColor }} />
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-gray-400 text-xs font-bold uppercase tracking-widest">Yours</span>
          <div className="w-20 h-20 rounded-xl border-4 border-gray-600 shadow-inner" style={{ background: userColor }} />
          <span className="text-gray-500 text-xs font-mono">{r},{g},{b}</span>
        </div>
      </div>
      <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden">
        <div className="h-2 rounded-full transition-all duration-300" style={{ width: `${warmth}%`, background: warmth > 90 ? '#22c55e' : warmth > 60 ? '#eab308' : '#ef4444' }} />
      </div>
      <p className="text-gray-500 text-xs">{warmth < 30 ? 'Way off.' : warmth < 70 ? 'Getting warmer...' : warmth < 95 ? 'Close...' : 'Almost there!'}</p>
      <div className="flex flex-col gap-3 w-full">
        {([['R', r, setR, '#ef4444'], ['G', g, setG, '#22c55e'], ['B', b, setB, '#3b82f6']] as [string, number, React.Dispatch<React.SetStateAction<number>>, string][]).map(([ch, val, setter, color]) => (
          <div key={ch} className="flex items-center gap-3">
            <span className="text-xs font-black w-4 text-center" style={{ color }}>{ch}</span>
            <input type="range" min={0} max={255} value={val}
              onChange={(e) => setter(parseInt(e.target.value))}
              className="flex-1 h-3 rounded-full appearance-none cursor-pointer"
              style={{ background: `linear-gradient(to right, ${color} ${Math.round((val / 255) * 100)}%, #374151 ${Math.round((val / 255) * 100)}%)` }}
              suppressHydrationWarning />
            <span className="text-gray-400 font-mono text-xs w-8 text-right">{val}</span>
          </div>
        ))}
      </div>
      {failed && <p className="text-red-400 text-sm font-bold animate-bounce">{attempts < 5 ? `Not close enough (${attempts} attempts).` : `${attempts} failed attempts. Keep trying.`}</p>}
      {closeEnough && <p className="text-green-400 text-sm font-bold animate-pulse">✓ Close enough! Lock it in.</p>}
      <button onClick={handleSubmit} className={`font-bold px-6 py-2 rounded-lg transition-colors text-white ${closeEnough ? 'bg-green-600 hover:bg-green-500' : 'bg-gray-700 hover:bg-gray-600'}`} suppressHydrationWarning>
        Lock In Color
      </button>
    </div>
  );
}

// 11. Oath / exact text — with paste detection (NO quotation marks shown)
function StepOath({ stepNum, total, oath, hint, onComplete, onPaste }: { stepNum: number; total: number; oath: string; hint: string; onComplete: () => void; onPaste: () => void }) {
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);
  const [shake, setShake] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim().toLowerCase() === oath.toLowerCase()) { onComplete(); }
    else { setError(true); setShake(true); setTimeout(() => setShake(false), 500); }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    onPaste();
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <ShrekFace size={60} />
      <p className="text-white text-base text-center font-medium">{hint}</p>
      <div className="bg-gray-800 border border-yellow-600 rounded-xl px-5 py-4 text-center w-full">
        <p className="text-yellow-300 text-base font-bold italic">{oath}</p>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 w-full" suppressHydrationWarning>
        <input type="text" value={input}
          onChange={(e) => { setInput(e.target.value); setError(false); }}
          onPaste={handlePaste}
          placeholder="Type the oath..."
          className={`bg-black border text-white rounded-lg px-4 py-3 w-full focus:outline-none focus:ring-2 focus:ring-yellow-500 text-sm transition-all ${error ? 'border-red-500' : 'border-gray-600'} ${shake ? 'animate-bounce' : ''}`}
          autoFocus suppressHydrationWarning />
        {error && <p className="text-red-400 text-xs text-center">The swamp rejects you.</p>}
        <button type="submit" className="bg-yellow-600 hover:bg-yellow-500 text-black font-extrabold py-2 rounded-lg transition-colors" suppressHydrationWarning>🧅 Swear It</button>
      </form>
    </div>
  );
}

// 12. Count clicks on Shrek
function StepCountClicks({ stepNum, total, needed, label, onComplete }: { stepNum: number; total: number; needed: number; label: string; onComplete: () => void }) {
  const [count, setCount] = useState(0);
  const [flash, setFlash] = useState(false);

  const handleClick = () => {
    const next = count + 1;
    setCount(next);
    setFlash(true);
    setTimeout(() => setFlash(false), 150);
    if (next >= needed) setTimeout(() => onComplete(), 400);
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">Click Shrek <span className="text-yellow-400 font-bold">{needed} times</span></p>
      <p className="text-gray-400 text-sm text-center italic">{label}</p>
      <div className={`text-5xl font-extrabold transition-all ${flash ? 'text-green-400 scale-125' : 'text-white'}`}>{count}/{needed}</div>
      <button onClick={handleClick}
        className={`rounded-full p-2 transition-all select-none ${flash ? 'scale-110' : 'hover:scale-105 active:scale-95'}`}
        suppressHydrationWarning>
        <ShrekFace size={96} />
      </button>
    </div>
  );
}

// 13. Find Shrek among impostors
function StepFindShrek({ stepNum, total, gridSize, onComplete }: { stepNum: number; total: number; gridSize: number; onComplete: () => void }) {
  const [wrong, setWrong] = useState(false);
  const [correctIdx] = useState(() => Math.floor(Math.random() * gridSize));
  const fakeEmojis = ['🥦', '🥕', '🌽', '🍄', '🧄', '🌰', '🫑', '🥬', '🫒', '🌶️', '🥑', '🍆'];

  const handleClick = (idx: number) => {
    if (idx === correctIdx) { setTimeout(() => onComplete(), 400); }
    else { setWrong(true); setTimeout(() => setWrong(false), 700); }
  };

  const cols = gridSize <= 9 ? 3 : 4;

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">Find and click <span className="text-yellow-400 font-bold">Shrek</span> among {gridSize - 1} impostors</p>
      {wrong && <p className="text-red-400 text-sm font-bold animate-bounce">That&apos;s not Shrek!</p>}
      <div className="grid gap-2 w-full" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
        {Array.from({ length: gridSize }).map((_, idx) => (
          <button key={idx} onClick={() => handleClick(idx)}
            className="bg-gray-800 border-2 border-gray-600 hover:border-green-500 rounded-xl p-2 flex items-center justify-center transition-all hover:scale-105 active:scale-95"
            suppressHydrationWarning>
            {idx === correctIdx ? <ShrekFace size={44} /> : <span className="text-3xl">{fakeEmojis[idx % fakeEmojis.length]}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

// Watch Video step
function StepWatchVideo({ stepNum, total, videoId, controls = true, onComplete }: { stepNum: number; total: number; videoId: string; controls?: boolean; onComplete: () => void }) {
  const [watched, setWatched] = useState(false);
  const iframeRef = React.useRef<HTMLIFrameElement>(null);

  React.useEffect(() => {
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    const firstScript = document.getElementsByTagName('script')[0];
    firstScript.parentNode?.insertBefore(tag, firstScript);

    let player: { destroy: () => void } | null = null;

    const onYTReady = () => {
      player = new window.YT.Player(`yt-player-${stepNum}`, {
        events: {
          onStateChange: (event: { data: number }) => {
            if (event.data === window.YT.PlayerState.ENDED) {
              setWatched(true);
            }
          },
        },
      });
    };

    if (window.YT && window.YT.Player) {
      onYTReady();
    } else {
      (window as unknown as Record<string, unknown>).onYouTubeIframeAPIReady = onYTReady;
    }

    return () => {
      player?.destroy();
    };
  }, [stepNum]);

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">
        Watch this <span className="text-yellow-400 font-bold">entire video</span> to continue
      </p>
      <p className="text-gray-400 text-xs text-center">The Next button unlocks only when the video ends. No skipping.</p>
      <div className="w-full aspect-video rounded-xl overflow-hidden border-2 border-gray-600">
        <iframe
          id={`yt-player-${stepNum}`}
          ref={iframeRef}
          width="100%"
          height="100%"
          src={`https://www.youtube.com/embed/${videoId}?si=fS_44zsbElxLJzCj&enablejsapi=1&controls=${controls ? 1 : 0}`}
          title="YouTube video player"
          frameBorder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
      {watched ? (
        <button
          onClick={() => onComplete()}
          className="bg-green-600 hover:bg-green-500 text-white font-black px-8 py-3 rounded-xl text-lg transition-colors"
          suppressHydrationWarning
        >
          ✓ Next Step
        </button>
      ) : (
        <p className="text-gray-500 text-sm italic animate-pulse">Finish watching to unlock the next step...</p>
      )}
    </div>
  );
}

// 14. Approval click
function StepApproval({ stepNum, total, message, onComplete }: { stepNum: number; total: number; message: string; onComplete: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">{message}</p>
      <button onClick={() => onComplete()} className="rounded-full p-3 hover:scale-110 active:scale-95 transition-all select-none" suppressHydrationWarning>
        <ShrekFace size={110} />
      </button>
      <p className="text-gray-500 text-xs italic">Click Shrek to continue</p>
    </div>
  );
}
// 22. Math Sort — sort 9 math expressions from least to greatest
interface MathExpr { label: string; value: number; display: string; }

const MATH_EXPR_POOLS: MathExpr[][] = [
  [
    { label: 'log₂(16)', value: 4, display: 'log₂(16)' },
    { label: '6!', value: 720, display: '6!' },
    { label: '√7', value: Math.sqrt(7), display: '√7' },
    { label: 'e³', value: Math.E ** 3, display: 'e³' },
    { label: '∫₂⁸ x dx', value: 30, display: '∫₂⁸ x dx' },
    { label: '∑ᵢ₌₂³ i', value: 5, display: '∑ᵢ₌₂³ i' },
    { label: '12/15', value: 0.8, display: '12/15' },
    { label: '2π/2', value: Math.PI, display: '2π/2' },
    { label: '3²', value: 9, display: '3²' },
  ],
  [
    { label: 'ln(e⁵)', value: 5, display: 'ln(e⁵)' },
    { label: '4!', value: 24, display: '4!' },
    { label: '√2', value: Math.sqrt(2), display: '√2' },
    { label: 'π²', value: Math.PI ** 2, display: 'π²' },
    { label: '∫₀¹ x² dx', value: 1 / 3, display: '∫₀¹ x² dx' },
    { label: '∑ₙ₌₁⁴ n', value: 10, display: '∑ₙ₌₁⁴ n' },
    { label: '7/3', value: 7 / 3, display: '7/3' },
    { label: '2⁵', value: 32, display: '2⁵' },
    { label: 'cos(0)', value: 1, display: 'cos(0)' },
  ],
  [
    { label: '5!', value: 120, display: '5!' },
    { label: 'log₁₀(1000)', value: 3, display: 'log₁₀(1000)' },
    { label: '√3', value: Math.sqrt(3), display: '√3' },
    { label: 'e²', value: Math.E ** 2, display: 'e²' },
    { label: '∫₁³ 2x dx', value: 8, display: '∫₁³ 2x dx' },
    { label: '∑ₙ₌₁⁵ 1/n', value: 1 + 1/2 + 1/3 + 1/4 + 1/5, display: '∑ₙ₌₁⁵ 1/n' },
    { label: '11/4', value: 2.75, display: '11/4' },
    { label: '2³', value: 8, display: '2³' },
    { label: 'sin(π/2)', value: 1, display: 'sin(π/2)' },
  ],
];

function shuffleArray<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function StepMathSort({ stepNum, total, onComplete }: { stepNum: number; total: number; onComplete: () => void }) {
  const [pool] = useState<MathExpr[]>(() => {
    const p = MATH_EXPR_POOLS[Math.floor(Math.random() * MATH_EXPR_POOLS.length)];
    return shuffleArray(p);
  });
  const [selected, setSelected] = useState<MathExpr[]>([]);
  const [failed, setFailed] = useState(false);
  const [failMsg, setFailMsg] = useState('');
  const [attempts, setAttempts] = useState(0);

  const sorted = [...pool].sort((a, b) => a.value - b.value);

  const handleClick = (expr: MathExpr) => {
    if (selected.find((s) => s.label === expr.label)) return;
    const next = [...selected, expr];
    const pos = next.length - 1;
    if (next[pos].label !== sorted[pos].label) {
      setFailed(true);
      setAttempts((a) => a + 1);
      setFailMsg(`Wrong order! ${expr.display} is not the ${pos + 1}${pos === 0 ? 'st' : pos === 1 ? 'nd' : pos === 2 ? 'rd' : 'th'} smallest.`);
      setSelected([]);
      setTimeout(() => setFailed(false), 1500);
      return;
    }
    setSelected(next);
    if (next.length === pool.length) {
      setTimeout(() => onComplete(), 600);
    }
  };

  const remaining = pool.filter((e) => !selected.find((s) => s.label === e.label));

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <div className="bg-blue-900 border border-blue-600 rounded-xl px-4 py-3 w-full text-center">
        <p className="text-blue-200 text-sm font-bold">Select all expressions in order of</p>
        <p className="text-white text-xl font-black">least to greatest</p>
      </div>
      <p className="text-gray-400 text-xs text-center">Click them in order from smallest value to largest. One wrong click resets your progress.</p>
      {failed && <p className="text-red-400 text-sm font-bold animate-bounce">{failMsg} {attempts > 1 ? `(${attempts} fails)` : ''}</p>}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2 justify-center">
          <span className="text-gray-500 text-xs">Selected: </span>
          {selected.map((s, i) => (
            <span key={i} className="bg-green-800 border border-green-600 text-green-300 text-xs font-bold px-2 py-1 rounded">{s.display}</span>
          ))}
        </div>
      )}
      <div className="grid grid-cols-3 gap-2 w-full">
        {remaining.map((expr) => (
          <button
            key={expr.label}
            onClick={() => handleClick(expr)}
            className="bg-gray-800 border-2 border-gray-600 hover:border-blue-500 hover:bg-gray-700 rounded-xl p-4 text-white font-bold text-sm transition-all active:scale-95 select-none"
            suppressHydrationWarning
          >
            {expr.display}
          </button>
        ))}
        {selected.map((expr) => (
          <div key={expr.label} className="bg-green-900 border-2 border-green-700 rounded-xl p-4 text-green-400 font-bold text-sm opacity-50 flex items-center justify-center">
            ✓ {expr.display}
          </div>
        ))}
      </div>
      <p className="text-gray-500 text-xs italic">Evaluate each expression to find its numeric value, then click in ascending order.</p>
    </div>
  );
}

// 15. Number sequence — type the next number in a pattern
function StepNumberSequence({ stepNum, total, sequence, next, label, onComplete, onPaste }: { stepNum: number; total: number; sequence: number[]; next: number; label: string; onComplete: () => void; onPaste: () => void }) {
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parseInt(input.trim()) === next) { onComplete(); }
    else { setError(true); setTimeout(() => setError(false), 1000); }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">{label}</p>
      <div className="flex gap-3 justify-center flex-wrap">
        {sequence.map((n, i) => (
          <div key={i} className="bg-gray-800 border border-green-700 rounded-lg px-4 py-2 text-green-400 font-bold text-xl">{n}</div>
        ))}
        <div className="bg-gray-900 border-2 border-yellow-500 rounded-lg px-4 py-2 text-yellow-400 font-bold text-xl">?</div>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 w-full" suppressHydrationWarning>
        <input type="number" value={input}
          onChange={(e) => { setInput(e.target.value); setError(false); }}
          onPaste={(e) => { e.preventDefault(); onPaste(); }}
          placeholder="What comes next?"
          className={`bg-black border text-white rounded-lg px-4 py-3 w-full focus:outline-none focus:ring-2 text-center text-xl font-bold ${error ? 'border-red-500 focus:ring-red-500' : 'border-gray-600 focus:ring-green-500'}`}
          autoFocus suppressHydrationWarning />
        {error && <p className="text-red-400 text-xs text-center">Wrong. Think harder.</p>}
        <button type="submit" className="bg-green-700 hover:bg-green-600 text-white font-bold py-2 rounded-lg" suppressHydrationWarning>Submit</button>
      </form>
    </div>
  );
}

// 16. Balance meter — keep a needle in the green zone by clicking left/right
function StepBalanceMeter({ stepNum, total, onComplete }: { stepNum: number; total: number; onComplete: () => void }) {
  const [pos, setPos] = useState(50);
  const [held, setHeld] = useState(0);
  const [success, setSuccess] = useState(false);
  const driftRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const holdRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const doneRef = useRef(false);
  const ZONE = { min: 42, max: 58 };
  const HOLD_NEEDED = 30; // 3 seconds in green

  useEffect(() => {
    driftRef.current = setInterval(() => {
      setPos((p) => {
        const drift = (Math.random() - 0.48) * 3;
        return Math.max(0, Math.min(100, p + drift));
      });
    }, 100);
    return () => { if (driftRef.current) clearInterval(driftRef.current); };
  }, []);

  useEffect(() => {
    holdRef.current = setInterval(() => {
      setPos((p) => {
        if (p >= ZONE.min && p <= ZONE.max && !doneRef.current) {
          setHeld((h) => {
            const next = h + 1;
            if (next >= HOLD_NEEDED) {
              doneRef.current = true;
              setSuccess(true);
              setTimeout(() => onComplete(), 800);
            }
            return next;
          });
        } else {
          setHeld(0);
        }
        return p;
      });
    }, 100);
    return () => { if (holdRef.current) clearInterval(holdRef.current); };
  }, [onComplete]);

  const nudge = (dir: number) => setPos((p) => Math.max(0, Math.min(100, p + dir * 5)));

  const inZone = pos >= ZONE.min && pos <= ZONE.max;

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">Keep the needle in the <span className="text-green-400 font-bold">green zone</span> for 3 seconds</p>
      <p className="text-gray-400 text-xs text-center">The needle drifts on its own. Use the buttons to balance it.</p>
      <div className="relative w-full h-10 bg-gray-800 rounded-full overflow-hidden border-2 border-gray-600">
        <div className="absolute inset-y-0 rounded-full bg-green-900 opacity-60" style={{ left: `${ZONE.min}%`, width: `${ZONE.max - ZONE.min}%` }} />
        <div className="absolute top-1 bottom-1 w-2 rounded-full transition-all duration-100" style={{ left: `calc(${pos}% - 4px)`, background: inZone ? '#22c55e' : '#ef4444', boxShadow: inZone ? '0 0 8px #22c55e' : '0 0 8px #ef4444' }} />
      </div>
      <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
        <div className="h-2 rounded-full transition-all duration-100 bg-green-500" style={{ width: `${(held / HOLD_NEEDED) * 100}%` }} />
      </div>
      <p className="text-gray-400 text-xs">{success ? '✓ Balanced!' : inZone ? `Holding... ${((held / HOLD_NEEDED) * 3).toFixed(1)}s` : 'Out of zone — balance it!'}</p>
      <div className="flex gap-6">
        <button onMouseDown={() => nudge(-1)} className="bg-blue-700 hover:bg-blue-600 text-white font-extrabold w-16 h-16 rounded-full text-2xl select-none" suppressHydrationWarning>◀</button>
        <button onMouseDown={() => nudge(1)} className="bg-blue-700 hover:bg-blue-600 text-white font-extrabold w-16 h-16 rounded-full text-2xl select-none" suppressHydrationWarning>▶</button>
      </div>
    </div>
  );
}

// 17. Countdown click — click exactly when the countdown hits 0
function StepCountdownClick({ stepNum, total, onComplete }: { stepNum: number; total: number; onComplete: () => void }) {
  const [count, setCount] = useState(5);
  const [phase, setPhase] = useState<'counting' | 'result'>('counting');
  const [clickedAt, setClickedAt] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const startRef = useRef(Date.now());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    startRef.current = Date.now();
    intervalRef.current = setInterval(() => {
      setCount((c) => {
        if (c <= 1) {
          clearInterval(intervalRef.current!);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, []);

  const handleClick = () => {
    if (phase !== 'counting') return;
    if (intervalRef.current) clearInterval(intervalRef.current);
    const elapsed = (Date.now() - startRef.current) / 1000;
    const target = 5;
    const diff = Math.abs(elapsed - target);
    setClickedAt(diff);
    setPhase('result');
    if (diff <= 0.4) {
      setTimeout(() => onComplete(), 800);
    } else {
      setFailed(true);
    }
  };

  const retry = () => {
    setPhase('counting');
    setCount(5);
    setFailed(false);
    setClickedAt(null);
    startRef.current = Date.now();
    intervalRef.current = setInterval(() => {
      setCount((c) => {
        if (c <= 1) { clearInterval(intervalRef.current!); return 0; }
        return c - 1;
      });
    }, 1000);
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">Click Shrek <span className="text-yellow-400 font-bold">exactly when the countdown hits 0</span></p>
      <p className="text-gray-400 text-xs text-center">Within ±0.4 seconds of zero. No early clicks.</p>
      <div className="text-8xl font-black font-mono" style={{ color: count === 0 ? '#22c55e' : count <= 2 ? '#ef4444' : '#eab308' }}>{count}</div>
      {phase === 'result' && (
        <div className="flex flex-col items-center gap-2">
          {failed ? (
            <>
              <p className="text-red-400 font-bold">Off by {clickedAt?.toFixed(2)}s. Need ±0.4s.</p>
              <button onClick={retry} className="bg-green-700 hover:bg-green-600 text-white font-bold px-4 py-2 rounded-lg text-sm" suppressHydrationWarning>Try Again</button>
            </>
          ) : (
            <p className="text-green-400 font-bold text-xl">✓ Perfect timing!</p>
          )}
        </div>
      )}
      {phase === 'counting' && (
        <button onClick={handleClick} className="rounded-full p-2 hover:scale-110 active:scale-90 transition-all select-none" suppressHydrationWarning>
          <ShrekFace size={90} />
        </button>
      )}
    </div>
  );
}

// 18. Word unscramble — unscramble a Shrek-related word
function StepWordUnscramble({ stepNum, total, scrambled, answer, hint, onComplete, onPaste }: { stepNum: number; total: number; scrambled: string; answer: string; hint: string; onComplete: () => void; onPaste: () => void }) {
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);
  const [attempts, setAttempts] = useState(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim().toLowerCase() === answer.toLowerCase()) { onComplete(); }
    else { setError(true); setAttempts(a => a + 1); setTimeout(() => setError(false), 1000); }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">Unscramble this word:</p>
      <div className="flex gap-2 justify-center flex-wrap">
        {scrambled.split('').map((ch, i) => (
          <div key={i} className="bg-green-900 border-2 border-green-600 rounded-lg w-10 h-10 flex items-center justify-center text-green-300 font-black text-xl uppercase">{ch}</div>
        ))}
      </div>
      <p className="text-gray-400 text-xs italic text-center">Hint: {hint}</p>
      {attempts >= 3 && <p className="text-yellow-600 text-xs">Still stuck? It has {answer.length} letters.</p>}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 w-full" suppressHydrationWarning>
        <input type="text" value={input}
          onChange={(e) => { setInput(e.target.value); setError(false); }}
          onPaste={(e) => { e.preventDefault(); onPaste(); }}
          placeholder="Your answer..."
          className={`bg-black border text-white rounded-lg px-4 py-3 w-full focus:outline-none focus:ring-2 text-center text-lg font-bold uppercase ${error ? 'border-red-500 focus:ring-red-500' : 'border-gray-600 focus:ring-green-500'}`}
          autoFocus suppressHydrationWarning />
        {error && <p className="text-red-400 text-xs text-center">Wrong{attempts > 1 ? ` (${attempts}x)` : ''}. Keep trying.</p>}
        <button type="submit" className="bg-green-700 hover:bg-green-600 text-white font-bold py-2 rounded-lg" suppressHydrationWarning>Submit</button>
      </form>
    </div>
  );
}

// 19. Pixel art — click the correct cells to draw a pattern
function StepPixelArt({ stepNum, total, pattern, label, onComplete }: { stepNum: number; total: number; pattern: boolean[]; label: string; onComplete: () => void }) {
  const SIZE = 5;
  const [grid, setGrid] = useState<boolean[]>(Array(SIZE * SIZE).fill(false));
  const [failed, setFailed] = useState(false);

  const toggle = (i: number) => setGrid((g) => { const n = [...g]; n[i] = !n[i]; return n; });

  const handleCheck = () => {
    const correct = pattern.every((v, i) => v === grid[i]);
    if (correct) { setTimeout(() => onComplete(), 500); }
    else { setFailed(true); setTimeout(() => setFailed(false), 1000); }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">{label}</p>
      <p className="text-gray-400 text-xs text-center">Click cells to fill them. Match the pattern shown.</p>
      <div className="flex gap-6 justify-center">
        <div className="flex flex-col items-center gap-1">
          <span className="text-gray-400 text-xs font-bold uppercase mb-1">Target</span>
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${SIZE}, 1fr)` }}>
            {pattern.map((v, i) => (
              <div key={i} className={`w-8 h-8 rounded-sm border ${v ? 'bg-green-500 border-green-400' : 'bg-gray-800 border-gray-600'}`} />
            ))}
          </div>
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-gray-400 text-xs font-bold uppercase mb-1">Yours</span>
          <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${SIZE}, 1fr)` }}>
            {grid.map((v, i) => (
              <button key={i} onClick={() => toggle(i)}
                className={`w-8 h-8 rounded-sm border transition-all ${v ? 'bg-green-500 border-green-400' : 'bg-gray-800 border-gray-600 hover:bg-gray-700'}`}
                suppressHydrationWarning />
            ))}
          </div>
        </div>
      </div>
      {failed && <p className="text-red-400 text-sm font-bold animate-bounce">Pattern doesn&apos;t match. Try again.</p>}
      <button onClick={handleCheck} className="bg-green-700 hover:bg-green-600 text-white font-bold px-6 py-2 rounded-lg" suppressHydrationWarning>Check Pattern</button>
    </div>
  );
}

// 20. Morse code — decode a morse message
function StepMorseCode({ stepNum, total, morse, answer, onComplete, onPaste }: { stepNum: number; total: number; morse: string; answer: string; onComplete: () => void; onPaste: () => void }) {
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.trim().toUpperCase() === answer.toUpperCase()) { onComplete(); }
    else { setError(true); setTimeout(() => setError(false), 1000); }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">Decode this Morse code message:</p>
      <div className="bg-gray-800 border border-yellow-700 rounded-xl px-5 py-4 w-full text-center">
        <p className="text-yellow-300 text-lg font-bold font-mono tracking-widest">{morse}</p>
      </div>
      <button onClick={() => setShowHint(!showHint)} className="text-gray-500 text-xs underline" suppressHydrationWarning>
        {showHint ? 'Hide' : 'Show'} Morse reference
      </button>
      {showHint && (
        <div className="bg-gray-900 border border-gray-700 rounded-lg p-3 text-xs text-gray-400 font-mono grid grid-cols-4 gap-1 w-full">
          {['A .-','B -...','C -.-.','D -..','E .','F ..-.','G --.','H ....','I ..','J .---','K -.-','L .-..','M --','N -.','O ---','P .--.','Q --.-','R .-.','S ...','T -','U ..-','V ...-','W .--','X -..-','Y -.--','Z --..'].map(c => <span key={c}>{c}</span>)}
        </div>
      )}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 w-full" suppressHydrationWarning>
        <input type="text" value={input}
          onChange={(e) => { setInput(e.target.value); setError(false); }}
          onPaste={(e) => { e.preventDefault(); onPaste(); }}
          placeholder="Decoded word..."
          className={`bg-black border text-white rounded-lg px-4 py-3 w-full focus:outline-none focus:ring-2 text-center text-lg font-bold uppercase ${error ? 'border-red-500 focus:ring-red-500' : 'border-gray-600 focus:ring-green-500'}`}
          autoFocus suppressHydrationWarning />
        {error && <p className="text-red-400 text-xs text-center">Wrong. Decode more carefully.</p>}
        <button type="submit" className="bg-green-700 hover:bg-green-600 text-white font-bold py-2 rounded-lg" suppressHydrationWarning>Submit</button>
      </form>
    </div>
  );
}

// 21. Double-tap challenge — tap Shrek twice within 500ms
function StepDoubleTap({ stepNum, total, onComplete }: { stepNum: number; total: number; onComplete: () => void }) {
  const [lastTap, setLastTap] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [msg, setMsg] = useState('');
  const [done, setDone] = useState(false);

  const handleClick = () => {
    if (done) return;
    const now = Date.now();
    const diff = now - lastTap;
    if (diff < 500 && diff > 50) {
      setDone(true);
      setMsg('✓ Double-tap detected!');
      setTimeout(() => onComplete(), 600);
    } else if (diff <= 50) {
      setMsg('Too fast! Slow down slightly.');
    } else {
      setAttempts(a => a + 1);
      setMsg(attempts > 0 ? `Too slow (${diff}ms). Need under 500ms between taps.` : 'First tap! Now tap again quickly.');
    }
    setLastTap(now);
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-white text-base text-center font-medium">Double-tap Shrek — both taps within <span className="text-yellow-400 font-bold">500ms</span></p>
      <p className="text-gray-400 text-xs text-center">Two quick taps. Not one. Not three. Two.</p>
      {msg && <p className={`text-sm font-bold ${done ? 'text-green-400' : 'text-yellow-400'}`}>{msg}</p>}
      <button onClick={handleClick} className="rounded-full p-2 hover:scale-105 active:scale-90 transition-all select-none" suppressHydrationWarning>
        <ShrekFace size={100} />
      </button>
    </div>
  );
}

// ─── Chess Engine ────────────────────────────────────────────────────────────

type PieceType = 'K' | 'Q' | 'R' | 'B' | 'N' | 'P';
type PieceColor = 'w' | 'b';
interface ChessPiece { type: PieceType; color: PieceColor; }
type ChessBoard = (ChessPiece | null)[][];

interface ChessMove { from: [number, number]; to: [number, number]; promotion?: PieceType; }

const PIECE_VALUES: Record<PieceType, number> = { K: 20000, Q: 900, R: 500, B: 330, N: 320, P: 100 };

// Piece-square tables for positional evaluation
const PST: Record<PieceType, number[][]> = {
  P: [
    [0,0,0,0,0,0,0,0],
    [50,50,50,50,50,50,50,50],
    [10,10,20,30,30,20,10,10],
    [5,5,10,25,25,10,5,5],
    [0,0,0,20,20,0,0,0],
    [5,-5,-10,0,0,-10,-5,5],
    [5,10,10,-20,-20,10,10,5],
    [0,0,0,0,0,0,0,0],
  ],
  N: [
    [-50,-40,-30,-30,-30,-30,-40,-50],
    [-40,-20,0,0,0,0,-20,-40],
    [-30,0,10,15,15,10,0,-30],
    [-30,5,15,20,20,15,5,-30],
    [-30,0,15,20,20,15,0,-30],
    [-30,5,10,15,15,10,5,-30],
    [-40,-20,0,5,5,0,-20,-40],
    [-50,-40,-30,-30,-30,-30,-40,-50],
  ],
  B: [
    [-20,-10,-10,-10,-10,-10,-10,-20],
    [-10,0,0,0,0,0,0,-10],
    [-10,0,5,10,10,5,0,-10],
    [-10,5,5,10,10,5,5,-10],
    [-10,0,10,10,10,10,0,-10],
    [-10,10,10,10,10,10,10,-10],
    [-10,5,0,0,0,0,5,-10],
    [-20,-10,-10,-10,-10,-10,-10,-20],
  ],
  R: [
    [0,0,0,0,0,0,0,0],
    [5,10,10,10,10,10,10,5],
    [-5,0,0,0,0,0,0,-5],
    [-5,0,0,0,0,0,0,-5],
    [-5,0,0,0,0,0,0,-5],
    [-5,0,0,0,0,0,0,-5],
    [-5,0,0,0,0,0,0,-5],
    [0,0,0,5,5,0,0,0],
  ],
  Q: [
    [-20,-10,-10,-5,-5,-10,-10,-20],
    [-10,0,0,0,0,0,0,-10],
    [-10,0,5,5,5,5,0,-10],
    [-5,0,5,5,5,5,0,-5],
    [0,0,5,5,5,5,0,-5],
    [-10,5,5,5,5,5,0,-10],
    [-10,0,5,0,0,0,0,-10],
    [-20,-10,-10,-5,-5,-10,-10,-20],
  ],
  K: [
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-20,-30,-30,-40,-40,-30,-30,-20],
    [-10,-20,-20,-20,-20,-20,-20,-10],
    [20,20,0,0,0,0,20,20],
    [20,30,10,0,0,10,30,20],
  ],
};

function initBoard(): ChessBoard {
  const b: ChessBoard = Array(8).fill(null).map(() => Array(8).fill(null));
  const backRank: PieceType[] = ['R','N','B','Q','K','B','N','R'];
  for (let c = 0; c < 8; c++) {
    b[0][c] = { type: backRank[c], color: 'b' };
    b[1][c] = { type: 'P', color: 'b' };
    b[6][c] = { type: 'P', color: 'w' };
    b[7][c] = { type: backRank[c], color: 'w' };
  }
  return b;
}

function cloneBoard(b: ChessBoard): ChessBoard {
  return b.map(row => row.map(cell => cell ? { ...cell } : null));
}

function isInBounds(r: number, c: number) { return r >= 0 && r < 8 && c >= 0 && c < 8; }

function getPseudoMoves(board: ChessBoard, r: number, c: number): [number, number][] {
  const piece = board[r][c];
  if (!piece) return [];
  const moves: [number, number][] = [];
  const { type, color } = piece;
  const opp = color === 'w' ? 'b' : 'w';

  const slide = (dr: number, dc: number) => {
    let nr = r + dr, nc = c + dc;
    while (isInBounds(nr, nc)) {
      if (board[nr][nc]) {
        if (board[nr][nc]!.color === opp) moves.push([nr, nc]);
        break;
      }
      moves.push([nr, nc]);
      nr += dr; nc += dc;
    }
  };

  if (type === 'P') {
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    if (isInBounds(r + dir, c) && !board[r + dir][c]) {
      moves.push([r + dir, c]);
      if (r === startRow && !board[r + 2 * dir][c]) moves.push([r + 2 * dir, c]);
    }
    for (const dc of [-1, 1]) {
      if (isInBounds(r + dir, c + dc) && board[r + dir][c + dc]?.color === opp) moves.push([r + dir, c + dc]);
    }
  } else if (type === 'N') {
    for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
      let nr = r + dr, nc = c + dc;
      if (isInBounds(nr, nc) && board[nr][nc]?.color !== color) moves.push([nr, nc]);
    }
  } else if (type === 'B') {
    for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1]]) slide(dr, dc);
  } else if (type === 'R') {
    for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) slide(dr, dc);
  } else if (type === 'Q') {
    for (const [dr, dc] of [[-1,-1],[-1,1],[1,-1],[1,1],[-1,0],[1,0],[0,-1],[0,1]]) slide(dr, dc);
  } else if (type === 'K') {
    for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) {
      let nr = r + dr, nc = c + dc;
      if (isInBounds(nr, nc) && board[nr][nc]?.color !== color) moves.push([nr, nc]);
    }
  }
  return moves;
}

function applyMove(board: ChessBoard, move: ChessMove): ChessBoard {
  const nb = cloneBoard(board);
  const piece = nb[move.from[0]][move.from[1]]!;
  nb[move.to[0]][move.to[1]] = move.promotion ? { type: move.promotion, color: piece.color } : piece;
  nb[move.from[0]][move.from[1]] = null;
  return nb;
}

function findKing(board: ChessBoard, color: PieceColor): [number, number] | null {
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if (board[r][c]?.type === 'K' && board[r][c]?.color === color) return [r, c];
  }
  return null;
}

function isSquareAttacked(board: ChessBoard, r: number, c: number, byColor: PieceColor): boolean {
  for (let pr = 0; pr < 8; pr++) for (let pc = 0; pc < 8; pc++) {
    if (board[pr][pc]?.color === byColor) {
      const moves = getPseudoMoves(board, pr, pc);
      if (moves.some(([mr, mc]) => mr === r && mc === c)) return true;
    }
  }
  return false;
}

function isInCheck(board: ChessBoard, color: PieceColor): boolean {
  const king = findKing(board, color);
  if (!king) return true;
  const opp = color === 'w' ? 'b' : 'w';
  return isSquareAttacked(board, king[0], king[1], opp);
}

function getLegalMoves(board: ChessBoard, color: PieceColor): ChessMove[] {
  const moves: ChessMove[] = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if (board[r][c]?.color !== color) continue;
    const targets = getPseudoMoves(board, r, c);
    for (const [tr, tc] of targets) {
      const move: ChessMove = { from: [r, c], to: [tr, tc] };
      // Pawn promotion
      if (board[r][c]?.type === 'P' && (tr === 0 || tr === 7)) {
        for (const promo of ['Q', 'R', 'B', 'N'] as PieceType[]) {
          const pm: ChessMove = { ...move, promotion: promo };
          const nb = applyMove(board, pm);
          if (!isInCheck(nb, color)) moves.push(pm);
        }
        continue;
      }
      const nb = applyMove(board, move);
      if (!isInCheck(nb, color)) moves.push(move);
    }
  }
  return moves;
}

function evaluateBoard(board: ChessBoard): number {
  let score = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = board[r][c];
    if (!p) continue;
    const pst = PST[p.type];
    const pstVal = p.color === 'b' ? pst[r][c] : pst[7 - r][c];
    const val = PIECE_VALUES[p.type] + pstVal;
    score += p.color === 'b' ? val : -val;
  }
  return score;
}

function minimax(board: ChessBoard, depth: number, alpha: number, beta: number, maximizing: boolean): number {
  if (depth === 0) return evaluateBoard(board);
  let color: PieceColor = maximizing ? 'b' : 'w';
  const moves = getLegalMoves(board, color);
  if (moves.length === 0) {
    if (isInCheck(board, color)) return maximizing ? -99999 + depth : 99999 - depth;
    return 0; // stalemate
  }
  if (maximizing) {
    let best = -Infinity;
    for (const move of moves) {
      const nb = applyMove(board, move);
      best = Math.max(best, minimax(nb, depth - 1, alpha, beta, false));
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const move of moves) {
      const nb = applyMove(board, move);
      best = Math.min(best, minimax(nb, depth - 1, alpha, beta, true));
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

function getBestMove(board: ChessBoard, depth: number): ChessMove | null {
  const moves = getLegalMoves(board, 'b');
  if (moves.length === 0) return null;
  let bestScore = -Infinity;
  let bestMove = moves[0];
  for (const move of moves) {
    const nb = applyMove(board, move);
    let score = minimax(nb, depth - 1, -Infinity, Infinity, false);
    if (score > bestScore) { bestScore = score; bestMove = move; }
  }
  return bestMove;
}

const PIECE_UNICODE: Record<PieceColor, Record<PieceType, string>> = {
  w: { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙' },
  b: { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' },
};

// SVG chess pieces for crisp rendering
function ChessPieceSVG({ type, color, size = 44 }: { type: PieceType; color: PieceColor; size?: number }) {
  const fill = color === 'w' ? '#ffffff' : '#1a1a1a';
  const stroke = color === 'w' ? '#1a1a1a' : '#ffffff';
  const sw = 1.5;

  const paths: Record<PieceType, React.ReactNode> = {
    K: (
      <>
        <rect x="14" y="4" width="4" height="10" fill={fill} stroke={stroke} strokeWidth={sw} rx="1"/>
        <rect x="10" y="7" width="12" height="4" fill={fill} stroke={stroke} strokeWidth={sw} rx="1"/>
        <polygon points="8,28 10,16 22,16 24,28" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round"/>
        <rect x="6" y="28" width="20" height="5" fill={fill} stroke={stroke} strokeWidth={sw} rx="2"/>
      </>
    ),
    Q: (
      <>
        <circle cx="16" cy="6" r="3" fill={fill} stroke={stroke} strokeWidth={sw}/>
        <circle cx="7" cy="9" r="2.5" fill={fill} stroke={stroke} strokeWidth={sw}/>
        <circle cx="25" cy="9" r="2.5" fill={fill} stroke={stroke} strokeWidth={sw}/>
        <polygon points="4,28 7,11 16,18 25,11 28,28" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round"/>
        <rect x="4" y="28" width="24" height="5" fill={fill} stroke={stroke} strokeWidth={sw} rx="2"/>
      </>
    ),
    R: (
      <>
        <rect x="8" y="4" width="4" height="7" fill={fill} stroke={stroke} strokeWidth={sw} rx="1"/>
        <rect x="14" y="4" width="4" height="7" fill={fill} stroke={stroke} strokeWidth={sw} rx="1"/>
        <rect x="20" y="4" width="4" height="7" fill={fill} stroke={stroke} strokeWidth={sw} rx="1"/>
        <rect x="8" y="10" width="16" height="18" fill={fill} stroke={stroke} strokeWidth={sw} rx="1"/>
        <rect x="6" y="28" width="20" height="5" fill={fill} stroke={stroke} strokeWidth={sw} rx="2"/>
      </>
    ),
    B: (
      <>
        <circle cx="16" cy="6" r="3" fill={fill} stroke={stroke} strokeWidth={sw}/>
        <ellipse cx="16" cy="18" rx="6" ry="10" fill={fill} stroke={stroke} strokeWidth={sw}/>
        <rect x="6" y="28" width="20" height="5" fill={fill} stroke={stroke} strokeWidth={sw} rx="2"/>
        <line x1="13" y1="6" x2="19" y2="6" stroke={stroke} strokeWidth={sw}/>
      </>
    ),
    N: (
      <>
        <path d="M10,28 C10,20 8,16 10,10 C12,6 16,4 20,6 C22,7 22,10 20,12 C24,12 24,16 22,18 C24,18 24,22 22,24 L22,28 Z" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round"/>
        <rect x="8" y="28" width="16" height="5" fill={fill} stroke={stroke} strokeWidth={sw} rx="2"/>
        <circle cx="18" cy="9" r="1.5" fill={stroke}/>
      </>
    ),
    P: (
      <>
        <circle cx="16" cy="8" r="5" fill={fill} stroke={stroke} strokeWidth={sw}/>
        <path d="M12,13 C10,18 10,22 12,26 L20,26 C22,22 22,18 20,13 Z" fill={fill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round"/>
        <rect x="8" y="26" width="16" height="5" fill={fill} stroke={stroke} strokeWidth={sw} rx="2"/>
      </>
    ),
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      style={{ display: 'block', shapeRendering: 'geometricPrecision' }}
    >
      {paths[type]}
    </svg>
  );
}

function StepChess({ stepNum, total, onComplete }: { stepNum: number; total: number; onComplete: () => void }) {
  const [board, setBoard] = useState<ChessBoard>(() => initBoard());
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [legalTargets, setLegalTargets] = useState<[number, number][]>([]);
  const [turn, setTurn] = useState<PieceColor>('w');
  const [status, setStatus] = useState<'playing' | 'check' | 'checkmate' | 'stalemate' | 'won'>('playing');
  const [thinking, setThinking] = useState(false);
  const [lastMove, setLastMove] = useState<ChessMove | null>(null);
  const [moveCount, setMoveCount] = useState(0);

  const DEPTH = 4;

  const handleSquareClick = useCallback((r: number, c: number) => {
    if (turn !== 'w' || thinking || status === 'won' || status === 'checkmate' || status === 'stalemate') return;

    if (selected) {
      const isTarget = legalTargets.some(([tr, tc]) => tr === r && tc === c);
      if (isTarget) {
        // Make move
        const move: ChessMove = { from: selected, to: [r, c] };
        // Auto-promote to queen
        if (board[selected[0]][selected[1]]?.type === 'P' && r === 0) move.promotion = 'Q';
        const nb = applyMove(board, move);
        setBoard(nb);
        setLastMove(move);
        setSelected(null);
        setLegalTargets([]);
        setMoveCount(prev => prev + 1);

        // Check game state after white move
        const blackMoves = getLegalMoves(nb, 'b');
        if (blackMoves.length === 0) {
          if (isInCheck(nb, 'b')) {
            setStatus('won');
            setTimeout(() => onComplete(), 1500);
          } else {
            setStatus('stalemate');
          }
          return;
        }
        setTurn('b');
        setStatus(isInCheck(nb, 'w') ? 'check' : 'playing');

        // AI move
        setThinking(true);
        setTimeout(() => {
          const aiMove = getBestMove(nb, DEPTH);
          if (!aiMove) { setThinking(false); return; }
          const nb2 = applyMove(nb, aiMove);
          setBoard(nb2);
          setLastMove(aiMove);
          setMoveCount(prev => prev + 1);

          const whiteMoves = getLegalMoves(nb2, 'w');
          if (whiteMoves.length === 0) {
            if (isInCheck(nb2, 'w')) setStatus('checkmate');
            else setStatus('stalemate');
          } else {
            setStatus(isInCheck(nb2, 'w') ? 'check' : 'playing');
          }
          setTurn('w');
          setThinking(false);
        }, 50);
        return;
      }
      // Deselect or select new piece
      if (board[r][c]?.color === 'w') {
        setSelected([r, c]);
        const moves = getLegalMoves(board, 'w').filter(m => m.from[0] === r && m.from[1] === c);
        setLegalTargets(moves.map(m => m.to));
      } else {
        setSelected(null);
        setLegalTargets([]);
      }
    } else {
      if (board[r][c]?.color === 'w') {
        setSelected([r, c]);
        const moves = getLegalMoves(board, 'w').filter(m => m.from[0] === r && m.from[1] === c);
        setLegalTargets(moves.map(m => m.to));
      }
    }
  }, [board, selected, legalTargets, turn, thinking, status, onComplete]);

  const resetGame = () => {
    setBoard(initBoard());
    setSelected(null);
    setLegalTargets([]);
    setTurn('w');
    setStatus('playing');
    setThinking(false);
    setLastMove(null);
    setMoveCount(0);
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div className="text-center">
        <p className="text-gray-400 text-xs mb-1">Step {stepNum} of {total}</p>
        <h3 className="text-white font-black text-xl tracking-wide">Beating Deep Blue</h3>
        <p className="text-gray-400 text-xs mt-1">You play White. Beat the AI to proceed.</p>
      </div>

      {/* Status bar */}
      <div className="text-center text-sm font-bold">
        {status === 'won' && <span className="text-green-400">♔ You won! Kasparov is avenged!</span>}
        {status === 'checkmate' && <span className="text-red-400">♚ Checkmate — Deep Blue wins. Try again.</span>}
        {status === 'stalemate' && <span className="text-yellow-400">Stalemate — draw. Try again.</span>}
        {status === 'check' && turn === 'w' && <span className="text-orange-400">⚠ Your king is in check!</span>}
        {status === 'playing' && thinking && <span className="text-blue-400 animate-pulse">Deep Blue is thinking...</span>}
        {status === 'playing' && !thinking && turn === 'w' && <span className="text-gray-300">Your turn (White)</span>}
        {status === 'playing' && !thinking && turn === 'b' && <span className="text-gray-400">Deep Blue&apos;s turn...</span>}
      </div>

      {/* Board */}
      <div className="border-2 border-gray-600 rounded overflow-hidden shadow-2xl" style={{ userSelect: 'none' }}>
        {board.map((row, r) => (
          <div key={r} className="flex">
            {row.map((piece, c) => {
              const isLight = (r + c) % 2 === 0;
              const isSelected = selected?.[0] === r && selected?.[1] === c;
              const isTarget = legalTargets.some(([tr, tc]) => tr === r && tc === c);
              const isLastFrom = lastMove?.from[0] === r && lastMove?.from[1] === c;
              const isLastTo = lastMove?.to[0] === r && lastMove?.to[1] === c;

              let bg = isLight ? '#f0d9b5' : '#b58863';
              if (isSelected) bg = '#f6f669';
              else if (isLastFrom || isLastTo) bg = isLight ? '#cdd26a' : '#aaa23a';

              return (
                <div
                  key={c}
                  onClick={() => handleSquareClick(r, c)}
                  style={{
                    width: 52, height: 52,
                    backgroundColor: bg,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    cursor: (turn === 'w' && !thinking && piece?.color === 'w') || isTarget ? 'pointer' : 'default',
                    position: 'relative',
                  }}
                >
                  {isTarget && (
                    <div style={{
                      position: 'absolute',
                      width: piece ? '100%' : 24, height: piece ? '100%' : 24,
                      borderRadius: piece ? 0 : '50%',
                      backgroundColor: piece ? 'rgba(0,0,0,0.3)' : 'rgba(0,0,0,0.25)',
                      border: piece ? '3px solid rgba(0,0,0,0.4)' : 'none',
                      boxSizing: 'border-box',
                    }} />
                  )}
                  {piece && (
                    <div style={{ zIndex: 1, position: 'relative' }}>
                      <ChessPieceSVG type={piece.type} color={piece.color} size={44} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between w-full max-w-[416px]">
        <button
          onClick={resetGame}
          className="text-gray-400 hover:text-white transition-colors p-1"
          title="Reset game"
          suppressHydrationWarning
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
        <span className="text-gray-500 text-xs">Move {moveCount}</span>
        {status === 'won' && (
          <button
            onClick={onComplete}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-1.5 rounded text-sm transition-colors"
            suppressHydrationWarning
          >
            Verify
          </button>
        )}
        {status !== 'won' && <div className="w-16" />}
      </div>
    </div>
  );
}

// ─── Step Ogreness (Rule-Based Ogre Judge — no external API) ─────────────────

// ── Keyword scoring ──────────────────────────────────────────────────────────
const OGRE_KEYWORDS: Array<{ words: string[]; score: number }> = [
  { words: ['swamp', 'bog', 'marsh', 'fen'], score: 4 },
  { words: ['onion', 'onions', 'layers'], score: 4 },
  { words: ['mud', 'muddy', 'muck', 'sludge'], score: 3 },
  { words: ['solitude', 'alone', 'privacy', 'leave me alone', 'get out'], score: 3 },
  { words: ['misunderstood', 'judged', 'judging', 'nobody understands'], score: 3 },
  { words: ['ogre', 'ogres', 'ogreness'], score: 3 },
  { words: ['shrek', 'donkey', 'fiona', 'farquaad', 'puss'], score: 2 },
  { words: ['roar', 'growl', 'grunt', 'grumble'], score: 2 },
  { words: ['stink', 'smell', 'stench', 'odor', 'odour'], score: 2 },
  { words: ['cave', 'den', 'lair', 'hut', 'cottage'], score: 2 },
  { words: ['forest', 'woods', 'trees', 'nature', 'wilderness'], score: 1 },
  { words: ['hate', 'despise', 'loathe', 'detest'], score: 1 },
  { words: ['visitor', 'visitors', 'intruder', 'trespasser'], score: 2 },
  { words: ['earwax', 'wax', 'candle', 'ear'], score: 3 },
  { words: ['philosophy', 'wisdom', 'truth', 'meaning'], score: 1 },
];

// ── Anti-ogre keywords that LOWER ogreness ───────────────────────────────────
const BAD_KEYWORDS: Array<{ patterns: string[]; penalty: number }> = [
  // Denying being an ogre
  { patterns: ["i'm not an ogre", "im not an ogre", "i am not an ogre", "not an ogre", "not a ogre"], penalty: 5 },
  // Self-introductions
  { patterns: ["i'm bob", "im bob", "i am bob", "my name is", "i'm called", "im called", "call me", "hi i'm", "hi im", "hello i'm", "hello im", "hey i'm", "hey im", "i'm just", "im just a human", "i'm a human", "im a human", "i'm a person", "im a person"], penalty: 4 },
  // Politeness / non-ogre behavior
  { patterns: ["please", "thank you", "thanks", "sorry", "excuse me", "pardon me", "i apologize", "forgive me"], penalty: 3 },
  // Claiming to be something else
  { patterns: ["i'm a wizard", "im a wizard", "i'm a knight", "im a knight", "i'm a princess", "im a princess", "i'm a prince", "im a prince", "i'm a fairy", "im a fairy", "i'm human", "im human"], penalty: 4 },
  // Completely off-topic / small talk
  { patterns: ["how are you", "how's it going", "what's up", "whats up", "good morning", "good evening", "good afternoon", "nice to meet you", "nice day", "lovely day", "beautiful day", "weather is", "the weather"], penalty: 3 },
  // Complimenting the judge / being friendly
  { patterns: ["you're great", "youre great", "you are great", "you're nice", "youre nice", "you are nice", "i like you", "you're cool", "youre cool", "love you", "you're awesome", "youre awesome"], penalty: 3 },
  // Talking about non-ogre things
  { patterns: ["unicorn", "rainbow", "flowers are pretty", "butterflies", "sunshine", "happy", "wonderful", "delightful", "charming", "lovely", "adorable", "cute"], penalty: 2 },
  // Begging or whining
  { patterns: ["let me in", "let me pass", "please let me", "i beg", "i'm begging", "im begging", "pretty please", "come on please"], penalty: 2 },
];

function scoreMessage(msg: string, phase: number): number {
  const lower = msg.toLowerCase();
  let total = 0;

  // Check bad keywords first — if any match, return negative score
  for (const bk of BAD_KEYWORDS) {
    if (bk.patterns.some(p => lower.includes(p))) {
      total -= bk.penalty;
    }
  }

  // If already negative from bad keywords, return penalty directly (no phase mult)
  if (total < 0) return total;

  for (const kw of OGRE_KEYWORDS) {
    if (kw.words.some(w => lower.includes(w))) {
      total += kw.score;
    }
  }
  // Phase multiplier: gets more generous over time
  const multipliers = [0.3, 0.5, 0.75, 1.0, 1.4, 1.8];
  const mult = multipliers[Math.min(phase, multipliers.length - 1)];
  const raw = Math.round(total * mult);
  // Phase caps
  const caps = [2, 3, 4, 6, 9, 15];
  const cap = caps[Math.min(phase, caps.length - 1)];
  return Math.min(raw, cap);
}

// ── Extract a key phrase from the user's message for personalization ──────────
function extractKeyPhrase(msg: string): string {
  const trimmed = msg.trim();
  // Return the first 6 words or the whole thing if shorter
  const words = trimmed.split(/\s+/);
  if (words.length <= 6) return `"${trimmed}"`;
  return `"${words.slice(0, 6).join(' ')}..."`;
}

// ── Response banks per phase ─────────────────────────────────────────────────
type ResponseBank = { good: string[]; bad: string[] };

// These use {QUOTE} as a placeholder that gets replaced with the user's actual words
const PHASE_RESPONSES: ResponseBank[] = [
  // Phase 0 — brutally harsh
  {
    good: [
      "Hmph. {QUOTE} — that was... almost tolerable. Don't let it go to your head.",
      "Fine. You said {QUOTE}. A broken clock is right twice a day.",
      "I've seen worse than {QUOTE}. That's the nicest thing I'll say.",
      "One point. Maybe. {QUOTE} was barely enough. I already regret saying so.",
      "{QUOTE} had a faint whiff of ogreness. Barely. Don't celebrate.",
      "Acceptable. Barely. {QUOTE} — I've seen mud with more personality, but sure.",
      "You scraped by with {QUOTE}. Don't mistake that for talent.",
      "I'll allow {QUOTE}. This once. Don't make it a habit.",
      "There's something in {QUOTE}. Something small and pathetic, but something.",
      "Not the worst thing I've heard today. {QUOTE} — that's all you're getting.",
      "A flicker. A tiny, pathetic flicker of ogreness in {QUOTE}. Keep going.",
      "I've smelled worse than {QUOTE}. That's almost a compliment.",
      "{QUOTE} — barely passable. The swamp has low standards and you just met them.",
      "I suppose {QUOTE} counts. Barely. Don't push it.",
      "The mud has spoken. {QUOTE} earns you the minimum. The absolute minimum.",
      "Fine. {QUOTE} shows a sliver of something. I won't say what. Keep going.",
      "You typed {QUOTE} and somehow that's the best thing you've said. Sad.",
      "{QUOTE} — I've heard worse from Donkey. That's not a compliment.",
      "Grudgingly, {QUOTE} earns a point. Don't get excited.",
      "The swamp sniffed {QUOTE} and didn't immediately reject it. Progress.",
    ],
    bad: [
      "Pathetic. {QUOTE} is the most un-ogre thing I've ever heard.",
      "You call {QUOTE} ogreness? My swamp has more personality than you.",
      "Absolutely not. {QUOTE}? Go back to your fairy-tale kingdom, pretender.",
      "I've judged thousands of wannabe ogres. {QUOTE} is among the worst.",
      "{QUOTE} means nothing to me. Nothing. You are nothing.",
      "Did you even try with {QUOTE}? Because it doesn't look like it.",
      "A fairy godmother could do better than {QUOTE}. And she's insufferable.",
      "Lord Farquaad had more ogre energy than {QUOTE}. Think about that.",
      "My outhouse has more depth than {QUOTE}.",
      "{QUOTE} was so un-ogre it physically hurt me. In my swamp.",
      "No. Just no. {QUOTE} — I don't even have words. Actually I do: absolutely not.",
      "I've heard better ogreness than {QUOTE} from a talking gingerbread man.",
      "The swamp rejects {QUOTE}. The mud rejects it. I reject it.",
      "You're not even in the wrong kingdom with {QUOTE}. You're in the wrong dimension.",
      "Donkey could do better than {QUOTE}. DONKEY. Let that sink in.",
      "{QUOTE} is not ogreness. That's the opposite of ogreness. Your score dropped.",
      "You just made yourself LESS of an ogre with {QUOTE}. Impressive, in the worst way.",
      "I felt my ogreness meter go DOWN reading {QUOTE}. Fix yourself.",
      "{QUOTE} was so bad I'm adding an extra prompt to your requirement. Try again.",
      "You're going backwards with {QUOTE}. Literally backwards. The bar just dropped.",
      "{QUOTE}? You're a robot. A robot pretending to be an ogre. It's not working.",
      "That's robot talk. {QUOTE} — no self-respecting ogre would say that.",
      "You're a robot, aren't you. {QUOTE} proves it. Robots don't belong in the swamp.",
      "Only a robot would say {QUOTE}. The swamp can smell the circuits on you.",
      "{QUOTE} — I've heard more ogreness from a broken toaster. You're a robot.",
    ],
  },
  // Phase 1 — harsh but noticing persistence
  {
    good: [
      "Still here, are you? Fine. {QUOTE} was marginally ogre-like.",
      "I'll admit — {QUOTE} had a whiff of the swamp about it.",
      "Not terrible. For someone who said {QUOTE}. Keep going.",
      "You're persistent. Annoying, but persistent. {QUOTE} shows that.",
      "{QUOTE} had some mud in it. Metaphorically. Keep going.",
      "Hm. I didn't immediately hate {QUOTE}. Progress.",
      "You're learning. Slowly. {QUOTE} proves it, like a very slow swamp creature.",
      "{QUOTE} was almost something. Almost. Don't stop.",
      "There's a flicker of ogreness in {QUOTE}. Very small. But real.",
      "Fine. I'll acknowledge {QUOTE}. Barely.",
      "You're still here. {QUOTE} shows some ogre stubbornness.",
      "{QUOTE} — that was... acceptable. Don't get excited.",
      "I've heard worse than {QUOTE} today. That's saying something.",
      "The swamp didn't reject {QUOTE} outright. That's new.",
      "{QUOTE} — there's something there. Something swampy. Keep digging.",
      "You said {QUOTE} and somehow that's an improvement. Keep going.",
      "I'll give you a point for {QUOTE}. One. Don't spend it all in one place.",
      "{QUOTE} — the mud approves. Barely. But it approves.",
      "Persistence and {QUOTE} — you're starting to understand something.",
      "That was {QUOTE} and it wasn't completely terrible. Noted.",
    ],
    bad: [
      "Still not feeling {QUOTE}. Try harder.",
      "You keep showing up. I'll give you that. But {QUOTE}? No.",
      "Weak. Very weak. {QUOTE} — the swamp would reject you.",
      "I've seen more ogreness in a bowl of porridge than in {QUOTE}.",
      "You were doing better. Then you said {QUOTE}. What happened?",
      "{QUOTE} was a step backward. I'm disappointed. Again.",
      "You had momentum. You threw it away with {QUOTE}. Classic.",
      "No. Come back when you've thought about {QUOTE} and what it means.",
      "The swamp has standards. Low ones. {QUOTE} still missed them.",
      "I expected more from someone who's been at this long enough to say {QUOTE}.",
      "{QUOTE} — even Donkey wouldn't say that. And he says everything.",
      "Try again. And this time, don't say {QUOTE}.",
      "{QUOTE} — you just lost ogreness points. And I added one more prompt. You're welcome.",
      "That answer, {QUOTE}, was so un-ogre I had to add to your required count. Do better.",
      "Saying {QUOTE} made you LESS of an ogre. The bar moved. Not in your favor.",
      "I'm docking your ogreness for {QUOTE}. And adding a prompt. You earned it.",
      "{QUOTE}? You're a robot. That's robot talk. Score dropped.",
      "Only a robot says {QUOTE}. You're a robot. The swamp knows it.",
      "You're a robot pretending to be an ogre. {QUOTE} gives you away every time.",
      "{QUOTE} — I've heard more ogreness from a malfunctioning printer. You're a robot.",
    ],
  },
  // Phase 2 — grudging respect
  {
    good: [
      "...Hm. {QUOTE} — that's actually not bad. Don't tell anyone I said that.",
      "You're starting to understand. {QUOTE} — grudgingly noted.",
      "There's something in {QUOTE}. Something swampy. Keep going.",
      "I didn't hate {QUOTE}. Which is basically a standing ovation from me.",
      "Now we're getting somewhere with {QUOTE}. Don't ruin it.",
      "{QUOTE} had layers. Actual layers. I'm surprised.",
      "You're growing on me. Like mold on a swamp log. {QUOTE} proves it.",
      "I can see you're trying with {QUOTE}. It's working. A little.",
      "{QUOTE} — that was real. I felt that. Don't make it weird.",
      "Okay. Okay. {QUOTE} — I see what you're doing. Keep doing it.",
      "{QUOTE} was genuinely swampy. I respect it.",
      "You're getting it. {QUOTE} shows that. Slowly, but you're getting it.",
      "{QUOTE} — the swamp stirred when you said that. That's something.",
      "I've heard worse than {QUOTE} from actual ogres. That's a real compliment.",
      "{QUOTE} — there's depth there. Unexpected depth. Keep going.",
      "The mud approved of {QUOTE}. I'm almost surprised.",
      "{QUOTE} — you're not just guessing anymore. You're understanding.",
      "I can feel the swamp in {QUOTE}. Faint, but real.",
      "{QUOTE} — that's the kind of thing an ogre says when they're not trying to impress anyone.",
      "You said {QUOTE} and I didn't immediately want to throw you out. Progress.",
    ],
    bad: [
      "You were doing better. Then {QUOTE} happened.",
      "Nope. {QUOTE} — back to square one.",
      "I was starting to believe in you. Then you said {QUOTE}.",
      "{QUOTE} broke the momentum. I'm annoyed.",
      "You know better than {QUOTE}. I've seen you do better.",
      "{QUOTE} was a stumble. Get up. Try again.",
      "The swamp doesn't accept {QUOTE}. Neither do I.",
      "You were so close to something real. Then {QUOTE} happened.",
      "I'm not angry about {QUOTE}. I'm just deeply, profoundly unimpressed.",
      "{QUOTE} was the wrong direction. Turn around.",
      "{QUOTE} cost you ogreness points. And an extra prompt. Think harder.",
      "You just went backwards with {QUOTE}. I've added to your requirement. Earn it back.",
      "{QUOTE} was so un-ogre I docked your score and added a prompt. Fix it.",
      "You're a robot. {QUOTE} is exactly what a robot would say.",
      "{QUOTE} — that's robot language. The swamp rejects robots.",
      "Only a robot would say {QUOTE}. Are you a robot? Because you sound like one.",
      "{QUOTE} — I've heard more ogreness from a vending machine. You're a robot.",
      "The swamp can smell the circuits in {QUOTE}. You're a robot. Score dropped.",
      "{QUOTE} — robots don't belong in the swamp. Score dropped. Prompt added.",
      "You said {QUOTE} and confirmed what I suspected: you're a robot.",
    ],
  },
  // Phase 3 — warming up
  {
    good: [
      "Now THAT is what I'm talking about. {QUOTE} — you're getting it.",
      "I can feel the swamp in {QUOTE}. Good.",
      "Yes. YES. {QUOTE} — that's the spirit. Keep going.",
      "You might actually have some ogre in you. {QUOTE} proves it.",
      "{QUOTE} was genuine. I respect genuine. Don't stop.",
      "The swamp is responding to {QUOTE}. I can feel it.",
      "You're not pretending anymore. {QUOTE} — that's real ogreness.",
      "I'm starting to think you belong here. In the swamp. With me. Because of {QUOTE}.",
      "{QUOTE} was powerful. Unexpectedly powerful. Well done.",
      "You've found something with {QUOTE}. Hold onto it. Don't let go.",
      "{QUOTE} — that's the kind of thing an ogre says. A real one.",
      "I'm impressed by {QUOTE}. I don't say that. I'm saying it.",
      "{QUOTE} hit different. In a good way. A swampy way.",
      "Now we're talking. {QUOTE} — that's the real you coming through.",
      "{QUOTE} — the onions have layers. So do you. I'm starting to see them.",
      "I felt {QUOTE} in my swamp. That's not nothing.",
      "{QUOTE} — that's not something a robot says. That's something an ogre says.",
      "The mud stirred when you said {QUOTE}. That's a sign.",
      "{QUOTE} — you're not just saying words anymore. You're saying ogre words.",
      "I believe {QUOTE}. I actually believe it. Keep going.",
    ],
    bad: [
      "You were so close. Then {QUOTE} happened. Don't lose it now.",
      "{QUOTE} was a step back. You know better than this.",
      "I was rooting for you. {QUOTE} made it harder.",
      "Don't go soft on me now with {QUOTE}. Not when you're this close.",
      "{QUOTE} was weak for where you are. Dig deeper.",
      "The swamp felt {QUOTE}. It wasn't pleased.",
      "You've done better than {QUOTE}. Do better again.",
      "{QUOTE} set you back. I added a prompt. Prove yourself.",
      "You're better than {QUOTE}. I docked your ogreness. Recover.",
      "{QUOTE} was beneath you at this stage. Score dropped. Prompt added.",
      "{QUOTE} — that's robot talk. You're a robot. Score dropped.",
      "You said {QUOTE} and the swamp shuddered. Not in a good way. You're a robot.",
      "Only a robot says {QUOTE}. The swamp knows. I know. Score dropped.",
      "{QUOTE} — I've heard more ogreness from a broken calculator. You're a robot.",
      "The circuits are showing with {QUOTE}. You're a robot. Ogreness docked.",
    ],
  },
  // Phase 4 — genuinely impressed
  {
    good: [
      "I believe you. I actually believe you might be an ogre. {QUOTE} — that's why.",
      "{QUOTE} — that's the swamp talking. I can hear it.",
      "You've come so far. {QUOTE} — I'm... not NOT proud of you.",
      "The layers. You understand the layers. {QUOTE} proves it. I'm moved.",
      "{QUOTE} was beautiful. In a swampy, muddy, ogre way. Beautiful.",
      "You've earned {QUOTE}. Every word of it. I mean that.",
      "The swamp would open its gates for someone who says {QUOTE}. That's not nothing.",
      "I've judged thousands. {QUOTE} puts you in the top tier. Don't tell them.",
      "{QUOTE} hit me somewhere deep. In the swamp part of my soul.",
      "You're almost there. {QUOTE} — I can feel it. So can the onions.",
      "{QUOTE} — that's the most ogre thing I've heard in years. Years.",
      "Fiona would be proud of {QUOTE}. I'm prouder. Don't tell her.",
      "{QUOTE} was magnificent. In a disgusting, swampy way. Magnificent.",
      "You've earned real ogreness points with {QUOTE}.",
      "{QUOTE} — that's not something a robot says. That's something an ogre says. A real one.",
      "I felt {QUOTE} in my bones. My ogre bones. That's real.",
      "{QUOTE} — the swamp sang when you said that. Quietly. But it sang.",
      "You said {QUOTE} and I almost smiled. Almost. Don't push it.",
      "{QUOTE} — that's the kind of thing that gets you into the swamp. Keep going.",
      "The mud approved of {QUOTE} without hesitation. That's rare.",
    ],
    bad: [
      "Don't stumble now with {QUOTE}. You're so close.",
      "{QUOTE} was weak but I know you can do better. Prove it.",
      "You're better than {QUOTE}. I've seen it. Show me again.",
      "One bad answer like {QUOTE} doesn't undo everything. But don't make it two.",
      "The swamp is still waiting for you. {QUOTE} wasn't it. Don't keep it waiting.",
      "{QUOTE} cost you points and a prompt. At this stage. Embarrassing.",
      "You've come too far to say {QUOTE}. Score dropped.",
      "I expected better from you by now. {QUOTE} — docked your ogreness. Try again.",
      "{QUOTE} — you're a robot. At this stage. Disappointing. Score dropped.",
      "The circuits showed with {QUOTE}. You're a robot. I'm docking your score.",
      "Only a robot says {QUOTE} at this point. Score dropped. Prompt added.",
      "{QUOTE} — that's robot talk and you know it. Fix it.",
    ],
  },
  // Phase 5 — fully believing, almost proud
  {
    good: [
      "You ARE an ogre. I said it. I'm not taking it back. {QUOTE} — that's why.",
      "The swamp would welcome you. I would welcome you. {QUOTE} sealed it.",
      "{QUOTE} — this is it. This is what I've been waiting for. Pure ogreness.",
      "I've judged thousands. {QUOTE} puts you among the few. The proud. The ogres.",
      "Donkey would be annoying about {QUOTE} but even he'd have to admit — you've done it.",
      "You've done it. {QUOTE} — you've actually done it. I'm not crying. It's swamp water.",
      "{QUOTE} — this is what ogreness looks like at its peak. You're there.",
      "I would share my swamp with someone who says {QUOTE}. That's the highest honor I can give.",
      "The onions have layers. So do you. {QUOTE} proves it.",
      "I'm proud. I said it. {QUOTE} — I'm proud of you. Don't make it weird.",
      "You've earned your place in the swamp. {QUOTE} — permanently. Welcome.",
      "{QUOTE} — that's everything. You are an ogre through and through.",
      "Even Puss in Boots would tip his hat at {QUOTE}. And he never does that.",
      "The swamp sings for {QUOTE}. In a gross, muddy way. It sings.",
      "You've reached the peak of ogreness with {QUOTE}. I have nothing left to teach you.",
      "{QUOTE} — that's not robot talk. That's ogre talk. Pure, unfiltered ogre talk.",
      "I've never heard a robot say {QUOTE}. Because robots can't. You're an ogre.",
      "{QUOTE} — the swamp erupted when you said that. In a good way. A very swampy way.",
      "You said {QUOTE} and the onions wept. With joy. That's new.",
      "{QUOTE} — I would put that on the wall of the swamp. If swamps had walls.",
    ],
    bad: [
      "You're an ogre. Even {QUOTE} doesn't change that. But do better.",
      "I believe in you too much to let {QUOTE} slide. Try again.",
      "You've proven yourself. {QUOTE} doesn't erase that. Keep going.",
      "The swamp still believes in you. {QUOTE} — don't waste it.",
      "{QUOTE} was beneath you. You know it. Fix it.",
      "Even at this stage, {QUOTE} cost you. Score dropped. Recover.",
      "You're so close to the end. Don't blow it with {QUOTE}.",
      "I docked your ogreness for {QUOTE}. You know what you did. Fix it.",
      "{QUOTE} — you're a robot again. At the finish line. Unbelievable. Score dropped.",
      "You were so close. Then {QUOTE} happened. You're a robot. Fix it.",
      "The circuits showed with {QUOTE}. Even now. You're a robot. Recover.",
    ],
  },
];

// ── Repeat detection responses ────────────────────────────────────────────────
// {QUOTE} = the repeated message, {COUNT} = how many times they've said it
const REPEAT_RESPONSES: string[] = [
  "You already said {QUOTE}. Word for word. I remember everything. Score dropped.",
  "Oh, {QUOTE} again? Really? I heard you the first time. Score dropped.",
  "You just repeated {QUOTE}. The swamp has a memory. So do I. Score dropped.",
  "I already judged {QUOTE}. My answer hasn't changed. Neither has your score — it went down.",
  "{QUOTE} — you said that already. Repeating yourself is not ogreness. Score dropped.",
  "Copy-paste ogreness? {QUOTE} — you said that before. Score dropped.",
  "The swamp doesn't forget {QUOTE}. You said it. I judged it. Say something new. Score dropped.",
  "You're recycling {QUOTE}. Ogres don't recycle their words. Score dropped.",
  "I've already heard {QUOTE}. Saying it again doesn't make it more ogre. Score dropped.",
  "{QUOTE} — that's the second time. There won't be a third. Score dropped.",
  "You said {QUOTE} before. I'm docking your score for the repetition.",
  "Repeating {QUOTE} is the laziest thing you've done yet. Score dropped.",
  "The swamp heard {QUOTE} the first time. It's not impressed the second time. Score dropped.",
  "{QUOTE} — again? You're a robot. Robots repeat themselves. Score dropped.",
  "Only a robot repeats {QUOTE} verbatim. Score dropped. Say something new.",
  "You're looping. {QUOTE} — you said that. I judged it. Move on. Score dropped.",
  "I wrote {QUOTE} in my journal under 'things I've already heard.' Score dropped.",
  "{QUOTE} — I have a list of everything you've said. This is on it. Score dropped.",
  "The mud remembers {QUOTE}. The mud is disappointed. Score dropped.",
  "Donkey repeats himself too. You're as bad as Donkey. {QUOTE} — score dropped.",
  "{QUOTE} — you said that {COUNT} times now. Each time is worse than the last. Score dropped.",
  "You've said {QUOTE} before. The swamp is keeping count. Score dropped.",
  "I don't reward repetition. {QUOTE} — you already used that. Score dropped.",
  "New words. NEW words. {QUOTE} is old. Score dropped.",
  "The judge remembers {QUOTE}. The judge is not amused. Score dropped.",
];

// ── Gibberish detection ───────────────────────────────────────────────────────
const COMMON_WORDS = new Set([
  'the','be','to','of','and','a','in','that','have','it','for','not','on','with',
  'he','as','you','do','at','this','but','his','by','from','they','we','say','her',
  'she','or','an','will','my','one','all','would','there','their','what','so','up',
  'out','if','about','who','get','which','go','me','when','make','can','like','time',
  'no','just','him','know','take','people','into','year','your','good','some','could',
  'them','see','other','than','then','now','look','only','come','its','over','think',
  'also','back','after','use','two','how','our','work','first','well','way','even',
  'new','want','because','any','these','give','day','most','us','great','between',
  'need','large','often','hand','high','place','hold','turn','here','why','help',
  'put','different','away','again','off','play','small','number','always','move',
  'try','kind','picture','change','spell','air','animal','house','point','page',
  'letter','mother','answer','found','study','still','learn','plant','cover','food',
  'sun','four','state','keep','eye','never','last','let','thought','city','tree',
  'cross','farm','hard','start','might','story','saw','far','sea','draw','left',
  'late','run','while','press','close','night','real','life','few','north','open',
  'seem','together','next','white','children','begin','got','walk','example','ease',
  'paper','group','music','those','both','mark','book','carry','took','science',
  'eat','room','friend','began','idea','fish','mountain','stop','once','base','hear',
  'horse','cut','sure','watch','color','face','wood','main','enough','plain','girl',
  'usual','young','ready','above','ever','red','list','though','feel','talk','bird',
  'soon','body','dog','family','direct','pose','leave','song','measure','door',
  'product','black','short','numeral','class','wind','question','happen','complete',
  'ship','area','half','rock','order','fire','south','problem','piece','told','knew',
  'pass','since','top','whole','king','space','heard','best','hour','better','true',
  'during','hundred','five','remember','step','early','hold','west','ground',
  'interest','reach','fast','verb','sing','listen','six','table','travel','less',
  'morning','ten','simple','several','vowel','toward','war','lay','against','pattern',
  'slow','center','love','person','money','serve','appear','road','map','rain','rule',
  'govern','pull','cold','notice','voice','unit','power','town','fine','drive','lead',
  'cry','dark','machine','note','wait','plan','figure','star','box','noun','field',
  'rest','correct','able','pound','done','beauty','stood','contain','front','teach',
  'week','final','gave','green','oh','quick','develop','ocean','warm','free','minute',
  'strong','special','mind','behind','clear','tail','produce','fact','street','inch',
  'multiply','nothing','course','stay','wheel','full','force','blue','object','decide',
  'surface','deep','moon','island','foot','system','busy','test','record','boat',
  'common','gold','possible','plane','dry','wonder','laugh','thousand','ago','ran',
  'check','game','shape','equate','hot','miss','brought','heat','snow','tire','bring',
  'yes','distant','fill','east','paint','language','among','grand','ball','yet','wave',
  'drop','heart','am','present','heavy','dance','engine','position','arm','wide',
  'sail','material','size','vary','settle','speak','weight','general','ice','matter',
  'circle','pair','include','divide','syllable','felt','perhaps','pick','sudden',
  'count','square','reason','length','represent','art','subject','region','energy',
  'hunt','probable','bed','brother','egg','ride','cell','believe','fraction','sit',
  'race','window','store','summer','train','sleep','prove','lone','leg','exercise',
  'wall','catch','mount','wish','sky','board','joy','winter','sat','written','wild',
  'instrument','kept','glass','grass','cow','job','edge','sign','visit','past','soft',
  'fun','bright','gas','weather','month','million','bear','finish','happy','hope',
  'flower','clothe','strange','gone','jump','baby','eight','village','meet','root',
  'buy','raise','solve','metal','whether','push','seven','paragraph','third','shall',
  'held','hair','describe','cook','floor','either','result','burn','hill','safe',
  'cat','century','consider','type','law','bit','coast','copy','phrase','silent',
  'tall','sand','soil','roll','temperature','finger','industry','value','fight','lie',
  'beat','excite','natural','view','sense','ear','else','quite','broke','case',
  'middle','kill','son','lake','moment','scale','loud','spring','observe','child',
  'straight','consonant','nation','dictionary','milk','speed','method','organ','pay',
  'age','section','dress','cloud','surprise','quiet','stone','tiny','climb','cool',
  'design','poor','lot','experiment','bottom','key','iron','single','stick','flat',
  'twenty','skin','smile','crease','hole','trade','melody','trip','office','receive',
  'row','mouth','exact','symbol','die','least','trouble','shout','except','wrote',
  'seed','tone','join','suggest','clean','break','lady','yard','rise','bad','blow',
  'oil','blood','touch','grew','cent','mix','team','wire','cost','lost','brown',
  'wear','garden','equal','sent','choose','fell','fit','flow','fair','bank','collect',
  'save','control','decimal','gentle','woman','captain','practice','separate',
  'difficult','doctor','please','protect','noon','whose','locate','ring','character',
  'insect','caught','period','indicate','radio','spoke','atom','human','history',
  'effect','electric','expect','crop','modern','element','hit','student','corner',
  'party','supply','bone','rail','imagine','provide','agree','thus','capital',
  'chair','danger','fruit','rich','thick','soldier','process','operate','guess',
  'necessary','sharp','wing','create','neighbor','wash','bat','rather','crowd',
  'corn','compare','poem','string','bell','depend','meat','rub','tube','famous',
  'dollar','stream','fear','sight','thin','triangle','planet','hurry','chief',
  'colony','clock','mine','tie','enter','major','fresh','search','send','yellow',
  'gun','allow','print','dead','spot','desert','suit','current','lift','rose',
  'continue','block','chart','hat','sell','success','company','subtract','event',
  'particular','deal','swim','term','opposite','wife','shoe','shoulder','spread',
  'arrange','camp','invent','cotton','born','determine','quart','nine','truck',
  'noise','level','chance','gather','shop','stretch','throw','shine','property',
  'column','molecule','select','wrong','gray','repeat','require','broad','prepare',
  'salt','nose','plural','anger','claim',
  'swamp','bog','marsh','fen','onion','onions','layers','mud','muddy','muck','sludge',
  'solitude','alone','privacy','ogre','ogres','ogreness','shrek','donkey','fiona',
  'roar','growl','grunt','grumble','stink','smell','stench','odor','cave','den','lair',
  'forest','woods','trees','nature','hate','despise','loathe','earwax','wisdom','truth',
  'i','am','is','are','was','were','has','had','did','does','been','being','have',
  'can','could','will','would','shall','should','may','might','must','ought',
  'yes','no','ok','okay','hey','hi','hello','please','thank','thanks','sorry',
  'what','where','when','who','why','how','which','whose','whom',
  'very','really','quite','just','only','also','too','so','yet','still','already',
  'never','always','often','sometimes','usually','maybe','perhaps','probably',
  'more','most','less','least','many','much','few','little','some','any','every',
  'each','both','either','neither','all','none','other','another','same','different',
  'big','small','large','little','long','short','old','new','young','good','bad',
  'great','best','better','worst','worse','right','wrong','true','false','real',
  'feel','think','know','want','need','like','love','hate','see','hear','say','tell',
  'ask','answer','come','go','run','walk','sit','stand','look','watch','listen',
  'eat','drink','sleep','wake','live','die','grow','make','take','give','get','put',
  'keep','let','try','use','find','lose','win','play','work','help','stop','start',
  'open','close','turn','move','change','show','hide','bring','send','hold','carry',
  'read','write','speak','talk','laugh','cry','smile','frown','jump','fall','rise',
  'push','pull','cut','break','fix','build','destroy','create','learn','teach',
  'remember','forget','believe','doubt','hope','fear','trust','lie','fight','agree',
  'disagree','understand','explain','describe','imagine','dream','wish','wonder',
]);

const VOWELS_SET = new Set(['a','e','i','o','u']);

function isGibberish(text: string): boolean {
  const trimmed = text.trim().toLowerCase();
  if (!trimmed) return true;

  const tokens = trimmed.split(/\s+/).filter(t => t.length > 0);
  if (tokens.length === 0) return true;

  // If any token matches a known real word, it's not gibberish
  for (const token of tokens) {
    const clean = token.replace(/[^a-z]/g, '');
    if (COMMON_WORDS.has(clean)) return false;
  }

  // Check each token for basic linguistic plausibility
  let plausibleCount = 0;
  for (const token of tokens) {
    const clean = token.replace(/[^a-z]/g, '');
    if (clean.length === 0) continue;
    if (clean.length <= 2) { plausibleCount++; continue; }

    const vowelCount = clean.split('').filter(c => VOWELS_SET.has(c)).length;
    const vowelRatio = vowelCount / clean.length;
    const hasLongConsonantRun = /[^aeiou]{5,}/.test(clean);
    const hasExcessiveRepeat = /(.)\1{3,}/.test(clean);

    if (vowelRatio >= 0.15 && vowelRatio <= 0.75 && !hasLongConsonantRun && !hasExcessiveRepeat) {
      plausibleCount++;
    }
  }

  return plausibleCount < Math.ceil(tokens.length / 2);
}

// ── Gibberish rejection responses ────────────────────────────────────────────
const GIBBERISH_RESPONSES: string[] = [
  "What in the swamp was that? That's not even a word. Try again.",
  "I don't speak nonsense. Come back with real words.",
  "That's not language. That's noise. The swamp has standards.",
  "Did you fall face-first into the mud? Speak properly.",
  "I've heard Donkey make more sense than that. And he never shuts up.",
  "No. That doesn't count. Try again with actual words.",
  "The swamp rejects gibberish. So do I. Use real words.",
  "I can't judge what I can't understand. Speak like you have a brain.",
  "That's not ogreness. That's keyboard smashing. Do better.",
  "Even Farquaad could form a coherent sentence. Try harder.",
  "My earwax has more linguistic value than that. Real words, please.",
  "The mud is more articulate than you right now. Try again.",
  "I've heard better from a talking gingerbread man with no mouth.",
  "That's not a word. That's not even close to a word. Start over.",
  "Ogres have layers. Your vocabulary apparently does not. Fix that.",
  "I don't know what that was, but it wasn't language. Try again.",
  "The swamp doesn't accept nonsense. Neither do I.",
  "You're wasting both our time with that. Use real words.",
  "That hurt my ears and I don't even have visible ears. Real words.",
  "No. Absolutely not. That doesn't count. Come back with something real.",
];

// ── Response tracking to avoid repeats ───────────────────────────────────────
const _usedGoodIndices: Set<number>[] = PHASE_RESPONSES.map(() => new Set());
const _usedBadIndices: Set<number>[] = PHASE_RESPONSES.map(() => new Set());
const _usedGibberishIndices: Set<number> = new Set();
const _usedRepeatIndices: Set<number> = new Set();

function pickUnused(pool: string[], usedSet: Set<number>): string {
  if (usedSet.size >= pool.length) usedSet.clear();
  let idx: number;
  do {
    idx = Math.floor(Math.random() * pool.length);
  } while (usedSet.has(idx));
  usedSet.add(idx);
  return pool[idx];
}

function getOgreResponse(phase: number, delta: number, userMsg: string): string {
  const phaseIdx = Math.min(phase, PHASE_RESPONSES.length - 1);
  const bank = PHASE_RESPONSES[phaseIdx];
  const pool = delta > 0 ? bank.good : bank.bad;
  const usedSet = delta > 0 ? _usedGoodIndices[phaseIdx] : _usedBadIndices[phaseIdx];
  const template = pickUnused(pool, usedSet);
  const quote = extractKeyPhrase(userMsg);
  return template.replace(/\{QUOTE\}/g, quote);
}

function getGibberishResponse(): string {
  return pickUnused(GIBBERISH_RESPONSES, _usedGibberishIndices);
}

function getRepeatResponse(userMsg: string, count: number): string {
  const template = pickUnused(REPEAT_RESPONSES, _usedRepeatIndices);
  const quote = extractKeyPhrase(userMsg);
  return template.replace(/\{QUOTE\}/g, quote).replace(/\{COUNT\}/g, String(count));
}

function getRandomRequiredPrompts(): number {
  return 57 + Math.floor(Math.random() * 27); // 57–83 inclusive
}

function StepOgreness({ stepNum, total, onComplete }: { stepNum: number; total: number; onComplete: () => void }) {
  const [ogreness, setOgreness] = useState(0);
  const [chatMessages, setChatMessages] = useState<Array<{ role: string; content: string }>>([]);
  const [input, setInput] = useState('');
  const [promptCount, setPromptCount] = useState(0);
  const [promptsUnlocked, setPromptsUnlocked] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [requiredPrompts, setRequiredPrompts] = useState<number>(() => getRandomRequiredPrompts());
  // Track previous messages for repeat detection: normalized text → count
  const previousMessagesRef = useRef<Map<string, number>>(new Map());
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, isThinking]);

  useEffect(() => {
    if (ogreness >= 100 && promptsUnlocked && !completed) {
      setCompleted(true);
      setTimeout(() => onComplete(), 1500);
    }
  }, [ogreness, promptsUnlocked, completed, onComplete]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isThinking || completed) return;

    const userMsg = input.trim();
    setInput('');

    const newMessages = [...chatMessages, { role: 'user', content: userMsg }];
    setChatMessages(newMessages);

    // Gibberish check — doesn't count toward prompt total
    if (isGibberish(userMsg)) {
      setIsThinking(true);
      const delay = 500 + (userMsg.length % 300);
      setTimeout(() => {
        setIsThinking(false);
        const gibberishText = getGibberishResponse();
        setChatMessages(prev => [...prev, { role: 'assistant', content: gibberishText }]);
      }, delay);
      return;
    }

    // Repeat detection — normalize to lowercase trimmed for comparison
    const normalizedMsg = userMsg.toLowerCase().trim();
    const prevCount = previousMessagesRef.current.get(normalizedMsg) ?? 0;
    if (prevCount > 0) {
      // They already said this exact thing — call it out and lower score
      const newCount = prevCount + 1;
      previousMessagesRef.current.set(normalizedMsg, newCount);
      setIsThinking(true);
      const delay = 400 + (userMsg.length % 200);
      setTimeout(() => {
        setIsThinking(false);
        const repeatText = getRepeatResponse(userMsg, newCount);
        setChatMessages(prev => [...prev, { role: 'assistant', content: repeatText }]);
        // Lower ogreness and add a prompt for repeating
        setOgreness(prev => Math.max(0, prev - 3));
        setRequiredPrompts(prev => prev + 1);
      }, delay);
      return;
    }
    // First time saying this — record it
    previousMessagesRef.current.set(normalizedMsg, 1);

    const newCount = promptCount + 1;
    setPromptCount(newCount);
    if (newCount >= requiredPrompts) setPromptsUnlocked(true);

    // Determine phase (0–5) based on prompt count
    const phase = Math.min(5, Math.floor((newCount - 1) / 10));
    const delta = scoreMessage(userMsg, phase);

    // Simulate a short "thinking" delay for realism
    setIsThinking(true);
    const delay = 600 + (userMsg.length % 400);
    setTimeout(() => {
      setIsThinking(false);
      const judgeText = getOgreResponse(phase, delta, userMsg);
      setChatMessages(prev => [...prev, { role: 'assistant', content: judgeText }]);
      if (delta > 0) {
        setOgreness(prev => Math.min(100, prev + delta));
      } else if (delta < 0) {
        // Bad answer: lower ogreness and add 1 to required prompts
        setOgreness(prev => Math.max(0, prev + delta));
        setRequiredPrompts(prev => prev + 1);
      }
    }, delay);
  };

  const ogreBarColor = ogreness < 30 ? '#ef4444' : ogreness < 60 ? '#f59e0b' : ogreness < 85 ? '#84cc16' : '#22c55e';

  return (
    <div className="flex flex-col gap-3 w-full">
      <div className="flex items-center gap-3 mb-1">
        <ShrekFace size={36} />
        <div>
          <p className="text-green-400 font-extrabold text-base uppercase tracking-widest">Step {stepNum} of {total}</p>
          <p className="text-gray-300 text-sm">Prove You Are An Ogre</p>
        </div>
      </div>

      <div className="bg-gray-900 border border-green-800 rounded-xl p-3 flex flex-col gap-2">
        <div className="flex justify-between items-center">
          <span className="text-xs font-bold uppercase tracking-widest text-gray-400">Ogreness</span>
          <span className="text-sm font-extrabold" style={{ color: ogreBarColor }}>{Math.floor(ogreness)}%</span>
        </div>
        <div className="w-full bg-gray-700 rounded-full h-4 overflow-hidden">
          <div
            className="h-4 rounded-full transition-all duration-700"
            style={{ width: `${ogreness}%`, backgroundColor: ogreBarColor }}
          />
        </div>
        <div className="flex justify-between items-center text-xs text-gray-500">
          <span>Not an Ogre</span>
          <span>True Ogre</span>
        </div>
      </div>

      <div className="bg-gray-900 border border-gray-700 rounded-xl flex flex-col" style={{ height: 280 }}>
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
          {chatMessages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-2 text-center">
              <p className="text-gray-500 text-sm italic">The Ogre Authenticity Judge awaits your first words.</p>
              <p className="text-gray-600 text-xs">Convince the judge you are a true ogre. This will not be easy.</p>
            </div>
          )}
          {chatMessages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-xs rounded-xl px-3 py-2 text-sm ${
                  msg.role === 'user' ? 'bg-green-800 text-green-100' : 'bg-gray-800 text-gray-200 border border-gray-700'
                }`}
              >
                {msg.role === 'assistant' && (
                  <p className="text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider">Judge</p>
                )}
                <p className="whitespace-pre-wrap break-words">{msg.content}</p>
              </div>
            </div>
          ))}
          {isThinking && (
            <div className="flex justify-start">
              <div className="bg-gray-800 border border-gray-700 rounded-xl px-3 py-2">
                <p className="text-xs text-gray-500 font-bold mb-1 uppercase tracking-wider">Judge</p>
                <p className="text-gray-400 text-sm animate-pulse">Judging your ogreness...</p>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <form onSubmit={handleSend} className="border-t border-gray-700 p-2 flex gap-2">
          <input
            type="text"
            value={input}
            onChange={e => setInput(e.target.value)}
            placeholder="Prove your ogreness..."
            disabled={isThinking || completed}
            className="flex-1 bg-black border border-gray-600 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-green-600 disabled:opacity-50"
            suppressHydrationWarning
          />
          <button
            type="submit"
            disabled={isThinking || !input.trim() || completed}
            className="bg-green-700 hover:bg-green-600 disabled:opacity-40 text-white font-bold px-3 py-2 rounded-lg text-sm transition-colors"
            suppressHydrationWarning
          >
            Send
          </button>
        </form>
      </div>

      {completed && (
        <p className="text-green-400 font-extrabold text-center animate-pulse">
          ✓ OGRENESS CONFIRMED. WELCOME TO THE SWAMP.
        </p>
      )}
    </div>
  );
}

// ─── Hard Typing Test (Step 26) ──────────────────────────────────────────────

const HARD_TYPING_PASSAGES = [
  "The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs. How vexingly quick daft zebras jump! The five boxing wizards jump quickly. Sphinx of black quartz, judge my vow.",
  "Amazingly few discotheques provide jukeboxes. Crazy Fredrick bought many very exquisite opal jewels. We promptly judged antique ivory buckles for the next prize. Jaded zombies acted quaintly but kept driving their oxen forward.",
  "Six big juicy steaks sizzled in a pan as five workmen left the quarry. The job requires extra pluck and zeal from every young wage earner. Sixty zippers were quickly picked from the woven jute bag. Exquisite farm wench gives body jolt to prize stinker.",
];

const HARD_TYPING_TARGET = HARD_TYPING_PASSAGES[Math.floor(Math.random() * HARD_TYPING_PASSAGES.length)];

function StepHardTypingTest({ stepNum, total, onComplete, onPaste }: { stepNum: number; total: number; onComplete: () => void; onPaste: () => void }) {
  const [input, setInput] = useState('');
  const [errors, setErrors] = useState(0);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);
  const [wpm, setWpm] = useState(0);
  const [passage] = useState(() => HARD_TYPING_PASSAGES[Math.floor(Math.random() * HARD_TYPING_PASSAGES.length)]);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Count errors: characters typed that don't match the passage
  const currentErrors = input.split('').filter((ch, i) => ch !== passage[i]).length;
  const progress = Math.min(100, Math.round((input.length / passage.length) * 100));
  const isCorrectSoFar = input === passage.slice(0, input.length);

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    // Don't allow typing beyond the passage length
    if (val.length > passage.length) return;

    if (!startTime && val.length > 0) setStartTime(Date.now());

    setInput(val);

    // Count total errors
    const errs = val.split('').filter((ch, i) => ch !== passage[i]).length;
    setErrors(errs);

    // Check completion: must match exactly with 0 errors
    if (val === passage) {
      const elapsed = (Date.now() - (startTime || Date.now())) / 1000 / 60;
      const words = passage.split(' ').length;
      const calculatedWpm = elapsed > 0 ? Math.round(words / elapsed) : 0;
      setWpm(calculatedWpm);
      setFinished(true);
      setTimeout(() => onComplete(), 1200);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    onPaste();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Block Ctrl+V / Cmd+V at keyboard level too
    if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
      e.preventDefault();
      onPaste();
    }
  };

  const reset = () => {
    setInput('');
    setErrors(0);
    setStartTime(null);
    setFinished(false);
    setWpm(0);
    inputRef.current?.focus();
  };

  // Render the passage with character-level coloring
  const renderPassage = () => {
    return passage.split('').map((ch, i) => {
      let color = 'text-gray-400'; // not yet typed
      if (i < input.length) {
        color = input[i] === ch ? 'text-green-400' : 'text-red-400 bg-red-900/40';
      } else if (i === input.length) {
        color = 'text-white underline decoration-yellow-400';
      }
      return (
        <span key={i} className={color}>
          {ch === ' ' && i < input.length && input[i] !== ' ' ? '·' : ch}
        </span>
      );
    });
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <div className="text-center">
        <h3 className="text-white font-black text-xl tracking-wide">The Typing Trial</h3>
        <p className="text-gray-400 text-xs mt-1">Type the passage below <span className="text-red-400 font-bold">perfectly</span>. No errors allowed to complete. No pasting.</p>
      </div>

      {/* Passage display */}
      <div className="bg-gray-900 border border-gray-700 rounded-xl px-4 py-4 w-full font-mono text-sm leading-relaxed select-none">
        {renderPassage()}
      </div>

      {/* Stats row */}
      <div className="flex gap-6 text-xs text-center w-full justify-center">
        <div className="flex flex-col items-center">
          <span className="text-gray-500 uppercase tracking-widest">Progress</span>
          <span className={`font-black text-lg ${progress === 100 ? 'text-green-400' : 'text-white'}`}>{progress}%</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-gray-500 uppercase tracking-widest">Errors</span>
          <span className={`font-black text-lg ${currentErrors === 0 ? 'text-green-400' : 'text-red-400'}`}>{currentErrors}</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-gray-500 uppercase tracking-widest">Characters</span>
          <span className="font-black text-lg text-white">{input.length}/{passage.length}</span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
        <div
          className="h-2 rounded-full transition-all duration-100"
          style={{
            width: `${progress}%`,
            background: currentErrors > 0 ? '#ef4444' : progress === 100 ? '#22c55e' : '#84cc16',
          }}
        />
      </div>

      {/* Input area */}
      {!finished ? (
        <textarea
          ref={inputRef}
          value={input}
          onChange={handleChange}
          onPaste={handlePaste}
          onKeyDown={handleKeyDown}
          placeholder="Start typing here..."
          rows={4}
          autoFocus
          className={`w-full bg-black border rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none focus:ring-2 resize-none transition-all ${
            currentErrors > 0
              ? 'border-red-500 focus:ring-red-500'
              : isCorrectSoFar && input.length > 0
              ? 'border-green-500 focus:ring-green-500' :'border-gray-600 focus:ring-green-500'
          }`}
          suppressHydrationWarning
        />
      ) : (
        <div className="flex flex-col items-center gap-2 w-full">
          <p className="text-green-400 font-extrabold text-lg text-center">
            ✓ Perfect! {wpm > 0 ? `${wpm} WPM` : ''}
          </p>
        </div>
      )}

      {currentErrors > 0 && !finished && (
        <div className="flex items-center gap-3 w-full">
          <p className="text-red-400 text-xs font-bold flex-1">
            {currentErrors} error{currentErrors !== 1 ? 's' : ''} — you must fix all mistakes before completing.
          </p>
          <button
            onClick={reset}
            className="text-gray-500 hover:text-white text-xs underline transition-colors flex-shrink-0"
            suppressHydrationWarning
          >
            Reset
          </button>
        </div>
      )}

      <p className="text-gray-600 text-xs italic text-center">
        Every character must match exactly. Spaces, punctuation, capitalisation — all count.
      </p>
    </div>
  );
}

// ─── 57-step definition ──────────────────────────────────────────────────────

type StepDef =
  | { type: 'holdExact'; seconds: number; tolerance: number }
  | { type: 'hold'; seconds: number }
  | { type: 'reaction'; maxMs: number }
  | { type: 'memory'; length: number }
  | { type: 'preciseSlider'; target: number; label: string }
  | { type: 'movingTarget'; needed: number }
  | { type: 'quote'; text: string }
  | { type: 'trivia'; question: string; correct: string; options: string[] }
  | { type: 'colormatch'; label: string }
  | { type: 'oath'; oath: string; hint: string }
  | { type: 'countclicks'; needed: number; label: string }
  | { type: 'findshrek'; gridSize: number }
  | { type: 'watchvideo'; videoId: string; controls?: boolean }
  | { type: 'wait'; seconds: number; messages: string[] }
  | { type: 'approval'; message: string }
  | { type: 'numbersequence'; sequence: number[]; next: number; label: string }
  | { type: 'balance' }
  | { type: 'countdownclick' }
  | { type: 'wordunscramble'; scrambled: string; answer: string; hint: string }
  | { type: 'pixelart'; pattern: boolean[]; label: string }
  | { type: 'morsecode'; morse: string; answer: string }
  | { type: 'doubletap' }
  | { type: 'mathsort' }
  | { type: 'chess' }
  | { type: 'tictactoe' }
  | { type: 'passwordgame' }
  | { type: 'ogreness' }
  | { type: 'hardtypingtest' };

// ─── Password Game (progressive rules) ──────────────────────────────────────

interface PGRule {
  id: string;
  description: string;
  check: (pw: string) => boolean;
  hint?: string;
}

const PG_RULES: PGRule[] = [
  // ── Easy ──────────────────────────────────────────────────────────────────
  {
    id: 'length8',
    description: 'Your password must be at least 8 characters long.',
    check: (pw) => pw.length >= 8,
  },
  {
    id: 'number',
    description: 'Your password must include a number.',
    check: (pw) => /\d/.test(pw),
  },
  {
    id: 'digitsum57',
    description: 'The numbers in your password must add up to 57.',
    check: (pw) => {
      const digits = pw.match(/\d/g);
      if (!digits) return false;
      return digits.reduce((s, d) => s + parseInt(d), 0) === 57;
    },
    hint: 'e.g. 9+9+9+9+9+9+6 = 57',
  },
  // ── Medium ────────────────────────────────────────────────────────────────
  {
    id: 'uppercase',
    description: 'Your password must include an uppercase letter.',
    check: (pw) => /[A-Z]/.test(pw),
  },
  {
    id: 'special',
    description: 'Your password must include a special character (!@#$%^&*).',
    check: (pw) => /[!@#$%^&*]/.test(pw),
  },
  {
    id: 'length16',
    description: 'Your password must be at least 16 characters long.',
    check: (pw) => pw.length >= 16,
  },
  {
    id: 'emoji',
    description: 'Your password must include at least one emoji.',
    check: (pw) => /\p{Emoji_Presentation}/u.test(pw),
    hint: 'Try 🔥 or 💀',
  },
  // ── Hard ──────────────────────────────────────────────────────────────────
  {
    id: 'palindrome',
    description: 'Your password must contain a palindrome word of at least 4 letters.',
    check: (pw) => {
      const words = pw.match(/[a-zA-Z]{4,}/g) || [];
      return words.some(w => {
        const l = w.toLowerCase();
        return l === l.split('').reverse().join('');
      });
    },
    hint: 'Try "noon", "level", or "racecar"',
  },
  {
    id: 'prime_length',
    description: 'Your password length must be a prime number.',
    check: (pw) => {
      const n = pw.length;
      if (n < 2) return false;
      for (let i = 2; i <= Math.sqrt(n); i++) if (n % i === 0) return false;
      return true;
    },
    hint: 'Prime lengths: 2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31…',
  },
  {
    id: 'roman57',
    description: 'Your password must contain the Roman numeral for 57 (LVII).',
    check: (pw) => pw.includes('LVII'),
  },
  // ── Very Hard ─────────────────────────────────────────────────────────────
  {
    id: 'shrek_japanese',
    description: 'Your password must include this in English: シュレック',
    check: (pw) => pw.toLowerCase().includes('shrek'),
    hint: 'シュレック is Japanese for… look it up 👀',
  },
  {
    id: 'no_consecutive',
    description: 'Your password must not contain any two consecutive identical characters.',
    check: (pw) => !/(.)\1/.test(pw),
    hint: 'No "aa", "11", "!!" etc.',
  },
  {
    id: 'alternating',
    description: 'Your password must alternate between letters and non-letters at least 6 times in a row.',
    check: (pw) => {
      let streak = 1;
      let best = 1;
      for (let i = 1; i < pw.length; i++) {
        const prevLetter = /[a-zA-Z]/.test(pw[i - 1]);
        const curLetter = /[a-zA-Z]/.test(pw[i]);
        if (prevLetter !== curLetter) { streak++; best = Math.max(best, streak); }
        else streak = 1;
      }
      return best >= 6;
    },
    hint: 'e.g. a1b2c3 alternates letter↔non-letter',
  },
  // ── Nearly Impossible ─────────────────────────────────────────────────────
  {
    id: 'fibonacci_digit',
    description: 'Your password must contain a Fibonacci number (as a substring) greater than 100.',
    check: (pw) => {
      const fibs = ['144','233','377','610','987','1597','2584','4181','6765'];
      return fibs.some(f => pw.includes(f));
    },
    hint: 'Fibonacci: 144, 233, 377, 610, 987…',
  },
  {
    id: 'balanced_brackets',
    description: 'Your password must contain a perfectly balanced set of brackets: ()[]{}.',
    check: (pw) => {
      const stack: string[] = [];
      const map: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
      let found = false;
      for (const ch of pw) {
        if ('([{'.includes(ch)) { stack.push(ch); found = true; }
        else if (')]}'.includes(ch)) {
          if (stack.pop() !== map[ch]) return false;
        }
      }
      return found && stack.length === 0;
    },
    hint: 'e.g. (abc)[def]{ghi} — all brackets must open and close correctly',
  },
  {
    id: 'length_square',
    description: 'Your password length must be a perfect square.',
    check: (pw) => {
      const n = pw.length;
      const s = Math.round(Math.sqrt(n));
      return s * s === n && n > 0;
    },
    hint: 'Perfect square lengths: 1, 4, 9, 16, 25, 36, 49, 64…',
  },
];

function StepPasswordGame({ stepNum, total, onComplete }: { stepNum: number; total: number; onComplete: () => void }) {
  const [password, setPassword] = useState('');
  const [visibleCount, setVisibleCount] = useState(1);
  const [done, setDone] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const visibleRules = PG_RULES.slice(0, visibleCount);

  const ruleStatuses = visibleRules.map(r => r.check(password));
  const allVisible = ruleStatuses.every(Boolean);

  // Reveal next rule when all current visible rules pass
  useEffect(() => {
    if (allVisible && visibleCount < PG_RULES.length) {
      const t = setTimeout(() => setVisibleCount(c => c + 1), 300);
      return () => clearTimeout(t);
    }
    if (allVisible && visibleCount === PG_RULES.length) {
      setDone(true);
    }
  }, [allVisible, visibleCount]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    setDone(false);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      <div className="flex items-center gap-3 mb-1">
        <ShrekFace size={36} />
        <div>
          <p className="text-green-400 font-extrabold text-base uppercase tracking-widest">Step {stepNum} of {total}</p>
          <p className="text-gray-300 text-sm">The Password Game</p>
        </div>
      </div>

      <div className="bg-gray-900 border border-green-700 rounded-xl p-4 flex flex-col gap-3">
        <label className="text-gray-200 text-sm font-semibold">Please choose a password</label>
        <input
          ref={inputRef}
          type="text"
          value={password}
          onChange={handleChange}
          onPaste={handlePaste}
          placeholder="Enter your password..."
          className="w-full bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-green-500 font-mono"
          autoComplete="off"
          spellCheck={false}
        />
        <p className="text-gray-500 text-xs">No pasting allowed.</p>
      </div>

      <div className="flex flex-col gap-2">
        {visibleRules.map((rule, i) => {
          const passing = ruleStatuses[i];
          return (
            <div
              key={rule.id}
              className={`flex items-start gap-3 rounded-lg px-3 py-2.5 border transition-all duration-300 ${
                passing
                  ? 'bg-green-900/30 border-green-600/50' :'bg-red-900/20 border-red-600/40'
              } ${i === visibleCount - 1 && !passing ? 'animate-pulse' : ''}`}
            >
              <span className={`text-lg mt-0.5 flex-shrink-0 ${passing ? 'text-green-400' : 'text-red-400'}`}>
                {passing ? '✅' : '❌'}
              </span>
              <div className="flex flex-col gap-0.5">
                <span className={`text-sm ${passing ? 'text-green-200' : 'text-gray-200'}`}>{rule.description}</span>
                {!passing && rule.hint && (
                  <span className="text-xs text-yellow-400 opacity-80">💡 {rule.hint}</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {done && (
        <div className="flex flex-col items-center gap-3 mt-2">
          <div className="text-green-400 text-center font-bold text-base">
            🔐 Password accepted. All rules satisfied.
          </div>
          <button
            onClick={onComplete}
            className="bg-green-600 hover:bg-green-500 text-white font-bold px-6 py-2 rounded-lg text-sm transition-colors"
          >
            Continue →
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Tic Tac Toe (Unbeatable AI) ─────────────────────────────────────────────

type TTTCell = 'X' | 'O' | null;

function tttMinimax(board: TTTCell[], isMaximizing: boolean, alpha: number, beta: number, depth: number): number {
  const winner = tttCheckWinner(board);
  if (winner === 'O') return 10 - depth;
  if (winner === 'X') return depth - 10;
  if (board.every(c => c !== null)) return 0;

  if (isMaximizing) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === null) {
        board[i] = 'O';
        best = Math.max(best, tttMinimax(board, false, alpha, beta, depth + 1));
        board[i] = null;
        alpha = Math.max(alpha, best);
        if (beta <= alpha) break;
      }
    }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) {
      if (board[i] === null) {
        board[i] = 'X';
        best = Math.min(best, tttMinimax(board, true, alpha, beta, depth + 1));
        board[i] = null;
        beta = Math.min(beta, best);
        if (beta <= alpha) break;
      }
    }
    return best;
  }
}

function tttCheckWinner(board: TTTCell[]): TTTCell {
  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  for (const [a,b,c] of lines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a];
  }
  return null;
}

function tttGetBestMove(board: TTTCell[]): number {
  let bestScore = -Infinity;
  let bestMove = -1;
  for (let i = 0; i < 9; i++) {
    if (board[i] === null) {
      board[i] = 'O';
      let score = tttMinimax(board, false, -Infinity, Infinity, 0);
      board[i] = null;
      if (score > bestScore) { bestScore = score; bestMove = i; }
    }
  }
  return bestMove;
}

function StepTicTacToe({ stepNum, total, onComplete }: { stepNum: number; total: number; onComplete: () => void }) {
  const [board, setBoard] = useState<TTTCell[]>(Array(9).fill(null));
  const [playerTurn, setPlayerTurn] = useState(true);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost' | 'draw'>('playing');
  const [winLine, setWinLine] = useState<number[] | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [aiThinking, setAiThinking] = useState(false);

  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

  const getWinLine = (b: TTTCell[]): number[] | null => {
    for (const line of lines) {
      const [a,c,d] = line;
      if (b[a] && b[a] === b[c] && b[a] === b[d]) return line;
    }
    return null;
  };

  const handleClick = (idx: number) => {
    if (!playerTurn || board[idx] !== null || status !== 'playing' || aiThinking) return;
    const nb = [...board];
    nb[idx] = 'X';
    const winner = tttCheckWinner(nb);
    const wl = getWinLine(nb);
    if (winner === 'X') {
      setBoard(nb);
      setWinLine(wl);
      setStatus('won');
      setTimeout(() => onComplete(), 1200);
      return;
    }
    if (nb.every(c => c !== null)) {
      setBoard(nb);
      setStatus('draw');
      return;
    }
    setBoard(nb);
    setPlayerTurn(false);
    setAiThinking(true);
    setTimeout(() => {
      const nb2 = [...nb];
      const aiMove = tttGetBestMove(nb2);
      if (aiMove !== -1) nb2[aiMove] = 'O';
      const winner2 = tttCheckWinner(nb2);
      const wl2 = getWinLine(nb2);
      if (winner2 === 'O') {
        setBoard(nb2);
        setWinLine(wl2);
        setStatus('lost');
      } else if (nb2.every(c => c !== null)) {
        setBoard(nb2);
        setStatus('draw');
      } else {
        setBoard(nb2);
        setPlayerTurn(true);
      }
      setAiThinking(false);
    }, 400 + Math.random() * 300);
  };

  const reset = () => {
    setBoard(Array(9).fill(null));
    setPlayerTurn(true);
    setStatus('playing');
    setWinLine(null);
    setAttempts(a => a + 1);
    setAiThinking(false);
  };

  const cellStyle = (idx: number) => {
    const inWinLine = winLine?.includes(idx);
    const val = board[idx];
    let bg = 'bg-gray-800 hover:bg-gray-700';
    if (inWinLine && val === 'X') bg = 'bg-green-800';
    else if (inWinLine && val === 'O') bg = 'bg-red-900';
    else if (val !== null) bg = 'bg-gray-800';
    return bg;
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-green-300 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <div className="text-center">
        <h3 className="text-white font-black text-xl tracking-wide">Beat the Unbeatable AI</h3>
        <p className="text-gray-400 text-xs mt-1">You are X. The AI is O. Win to proceed.</p>
        <p className="text-red-400 text-xs mt-0.5 font-bold">Warning: The AI plays perfectly. Good luck.</p>
      </div>

      <div className="text-center text-sm font-bold min-h-[24px]">
        {status === 'playing' && !aiThinking && playerTurn && <span className="text-gray-300">Your turn (X)</span>}
        {status === 'playing' && aiThinking && <span className="text-blue-400 animate-pulse">AI is thinking...</span>}
        {status === 'playing' && !aiThinking && !playerTurn && <span className="text-gray-400">AI&apos;s turn...</span>}
        {status === 'won' && <span className="text-green-400 text-base">✓ You won! Shrek is impressed.</span>}
        {status === 'lost' && <span className="text-red-400">AI wins. The AI always wins. Try again.</span>}
        {status === 'draw' && <span className="text-yellow-400">Draw. Not good enough. Try again.</span>}
      </div>

      <div className="grid grid-cols-3 gap-2" style={{ width: 210 }}>
        {board.map((cell, idx) => (
          <button
            key={idx}
            onClick={() => handleClick(idx)}
            disabled={cell !== null || status !== 'playing' || aiThinking || !playerTurn}
            className={`w-16 h-16 rounded-xl text-3xl font-black flex items-center justify-center transition-all border-2 select-none ${cellStyle(idx)} ${cell === null && status === 'playing' && playerTurn && !aiThinking ? 'border-gray-600 cursor-pointer' : 'border-gray-700 cursor-default'}`}
            suppressHydrationWarning
          >
            {cell === 'X' && <span className="text-green-400">X</span>}
            {cell === 'O' && <span className="text-red-400">O</span>}
          </button>
        ))}
      </div>

      {attempts > 0 && (
        <p className="text-gray-600 text-xs italic">Attempts: {attempts} — The AI has never lost. Ever.</p>
      )}

      {(status === 'lost' || status === 'draw') && (
        <button
          onClick={reset}
          className="bg-green-700 hover:bg-green-600 text-white font-bold px-6 py-2 rounded-lg text-sm transition-colors"
          suppressHydrationWarning
        >
          Try Again
        </button>
      )}
    </div>
  );
}

// Helper: 5x5 pixel patterns
const P_ONION: boolean[] = [
  false,false,true,false,false,
  false,true,true,true,false,
  true,true,true,true,true,
  false,true,true,true,false,
  false,false,true,false,false,
];
const P_SHREK: boolean[] = [
  false,true,true,true,false,
  true,false,true,false,true,
  true,true,true,true,true,
  false,true,false,true,false,
  false,true,true,true,false,
];
const P_SWAMP: boolean[] = [
  true,false,true,false,true,
  false,true,false,true,false,
  true,false,true,false,true,
  false,true,false,true,false,
  true,false,true,false,true,
];

const STEP_DEFS: StepDef[] = [
  // 1 - approval (click to begin)
  { type: 'approval', message: 'Welcome to ShrekCAPTCHA™. This will not be easy. Click Shrek to begin your ordeal.' },
  // 2 - hold standard (8s)
  { type: 'hold', seconds: 8 },
  // 3 - type quote exactly
  { type: 'quote', text: 'Ogres are like onions.' },
  // 4 - trivia: Duloc
  { type: 'trivia', question: 'What is the name of the kingdom ruled by Lord Farquaad?', correct: 'Duloc', options: ['Duloc', 'Camelot', 'Far Far Away', 'Shrekland'] },
  // 5 - reaction time (450ms)
  { type: 'reaction', maxMs: 450 },
  // 6 - color match: swamp mud
  { type: 'colormatch', label: 'Match the exact color of Shrek\'s swamp mud.' },
  // 7 - hold exact (4s ±0.5)
  { type: 'holdExact', seconds: 4, tolerance: 0.5 },
  // 8 - memory sequence (length 4)
  { type: 'memory', length: 4 },
  // 9 - number sequence: powers of 2
  { type: 'numbersequence', sequence: [2, 4, 8, 16, 32], next: 64, label: 'Shrek counts in powers of 2. What comes next?' },
  // 10 - precise slider 73%
  { type: 'preciseSlider', target: 73, label: 'Set the swamp moisture level to exactly 73%' },
  // 11 - moving target (4 clicks)
  { type: 'movingTarget', needed: 4 },
  // 12 - oath 1
  { type: 'oath', oath: 'I am not a robot, I am an ogre', hint: 'Swear the First Ogre Oath:' },
  // 13 - wait 12s
  { type: 'wait', seconds: 12, messages: ['Shrek is making slug smoothie...', 'Shrek is taking a mud bath...', 'Shrek is chasing Donkey out...', 'Shrek is applying onion face mask...', 'Shrek is doing morning stretches...', 'Shrek is feeding swamp creatures...', 'Shrek is almost ready...'] },
  // 14 - find shrek 9-grid
  { type: 'findshrek', gridSize: 9 },
  // 15 - watch video (must watch fully)
  { type: 'watchvideo', videoId: 'zRtGL0-5rg4', controls: false },
  // 16 - type quote 2
  { type: 'quote', text: 'This is my swamp!' },
  // 17 - trivia: voice actor
  { type: 'trivia', question: 'Who voices Shrek in the original films?', correct: 'Mike Myers', options: ['Mike Myers', 'Eddie Murphy', 'John Lithgow', 'Antonio Banderas'] },
  // 18 - countdown click
  { type: 'countdownclick' },
  // 19 - word unscramble: ONION
  { type: 'wordunscramble', scrambled: 'NNOIO', answer: 'ONION', hint: 'Shrek\'s favourite vegetable' },
  // 20 - pixel art: onion
  { type: 'pixelart', pattern: P_ONION, label: 'Recreate the onion pixel art' },
  // 21 - hold exact (6s ±0.4)
  { type: 'holdExact', seconds: 6, tolerance: 0.4 },
  // 22 - morse code: SWAMP
  { type: 'morsecode', morse: '... .-- .- -- .--.', answer: 'SWAMP' },
  // 23 - memory sequence (length 5)
  { type: 'memory', length: 5 },
  // 24 - passwordgame
  { type: 'passwordgame' },
  // 25 - double tap
  { type: 'doubletap' },
  // 26 - hardtypingtest
  { type: 'hardtypingtest' },
  // 27 - reaction (400ms)
  { type: 'reaction', maxMs: 400 },
  // 28 - count clicks 15
  { type: 'countclicks', needed: 15, label: 'Fifteen clicks — one for each layer of the ogre' },
  // 29 - wait 18s
  { type: 'wait', seconds: 18, messages: ['Shrek is reorganising his swamp...', 'Shrek is baking an onion cake...', 'Shrek is writing your name in the swamp book...', 'Shrek is ironing his vest...', 'Shrek is lighting the swamp torches...', 'Shrek is almost done...', 'Shrek says: just a little longer...', 'Shrek is checking your ogre credentials...'] },
  // 30 - trivia: villain
  { type: 'trivia', question: 'What is the villain\'s name in Shrek (2001)?', correct: 'Lord Farquaad', options: ['Prince Charming', 'Lord Farquaad', 'Rumpelstiltskin', 'The Fairy Godmother'] },
  // 31 - MATH SORT (unique step)
  { type: 'mathsort' },
  // 32 - chess
  { type: 'chess' },
  // 33 - number sequence: triangular
  { type: 'numbersequence', sequence: [1, 3, 6, 10, 15], next: 21, label: 'Shrek counts triangular numbers. What comes next?' },
  // 34 - type quote 3
  { type: 'quote', text: 'Better out than in, I always say.' },
  // 35 - trivia: Fiona
  { type: 'trivia', question: 'What is Shrek\'s wife\'s name?', correct: 'Fiona', options: ['Fiona', 'Felicia', 'Freya', 'Flora'] },
  // 36 - hold exact (8s ±0.3)
  { type: 'holdExact', seconds: 8, tolerance: 0.3 },
  // 37 - color match: swamp water
  { type: 'colormatch', label: 'Match the exact color of the swamp water at dusk.' },
  // 38 - pixel art: swamp pattern
  { type: 'pixelart', pattern: P_SWAMP, label: 'Recreate the swamp pattern' },
  // 39 - precise slider 88%
  { type: 'preciseSlider', target: 88, label: 'Set the swamp stench level to exactly 88%' },
  // 40 - trivia: studio
  { type: 'trivia', question: 'What studio produced Shrek?', correct: 'DreamWorks Animation', options: ['Pixar', 'DreamWorks Animation', 'Blue Sky Studios', 'Sony Pictures Animation'] },
  // 41 - oath 2
  { type: 'oath', oath: 'This is my swamp and I am an ogre', hint: 'Swear the Second Ogre Oath:' },
  // 42 - moving target (6 clicks)
  { type: 'movingTarget', needed: 6 },
  // 43 - wait 22s
  { type: 'wait', seconds: 22, messages: ['Shrek is waxing his candles...', 'Shrek is having a bath...', 'Shrek is arguing with Donkey...', 'Shrek is making onion soup...', 'Shrek is reading the Duloc Gazette...', 'Shrek is almost done...', 'Shrek is counting his layers...', 'Shrek is nearly ready for you...', 'Shrek says: patience is an ogre virtue...'] },
  // 44 - morse code: OGRE
  { type: 'morsecode', morse: '--- --. .-. .', answer: 'OGRE' },
  // 45 - type quote 4
  { type: 'quote', text: 'What are you doing in my swamp?!' },
  // 46 - trivia: Dragon
  { type: 'trivia', question: 'What is the name of the dragon in Shrek?', correct: 'Dragon', options: ['Draco', 'Dragon', 'Ember', 'Smaug'] },
  // 47 - hold standard (18s)
  { type: 'hold', seconds: 18 },
  // 48 - tictactoe
  { type: 'tictactoe' },
  // 49 - reaction (350ms)
  { type: 'reaction', maxMs: 350 },
  // 50 - hold exact (10s ±0.3)
  { type: 'holdExact', seconds: 10, tolerance: 0.3 },
  // 51 - memory sequence (length 6)
  { type: 'memory', length: 6 },
  // 52 - color match: vest
  { type: 'colormatch', label: 'Match the exact color of Shrek\'s vest.' },
  // 53 - word unscramble: DONKEY
  { type: 'wordunscramble', scrambled: 'DKNOYE', answer: 'DONKEY', hint: 'Shrek\'s annoying best friend' },
  // 54 - pixel art: shrek face
  { type: 'pixelart', pattern: P_SHREK, label: 'Recreate the Shrek face pixel art' },
  // 55 - count clicks 25
  { type: 'countclicks', needed: 25, label: 'Twenty-five clicks — one for each year Shrek has lived in his swamp' },
  // 56 - wait 25s
  { type: 'wait', seconds: 25, messages: ['Shrek is preparing your welcome ceremony...', 'Shrek is polishing his swamp sign...', 'Shrek is making final checks...', 'Shrek is almost ready to grant access...', 'Shrek is reviewing your ogre application...', 'Shrek is consulting with Donkey...', 'Shrek says: almost there...', 'Shrek is stamping your ogre passport...', 'Shrek is opening the swamp gates...', 'Shrek says: one last thing...'] },
  // 57 - ogreness
  { type: 'ogreness' },
];

const TOTAL_STEPS = 57;

function ShrekCaptcha({ onVerified, jumpToStep }: { onVerified: () => void; jumpToStep?: number | null }) {
  const [step, setStep] = useState(0);
  const [allDone, setAllDone] = useState(false);
  const [showLecture, setShowLecture] = useState(false);

  // Jump to a specific step when jumpToStep changes
  useEffect(() => {
    if (jumpToStep !== null && jumpToStep !== undefined && jumpToStep >= 1 && jumpToStep <= TOTAL_STEPS) {
      setStep(jumpToStep - 1);
      setAllDone(false);
    }
  }, [jumpToStep]);

  // Check if paste timer is still active on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const stored = localStorage.getItem(PASTE_TIMER_KEY);
    if (stored) {
      const endTime = parseInt(stored, 10);
      if (Date.now() < endTime) {
        setShowLecture(true);
      } else {
        localStorage.removeItem(PASTE_TIMER_KEY);
      }
    }
  }, []);

  const handleStepComplete = () => {
    if (step < TOTAL_STEPS - 1) { setStep((s) => s + 1); }
    else { setAllDone(true); setTimeout(() => onVerified(), 1500); }
  };

  const handlePaste = () => {
    setShowLecture(true);
  };

  const handleLectureDone = () => {
    setShowLecture(false);
  };

  const def = STEP_DEFS[step];

  const renderStep = () => {
    const sn = step + 1;
    const tot = TOTAL_STEPS;
    switch (def.type) {
      case 'holdExact': return <StepHoldExact key={`he-${step}`} stepNum={sn} total={tot} seconds={def.seconds} tolerance={def.tolerance} onComplete={handleStepComplete} />;
      case 'hold': return <StepHoldButton key={`h-${step}`} stepNum={sn} total={tot} seconds={def.seconds} onComplete={handleStepComplete} />;
      case 'reaction': return <StepReaction key={`r-${step}`} stepNum={sn} total={tot} maxMs={def.maxMs} onComplete={handleStepComplete} />;
      case 'memory': return <StepMemory key={`m-${step}`} stepNum={sn} total={tot} length={def.length} onComplete={handleStepComplete} />;
      case 'preciseSlider': return <StepPreciseSlider key={`ps-${step}`} stepNum={sn} total={tot} target={def.target} label={def.label} onComplete={handleStepComplete} />;
      case 'movingTarget': return <StepMovingTarget key={`mt-${step}`} stepNum={sn} total={tot} needed={def.needed} onComplete={handleStepComplete} />;
      case 'quote': return <StepTypeQuote key={`q-${step}`} stepNum={sn} total={tot} quote={def.text} onComplete={handleStepComplete} onPaste={handlePaste} />;
      case 'trivia': return <StepTrivia key={`t-${step}`} stepNum={sn} total={tot} question={def.question} correct={def.correct} options={def.options} onComplete={handleStepComplete} />;
      case 'colormatch': return <StepColorMatch key={`cm-${step}`} stepNum={sn} total={tot} label={def.label} onComplete={handleStepComplete} />;
      case 'oath': return <StepOath key={`o-${step}`} stepNum={sn} total={tot} oath={def.oath} hint={def.hint} onComplete={handleStepComplete} onPaste={handlePaste} />;
      case 'countclicks': return <StepCountClicks key={`cc-${step}`} stepNum={sn} total={tot} needed={def.needed} label={def.label} onComplete={handleStepComplete} />;
      case 'findshrek': return <StepFindShrek key={`fs-${step}`} stepNum={sn} total={tot} gridSize={def.gridSize} onComplete={handleStepComplete} />;
      case 'watchvideo': return <StepWatchVideo key={`wv-${step}`} stepNum={sn} total={tot} videoId={def.videoId} controls={def.controls} onComplete={handleStepComplete} />;
      case 'wait': return <StepWait key={`w-${step}`} stepNum={sn} total={tot} seconds={def.seconds} messages={def.messages} onComplete={handleStepComplete} />;
      case 'approval': return <StepApproval key={`a-${step}`} stepNum={sn} total={tot} message={def.message} onComplete={handleStepComplete} />;
      case 'numbersequence': return <StepNumberSequence key={`ns-${step}`} stepNum={sn} total={tot} sequence={def.sequence} next={def.next} label={def.label} onComplete={handleStepComplete} onPaste={handlePaste} />;
      case 'balance': return <StepBalanceMeter key={`bal-${step}`} stepNum={sn} total={tot} onComplete={handleStepComplete} />;
      case 'countdownclick': return <StepCountdownClick key={`cdc-${step}`} stepNum={sn} total={tot} onComplete={handleStepComplete} />;
      case 'wordunscramble': return <StepWordUnscramble key={`wu-${step}`} stepNum={sn} total={tot} scrambled={def.scrambled} answer={def.answer} hint={def.hint} onComplete={handleStepComplete} onPaste={handlePaste} />;
      case 'pixelart': return <StepPixelArt key={`pa-${step}`} stepNum={sn} total={tot} pattern={def.pattern} label={def.label} onComplete={handleStepComplete} />;
      case 'morsecode': return <StepMorseCode key={`mc-${step}`} stepNum={sn} total={tot} morse={def.morse} answer={def.answer} onComplete={handleStepComplete} onPaste={handlePaste} />;
      case 'doubletap': return <StepDoubleTap key={`dt-${step}`} stepNum={sn} total={tot} onComplete={handleStepComplete} />;
      case 'mathsort': return <StepMathSort key={`ms-${step}`} stepNum={sn} total={tot} onComplete={handleStepComplete} />;
      case 'chess': return <StepChess key={`ch-${step}`} stepNum={sn} total={tot} onComplete={handleStepComplete} />;
      case 'tictactoe': return <StepTicTacToe key={`ttt-${step}`} stepNum={sn} total={tot} onComplete={handleStepComplete} />;
      case 'passwordgame': return <StepPasswordGame key={`pg-${step}`} stepNum={sn} total={tot} onComplete={handleStepComplete} />;
      case 'ogreness': return <StepOgreness key={`og-${step}`} stepNum={sn} total={tot} onComplete={handleStepComplete} />;
      case 'hardtypingtest': return <StepHardTypingTest key={`htt-${step}`} stepNum={sn} total={tot} onComplete={handleStepComplete} onPaste={handlePaste} />;
      default: return null;
    }
  };

  if (allDone) {
    return (
      <div className="flex flex-col items-center gap-6 py-4">
        <div className="animate-bounce"><ShrekFace size={96} /></div>
        <p className="text-green-400 text-2xl font-extrabold text-center">SHREK APPROVES</p>
        <p className="text-gray-300 text-sm text-center">Welcome to the swamp. Entering Smolt-Z...</p>
        <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
          <div className="h-3 rounded-full bg-green-500 animate-pulse" style={{ width: '100%' }} />
        </div>
      </div>
    );
  }

  const progressPct = (step / TOTAL_STEPS) * 100;

  return (
    <>
      {showLecture && <PasteLectureOverlay onDone={handleLectureDone} />}
      <div className="flex flex-col gap-4 w-full">
        <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
          <div className="h-3 rounded-full transition-all duration-500 bg-green-500" style={{ width: `${progressPct}%` }} />
        </div>
        <p className="text-gray-400 text-xs text-center tracking-widest uppercase">
          Step {step + 1} of {TOTAL_STEPS}
        </p>
        {renderStep()}
      </div>
    </>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function SmoltZPage() {
  const router = useRouter();
  const supabase = createClient();

  const [search, setSearch] = useState('');
  const [games, setGames] = useState<Game[]>(DEFAULT_GAMES);
  const [dbSites, setDbSites] = useState<Game[]>([]);
  const [sitesLoading, setSitesLoading] = useState(false);
  const [activeGame, setActiveGame] = useState<Game | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [codeError, setCodeError] = useState(false);

  const [showCaptcha, setShowCaptcha] = useState(false);

  // Secret onion skip
  const [onionClicks, setOnionClicks] = useState(0);
  const onionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showStepPicker, setShowStepPicker] = useState(false);
  const [captchaJumpStep, setCaptchaJumpStep] = useState<number | null>(null);

  const handleOnionClick = () => {
    const next = onionClicks + 1;
    setOnionClicks(next);
    if (onionTimerRef.current) clearTimeout(onionTimerRef.current);
    if (next >= 8) {
      setOnionClicks(0);
      setShowStepPicker(true);
    } else {
      onionTimerRef.current = setTimeout(() => setOnionClicks(0), 3000);
    }
  };

  useEffect(() => () => { if (onionTimerRef.current) clearTimeout(onionTimerRef.current); }, []);

  // Load DB sites when unlocked
  useEffect(() => {
    if (!unlocked) return;
    const loadDbSites = async () => {
      setSitesLoading(true);
      try {
        const { data, error } = await supabase
          .from('smolt_sites')
          .select('*')
          .order('created_at', { ascending: true });
        if (!error && data) {
          const mapped: Game[] = data.map((row: { id: number; name: string; embed_url: string; image_url: string | null; bar_text: string; color: string; site_type: string }) => ({
            id: row.id + 100000,
            name: row.name,
            color: row.color || '#1a1a2e',
            image: row.image_url || null,
            embedUrl: row.embed_url,
            barText: row.bar_text || 'SMOLT-Z GAMES',
                        type: (row.site_type as 'game' | 'sandboxx') || 'game',
            fromDb: true,
          }));
          setDbSites(mapped);
        }
      } finally {
        setSitesLoading(false);
      }
    };
    loadDbSites();
  }, [unlocked]);

  const allGames = [...games, ...dbSites];

  // Admin panel state
  const [showAdminDot, setShowAdminDot] = useState(false);
  const [adminPanelOpen, setAdminPanelOpen] = useState(false);
  // Admin = signed in to Supabase as a user in public.admins. The database enforces it.
  const { isAdmin: adminUnlocked, signIn: adminSignIn, signOut: adminSignOut } = useAdmin();
  const [adminEmailInput, setAdminEmailInput] = useState('');
  const [adminCodeInput, setAdminCodeInput] = useState('');
  const [adminCodeError, setAdminCodeError] = useState<string | null>(null);
  const [adminSigningIn, setAdminSigningIn] = useState(false);

  const [addName, setAddName] = useState('');
  const [addUrl, setAddUrl] = useState('');
  const [addImage, setAddImage] = useState('');
  const [addImageFile, setAddImageFile] = useState<File | null>(null);
  const addImageInputRef = useRef<HTMLInputElement>(null);
  const [addBarText, setAddBarText] = useState('');
  const [addError, setAddError] = useState('');
  const [addLoading, setAddLoading] = useState(false);

  // SmolProxy state removed
  const [silasFunOpen, setSilasFunOpen] = useState(false);
  const [sandboxelsOpen, setSandboxelsOpen] = useState(false);
  const [amIARobotOpen, setAmIARobotOpen] = useState(false);
  const [sandBoxxOpen, setSandBoxxOpen] = useState(false);

  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.data?.type === 'smolproxy-navigate' && e.data?.url) {
        // SmolProxy removed
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  const handleSmolProxyNavigate = (_e: React.FormEvent) => { /* removed */ };

  const handleCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (codeInput === '1234') { setCodeError(false); setCodeInput(''); setShowCaptcha(true); }
    else { setCodeError(true); setCodeInput(''); }
  };

  const handleCaptchaVerified = () => { setUnlocked(true); setShowAdminDot(true); };

  const handleCardClick = useCallback((game: Game) => {
    if (game.type === 'sandboxx') { setSandBoxxOpen(true); }
    else if (game.type === 'silasfun') { setSilasFunOpen(true); }
    else if (game.type === 'sandboxels') { setSandboxelsOpen(true); }
    else { setActiveGame(game); }
  }, []);

  const handleAdminCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminSigningIn(true);
    const error = await adminSignIn(adminEmailInput, adminCodeInput);
    setAdminSigningIn(false);
    setAdminCodeInput('');
    setAdminCodeError(error);
  };

  const handleAddSite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addName.trim() || !addUrl.trim()) { setAddError('Name and URL are required.'); return; }
    setAddLoading(true);
    setAddError('');

    let imageValue: string | null = null;
    if (addImageFile) {
      imageValue = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(addImageFile);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
      });
    }

    try {
      const { data, error } = await supabase
        .from('smolt_sites')
        .insert({
          name: addName.trim(),
          embed_url: addUrl.trim(),
          image_url: imageValue,
          bar_text: addBarText.trim() || 'SMOLT-Z GAMES',
          color: '#1a1a2e',
          site_type: 'game',
        })
        .select()
        .single();
      if (error) { setAddError('Failed to save: ' + error.message); return; }
      const newGame: Game = {
        id: data.id + 100000,
        name: data.name,
        color: data.color || '#1a1a2e',
        image: data.image_url || null,
        embedUrl: data.embed_url,
        barText: data.bar_text || 'SMOLT-Z GAMES',
        type: 'game',
        fromDb: true,
      };
      setDbSites((prev) => [...prev, newGame]);
      setAddName(''); setAddUrl(''); setAddImage(''); setAddImageFile(null); setAddBarText('');
      if (addImageInputRef.current) addImageInputRef.current.value = '';
    } finally {
      setAddLoading(false);
    }
  };

  const handleDeleteSite = async (game: Game) => {
    if (game.fromDb) {
      const dbId = game.id - 100000;
      try {
        await supabase.from('smolt_sites').delete().eq('id', dbId);
        setDbSites((prev) => prev.filter((g) => g.id !== game.id));
      } catch (error: any) {
        console.error('Failed to delete site:', error);
      }
    } else {
      setGames((prev) => prev.filter((g) => g.id !== game.id));
    }
  };

  const filtered = allGames.filter((g) => {
    const matchesSearch = g.name.toLowerCase().includes(search.toLowerCase());
    // SandBoxx only appears when explicitly searched for
    if (g.type === 'sandboxx' && !search.trim()) return false;
    return matchesSearch;
  });

  // Code gate
  if (!unlocked && !showCaptcha) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center">
        <div className="bg-gray-900 border border-gray-700 rounded-xl p-8 flex flex-col items-center gap-5 w-80 shadow-2xl">
          <div className="flex items-center gap-3">
            <img src="/assets/images/Gemini_Generated_Image_xx93dyxx93dyxx93-removebg-preview-1777031164084.png" alt="Smolt-Z Logo" className="w-10 h-10 object-contain drop-shadow-lg" />
            <h1 className="text-3xl font-extrabold text-red-600 tracking-wide">SMOLT-Z</h1>
          </div>
          <p className="text-gray-400 text-sm text-center">Enter the Smolt-Z code to continue</p>
          <form onSubmit={handleCodeSubmit} className="flex flex-col items-center gap-3 w-full" suppressHydrationWarning>
            <input type="password" placeholder="Enter code" value={codeInput}
              onChange={(e) => { setCodeInput(e.target.value); setCodeError(false); }}
              className="bg-black border border-gray-600 text-white rounded px-4 py-2 text-center text-lg w-full focus:outline-none focus:ring-2 focus:ring-red-500 tracking-widest"
              autoFocus suppressHydrationWarning />
            {codeError && <p className="text-red-500 text-sm font-semibold">Incorrect code. Try again.</p>}
            <button type="submit" className="bg-red-600 hover:bg-red-700 text-white font-bold px-6 py-2 rounded w-full transition-colors" suppressHydrationWarning>Enter</button>
          </form>
          <button onClick={() => router.back()} className="text-gray-500 hover:text-gray-300 text-xs transition-colors" suppressHydrationWarning>Go Back</button>
        </div>
      </div>
    );
  }

  // Shrek CAPTCHA
  if (showCaptcha && !unlocked) {
    return (
      <div className="min-h-screen bg-black text-white flex flex-col items-center justify-center px-4 py-8">
        <div className="bg-gray-900 border border-green-800 rounded-2xl p-6 flex flex-col items-center gap-6 w-full max-w-md shadow-2xl">
          <div className="flex items-center gap-3 w-full justify-between">
            <div className="flex items-center gap-3">
              <ShrekFace size={40} />
              <div>
                <h2 className="text-2xl font-extrabold text-green-400 tracking-wide">ShrekCAPTCHA™</h2>
                <p className="text-gray-400 text-xs">Prove you are not a robot. Prove you are an ogre.</p>
              </div>
            </div>
            <button onClick={handleOnionClick} className="text-3xl select-none focus:outline-none transition-transform active:scale-90" title="" suppressHydrationWarning style={{ background: 'none', border: 'none', cursor: 'default', padding: '4px' }}>🧅</button>
          </div>
          <div className="w-full border-t border-gray-700" />
          <ShrekCaptcha onVerified={handleCaptchaVerified} jumpToStep={captchaJumpStep} />
          <div className="w-full border-t border-gray-700" />
          <div className="flex items-center justify-between w-full">
            <div className="flex flex-col">
              <span className="text-gray-500 text-xs font-bold tracking-tight">ShrekCAPTCHA™</span>
              <span className="text-gray-600 text-xs">Swamp - Privacy - Terms</span>
            </div>
            <span className="text-2xl">🌿</span>
          </div>
        </div>
        {showStepPicker && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80" onClick={() => setShowStepPicker(false)}>
            <div className="bg-gray-900 border border-green-700 rounded-2xl p-6 flex flex-col items-center gap-4 w-72 shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center gap-2">
                <span className="text-3xl">🧅</span>
                <h3 className="text-green-400 font-extrabold text-lg tracking-wide">Skip to Step</h3>
              </div>
              <p className="text-gray-400 text-xs text-center">The onion has spoken. Choose your destination.</p>
              <select
                className="w-full bg-gray-800 border border-green-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                defaultValue=""
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === 'smoltz') {
                    setShowStepPicker(false);
                    handleCaptchaVerified();
                  } else {
                    const num = parseInt(val, 10);
                    if (!isNaN(num)) {
                      setCaptchaJumpStep(num);
                      setShowStepPicker(false);
                    }
                  }
                }}
              >
                <option value="" disabled>— pick a step —</option>
                {Array.from({ length: 57 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>Step {n}</option>
                ))}
                <option value="smoltz">Smolt-Z</option>
              </select>
              <button
                onClick={() => setShowStepPicker(false)}
                className="text-gray-500 text-xs hover:text-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 bg-black border-b border-gray-800" suppressHydrationWarning>
        <input type="text" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)}
          className="bg-white text-gray-900 rounded px-4 py-2 text-sm w-56 focus:outline-none focus:ring-2 focus:ring-red-500" suppressHydrationWarning />
        <button onClick={() => router.back()} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-5 py-2 rounded text-sm transition-colors" suppressHydrationWarning>Exit</button>
      </div>

      <div className="px-6 pt-6 pb-2">
        <div className="flex items-center gap-3">
          <img src="/assets/images/Gemini_Generated_Image_xx93dyxx93dyxx93-removebg-preview-1777031164084.png" alt="Smolt-Z Logo" className="w-12 h-12 object-contain drop-shadow-lg" />
          <h1 className="text-4xl font-extrabold text-red-600 tracking-wide">SMOLT-Z GAMES</h1>
        </div>
      </div>

      <div className="flex-1 px-4 py-4 overflow-y-auto">
        {sitesLoading && <p className="text-gray-500 text-xs text-center mb-2">Loading sites...</p>}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {filtered.map((game) => (
            <div key={game.id} onClick={() => handleCardClick(game)}
              className="flex flex-col rounded-lg overflow-hidden border border-gray-700 hover:scale-105 transition-transform cursor-pointer">
              <div className="w-full aspect-square flex items-center justify-center relative overflow-hidden" style={{ backgroundColor: game.color }}>
                {game.type === 'sandboxx' ? (
                  <div className="flex items-center justify-center w-full h-full" style={{ background: '#0a0a0a' }}>
                    <div style={{ width: '72px', height: '72px', backgroundColor: '#facc15', borderRadius: '2px' }} />
                  </div>
                ) : game.type === 'silasfun' ? (
                  <div className="flex flex-col items-center justify-center w-full h-full gap-1" style={{ background: '#0d0d1a' }}>
                    <img
                      src="/assets/images/shrek-icon-web-icons-png-0-1777248794149.png"
                      alt="Shrek"
                      style={{ width: '80px', height: '80px', objectFit: 'contain' }}
                    />
                    <span className="text-white font-black text-sm tracking-widest" style={{ textShadow: '0 0 12px #a78bfa' }}>Silas.Fun</span>
                  </div>
                ) : game.type === 'sandboxels' ? (
                  <div className="flex items-center justify-center w-full h-full p-2">
                    <img
                      src="/assets/images/image-1787605762645.png"
                      alt="Sandboxels"
                      style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '12px' }}
                    />
                  </div>
                ) : game.image ? (
                  <Image src={game.image} alt={game.name} fill className="object-contain p-2" unoptimized />
                ) : (
                  <span className="text-white text-xs font-bold text-center px-2 opacity-70">{game.name}</span>
                )}
              </div>
              <div className="bg-gray-900 px-2 py-1.5 flex items-center justify-between">
                <p className="text-white text-xs font-medium truncate">{game.name}</p>
                {adminUnlocked && (
                  <button onClick={(e) => { e.stopPropagation(); handleDeleteSite(game); }}
                    className="text-red-500 hover:text-red-300 text-xs ml-1 flex-shrink-0" title="Delete" suppressHydrationWarning>✕</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Full-screen overlay for regular games */}
      {activeGame && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black">
          <div className="relative w-full h-full flex flex-col">
            <div className="w-full flex items-center justify-between px-4 py-2 z-10 flex-shrink-0" style={{ backgroundColor: '#0a0f1e' }}>
              <div className="flex items-center gap-3">
                <img src="/assets/images/Gemini_Generated_Image_xx93dyxx93dyxx93-removebg-preview-1777031164084.png" alt="Smolt-Z Logo" className="w-6 h-6 object-contain" />
                <span className="text-white font-extrabold text-lg tracking-widest">SMOLT-Z GAMES</span>
                {activeGame.barText && activeGame.barText !== 'SMOLT-Z GAMES' && (
                  <span className="text-yellow-400 text-xs font-medium ml-2">{activeGame.barText}</span>
                )}
              </div>
              <button onClick={() => setActiveGame(null)} className="bg-black hover:bg-gray-900 text-white font-bold px-4 py-1 rounded text-sm transition-colors" suppressHydrationWarning>Close</button>
            </div>
            <iframe src={activeGame.embedUrl} className="w-full flex-1 border-0" allowFullScreen title={activeGame.name} allow="autoplay; fullscreen" />
          </div>
        </div>
      )}

      {/* Secret dot */}
      {showAdminDot && (
        <button onClick={() => setAdminPanelOpen(true)}
          className="fixed bottom-2 left-2 z-40 rounded-full focus:outline-none"
          style={{ width: 8, height: 8, backgroundColor: 'rgba(255,255,255,0.12)', border: 'none', padding: 0 }}
          aria-label="Admin" suppressHydrationWarning />
      )}

      {/* SandBoxx overlay */}
      {sandBoxxOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black">
          <SandBoxx onClose={() => setSandBoxxOpen(false)} />
        </div>
      )}

      {/* Sandboxels overlay */}
      {sandboxelsOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black">
          <div className="flex items-center justify-between px-4 py-2 bg-black border-b border-gray-800">
            <span className="text-white font-bold text-sm">Sandboxels</span>
            <button onClick={() => setSandboxelsOpen(false)} className="bg-black hover:bg-gray-900 text-white font-bold px-4 py-1 rounded text-sm transition-colors" suppressHydrationWarning>Close</button>
          </div>
          <iframe src="https://aenguspatterson.com/pages/games/sandboxels-main/index.html" className="w-full flex-1 border-0" allowFullScreen title="Sandboxels" allow="autoplay; fullscreen" />
        </div>
      )}

      {amIARobotOpen && (
        <AmIARobot onClose={() => setAmIARobotOpen(false)} />
      )}

      {/* Silas.Fun game selection overlay — Neal.fun style */}
      {silasFunOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto" style={{ backgroundColor: '#ffffff' }}>
          {/* Close button top-right */}
          <button
            onClick={() => setSilasFunOpen(false)}
            className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 font-bold text-2xl leading-none z-10 transition-colors"
            suppressHydrationWarning
            aria-label="Close"
          >
            ✕
          </button>

          {/* Header */}
          <div className="flex flex-col items-center pt-10 pb-6 px-4">
            <h1
              className="font-black tracking-tight leading-none flex items-center"
              style={{
                fontSize: 'clamp(2.5rem, 8vw, 5rem)',
                fontFamily: '"Arial Black", "Arial Bold", sans-serif',
                color: '#111111',
                letterSpacing: '-0.02em',
              }}
            >
              SILAS<img src="/assets/images/shrek-icon-web-icons-png-0-1777248794149.png" alt="Shrek dot" style={{ width: 'clamp(2rem, 5vw, 3.5rem)', height: 'clamp(2rem, 5vw, 3.5rem)', objectFit: 'contain', display: 'inline-block', verticalAlign: 'middle', margin: '0 2px' }} />FUN
            </h1>
            <p className="text-gray-500 mt-2 text-base" style={{ fontFamily: 'Georgia, serif' }}>
              games and stuff by Silas
            </p>
          </div>

          {/* Game grid */}
          <div className="px-4 pb-12 max-w-5xl mx-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* SandBoxx card */}
              <button
                onClick={() => { setSilasFunOpen(false); setSandBoxxOpen(true); }}
                className="group relative overflow-hidden rounded-2xl border border-gray-200 hover:border-gray-400 transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 cursor-pointer text-left"
                style={{ background: '#0a0a0a', height: '160px' }}
                suppressHydrationWarning
              >
                {/* Dark sky background */}
                <div className="absolute inset-0" style={{ background: '#0a0a14' }} />
                {/* Pixel stars */}
                {[
                  { top: '8%', left: '12%', size: 4 },
                  { top: '15%', left: '35%', size: 6 },
                  { top: '6%', left: '58%', size: 4 },
                  { top: '20%', left: '75%', size: 5 },
                  { top: '30%', left: '20%', size: 3 },
                  { top: '10%', left: '88%', size: 4 },
                  { top: '40%', left: '50%', size: 3 },
                  { top: '25%', left: '65%', size: 5 },
                  { top: '35%', left: '8%', size: 4 },
                  { top: '18%', left: '45%', size: 3 },
                  { top: '5%', left: '70%', size: 6 },
                  { top: '28%', left: '90%', size: 4 },
                ].map((star, i) => (
                  <div
                    key={i}
                    className="absolute"
                    style={{
                      top: star.top,
                      left: star.left,
                      width: `${star.size}px`,
                      height: `${star.size}px`,
                      background: i % 3 === 0 ? '#7dd3fc' : '#ffffff',
                      imageRendering: 'pixelated',
                    }}
                  />
                ))}
                {/* Bottom dirt/sand strip — pixel art style */}
                <div
                  className="absolute bottom-0 left-0 right-0"
                  style={{
                    height: '38px',
                    background: 'linear-gradient(180deg, #78350f 0%, #92400e 30%, #b45309 60%, #d97706 80%, #f59e0b 100%)',
                    imageRendering: 'pixelated',
                  }}
                />
                {/* Pixel grass/green accent on top of dirt */}
                <div
                  className="absolute left-0 right-0"
                  style={{
                    bottom: '34px',
                    height: '6px',
                    background: 'repeating-linear-gradient(90deg, #16a34a 0px, #16a34a 6px, #15803d 6px, #15803d 12px, #4ade80 12px, #4ade80 14px, #15803d 14px, #15803d 18px)',
                    imageRendering: 'pixelated',
                  }}
                />
                {/* SandBoxx text — pixel font style */}
                <div className="absolute inset-0 flex items-center justify-center" style={{ paddingBottom: '28px' }}>
                  <span
                    className="font-black text-white"
                    style={{
                      fontSize: 'clamp(1.3rem, 3vw, 1.7rem)',
                      fontFamily: '"Courier New", "Lucida Console", monospace',
                      textShadow: '2px 2px 0 #000, -1px 0 0 #000, 0 -1px 0 #000, 1px 0 0 #000, 0 1px 0 #000',
                      letterSpacing: '0.05em',
                      imageRendering: 'pixelated',
                    }}
                  >
                    SandBoxx
                  </span>
                </div>
              </button>

              {/* Am I a Robot card */}
              <button
                onClick={() => { setSilasFunOpen(false); setAmIARobotOpen(true); }}
                className="group relative overflow-hidden rounded-2xl border border-gray-200 hover:border-gray-400 transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 cursor-pointer text-left"
                style={{ background: '#f9fafb', height: '160px' }}
                suppressHydrationWarning
              >
                {/* Light gray background like reCAPTCHA */}
                <div className="absolute inset-0" style={{ background: '#f9fafb' }} />

                {/* Main CAPTCHA widget area */}
                <div className="absolute inset-0 flex flex-col">
                  {/* Top row: checkbox + label */}
                  <div className="flex-1 flex items-center gap-3 px-4 pt-3">
                    {/* Checkbox */}
                    <div
                      className="flex-shrink-0 w-7 h-7 rounded border-2 flex items-center justify-center"
                      style={{ borderColor: '#9ca3af', background: '#fff' }}
                    >
                      {/* empty checkbox */}
                    </div>
                    {/* Label */}
                    <span
                      className="text-gray-800 font-semibold select-none"
                      style={{ fontSize: '1.05rem' }}
                    >
                      Am I a Robot?
                    </span>
                  </div>

                  {/* Bottom bar — reCAPTCHA style */}
                  <div
                    className="flex items-center justify-between px-3 py-1.5"
                    style={{ background: '#e5e7eb', borderTop: '1px solid #d1d5db' }}
                  >
                    <span className="text-gray-400 text-xs font-semibold tracking-wide select-none">reCAPTCHA</span>
                    <div className="flex items-center gap-1">
                      {/* reCAPTCHA icon */}
                      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
                        <circle cx="12" cy="12" r="10" fill="#4285f4" />
                        <path d="M8 12l3 3 5-5" stroke="white" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                      <span className="text-gray-500 text-xs select-none">Privacy - Terms</span>
                    </div>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin panel */}
      {adminPanelOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-80 px-4">
          <div className="bg-gray-900 border border-gray-700 rounded-xl p-6 w-full max-w-md shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-white font-extrabold text-lg tracking-wide">Admin Panel</h2>
              <button onClick={() => { setAdminPanelOpen(false); setAdminCodeInput(''); setAdminCodeError(null); }}
                className="text-gray-400 hover:text-white text-xl font-bold" suppressHydrationWarning>✕</button>
            </div>
            {!adminUnlocked ? (
              <form onSubmit={handleAdminCodeSubmit} className="flex flex-col gap-3" suppressHydrationWarning>
                <p className="text-gray-400 text-sm">Sign in as admin to continue</p>
                <input type="email" placeholder="Email" value={adminEmailInput} autoComplete="username" required
                  onChange={(e) => { setAdminEmailInput(e.target.value); setAdminCodeError(null); }}
                  className="bg-black border border-gray-600 text-white rounded px-4 py-2 text-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                  autoFocus suppressHydrationWarning />
                <input type="password" placeholder="Password" value={adminCodeInput} autoComplete="current-password" required
                  onChange={(e) => { setAdminCodeInput(e.target.value); setAdminCodeError(null); }}
                  className="bg-black border border-gray-600 text-white rounded px-4 py-2 text-lg w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                  suppressHydrationWarning />
                {adminCodeError && <p className="text-red-500 text-sm font-semibold">{adminCodeError}</p>}
                <button type="submit" disabled={adminSigningIn}
                  className="bg-green-700 hover:bg-green-800 disabled:opacity-50 text-white font-bold px-6 py-2 rounded w-full transition-colors" suppressHydrationWarning>
                  {adminSigningIn ? 'Signing in...' : 'Sign in'}
                </button>
              </form>
            ) : (
              <>
                <form onSubmit={handleAddSite} className="flex flex-col gap-2" suppressHydrationWarning>
                  <p className="text-gray-300 text-sm font-semibold">Add New Site (saved to Supabase)</p>
                  <input type="text" placeholder="Site name" value={addName} onChange={(e) => setAddName(e.target.value)}
                    className="bg-black border border-gray-600 text-white rounded px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500" suppressHydrationWarning />
                  <input type="text" placeholder="URL (e.g. https://example.com)" value={addUrl} onChange={(e) => setAddUrl(e.target.value)}
                    className="bg-black border border-gray-600 text-white rounded px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500" suppressHydrationWarning />
                  <div className="flex flex-col gap-1">
                    <label className="text-gray-400 text-xs">Image (optional)</label>
                    <input
                      ref={addImageInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        setAddImageFile(file);
                      }}
                      className="bg-black border border-gray-600 text-white rounded px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500 file:mr-3 file:py-1 file:px-3 file:rounded file:border-0 file:text-xs file:font-semibold file:bg-gray-700 file:text-white hover:file:bg-gray-600"
                      suppressHydrationWarning
                    />
                    {addImageFile && <p className="text-green-400 text-xs truncate">Selected: {addImageFile.name}</p>}
                  </div>
                  <input type="text" placeholder="Top bar hint (optional)" value={addBarText} onChange={(e) => setAddBarText(e.target.value)}
                    className="bg-black border border-gray-600 text-white rounded px-3 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500" suppressHydrationWarning />
                  {addError && <p className="text-red-500 text-xs">{addError}</p>}
                  <button type="submit" disabled={addLoading}
                    className="bg-green-700 hover:bg-green-800 disabled:opacity-50 text-white font-bold px-4 py-2 rounded text-sm transition-colors" suppressHydrationWarning>
                    {addLoading ? 'Saving...' : '+ Add Site'}
                  </button>
                </form>
                {allGames.length > 0 && (
                  <div className="flex flex-col gap-2 mt-2">
                    <p className="text-gray-300 text-sm font-semibold">All Sites</p>
                    <div className="flex flex-col gap-1 max-h-40 overflow-y-auto">
                      {allGames.map((g) => (
                        <div key={g.id} className="flex items-center justify-between bg-gray-800 rounded px-3 py-1.5">
                          <span className="text-white text-xs truncate flex-1">{g.name}</span>
                          {g.fromDb && <span className="text-blue-400 text-xs mr-2">DB</span>}
                          <button onClick={() => handleDeleteSite(g)}
                            className="text-red-400 hover:text-red-200 text-xs ml-2 flex-shrink-0 font-bold" suppressHydrationWarning>Delete</button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
