'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';

interface AmIARobotProps {
  onClose: () => void;
}

// ─── Challenge 1: Checkbox ────────────────────────────────────────────────────
// (handled inline in main component)

// ─── Challenge 2: Math Grid ───────────────────────────────────────────────────
interface MathCell { a: number; op: string; b: number; answer: number; }
function generateMathCells(): MathCell[] {
  const ops = ['+', '-', '×'];
  return Array.from({ length: 16 }, () => {
    const op = ops[Math.floor(Math.random() * ops.length)];
    let a: number, b: number, answer: number;
    if (op === '+') { a = Math.floor(Math.random() * 15) + 1; b = Math.floor(Math.random() * 15) + 1; answer = a + b; }
    else if (op === '-') { a = Math.floor(Math.random() * 15) + 6; b = Math.floor(Math.random() * 5) + 1; answer = a - b; }
    else { a = Math.floor(Math.random() * 9) + 2; b = Math.floor(Math.random() * 9) + 2; answer = a * b; }
    return { a, op, b, answer };
  });
}

function StepMathGrid({ stepNum, total, onComplete }: { stepNum: number; total: number; onComplete: () => void }) {
  const [cells] = useState<MathCell[]>(() => generateMathCells());
  const primeIndices = cells.reduce<number[]>((acc, c, i) => {
    const isPrime = (n: number) => { if (n < 2) return false; for (let x = 2; x <= Math.sqrt(n); x++) if (n % x === 0) return false; return true; };
    if (isPrime(c.answer)) acc.push(i);
    return acc;
  }, []);
  const targets = primeIndices.length > 0 ? primeIndices : cells.reduce<number[]>((acc, c, i) => { if (c.answer % 2 === 0) acc.push(i); return acc; }, []).slice(0, 4);
  const label = primeIndices.length > 0 ? 'prime' : 'even';

  const [clicked, setClicked] = useState<Set<number>>(new Set());
  const [wrongIdx, setWrongIdx] = useState<number | null>(null);
  const [attempts, setAttempts] = useState(0);

  const handleClick = (idx: number) => {
    if (clicked.has(idx)) return;
    if (targets.includes(idx)) {
      const next = new Set(clicked);
      next.add(idx);
      setClicked(next);
      if (next.size === targets.length) setTimeout(() => onComplete(), 500);
    } else {
      setWrongIdx(idx);
      setAttempts(a => a + 1);
      setTimeout(() => setWrongIdx(null), 700);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <p className="text-blue-600 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-gray-800 text-base text-center font-semibold">
        Click all squares where the answer is <span className="text-red-600 font-bold">{label}</span>
      </p>
      <p className="text-gray-500 text-xs text-center">
        {clicked.size} of {targets.length} found{attempts > 0 ? ` · ${attempts} wrong click${attempts > 1 ? 's' : ''}` : ''}
      </p>
      {wrongIdx !== null && <p className="text-red-500 text-sm font-bold animate-bounce">That answer is not {label}!</p>}
      <div className="grid gap-1.5 w-full" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
        {cells.map((cell, idx) => {
          const isTarget = targets.includes(idx);
          const isClicked = clicked.has(idx);
          const isWrong = wrongIdx === idx;
          return (
            <button
              key={idx}
              onClick={() => handleClick(idx)}
              disabled={isClicked}
              className={`aspect-square rounded-lg flex flex-col items-center justify-center transition-all border-2 select-none text-xs font-bold ${
                isClicked
                  ? 'bg-green-100 border-green-400 text-green-700'
                  : isWrong
                  ? 'bg-red-100 border-red-400 text-red-700' :'bg-gray-50 border-gray-300 hover:border-blue-400 hover:bg-blue-50 text-gray-800'
              }`}
              suppressHydrationWarning
            >
              {isClicked ? (
                <span className="text-green-600 text-base">✓</span>
              ) : (
                <>
                  <span className="text-xs leading-tight">{cell.a} {cell.op} {cell.b}</span>
                  <span className="text-gray-400 text-xs">= ?</span>
                </>
              )}
            </button>
          );
        })}
      </div>
      <p className="text-gray-400 text-xs italic">Find all {targets.length} squares with a {label} answer</p>
    </div>
  );
}

// ─── Challenge 3: Chess vs AI ─────────────────────────────────────────────────
type ChessPiece = { type: string; color: 'w' | 'b' } | null;
type ChessBoard = ChessPiece[][];

function initChessBoard(): ChessBoard {
  let b: ChessBoard = Array.from({ length: 8 }, () => Array(8).fill(null));
  const backRow = ['R','N','B','Q','K','B','N','R'];
  for (let c = 0; c < 8; c++) {
    b[0][c] = { type: backRow[c], color: 'b' };
    b[1][c] = { type: 'P', color: 'b' };
    b[6][c] = { type: 'P', color: 'w' };
    b[7][c] = { type: backRow[c], color: 'w' };
  }
  return b;
}

function pieceSymbol(p: ChessPiece): string {
  if (!p) return '';
  const symbols: Record<string, Record<string, string>> = {
    w: { K:'♔', Q:'♕', R:'♖', B:'♗', N:'♘', P:'♙' },
    b: { K:'♚', Q:'♛', R:'♜', B:'♝', N:'♞', P:'♟' },
  };
  return symbols[p.color][p.type] || '';
}

function getChessMoves(board: ChessBoard, row: number, col: number): [number, number][] {
  const piece = board[row][col];
  if (!piece) return [];
  const moves: [number, number][] = [];
  const { type, color } = piece;
  const opp = color === 'w' ? 'b' : 'w';
  const inBounds = (r: number, c: number) => r >= 0 && r < 8 && c >= 0 && c < 8;
  const addSlide = (dr: number, dc: number) => {
    let r = row + dr, c = col + dc;
    while (inBounds(r, c)) {
      if (!board[r][c]) { moves.push([r, c]); r += dr; c += dc; }
      else { if (board[r][c]!.color === opp) moves.push([r, c]); break; }
    }
  };
  if (type === 'P') {
    const dir = color === 'w' ? -1 : 1;
    const startRow = color === 'w' ? 6 : 1;
    if (inBounds(row + dir, col) && !board[row + dir][col]) {
      moves.push([row + dir, col]);
      if (row === startRow && !board[row + 2 * dir][col]) moves.push([row + 2 * dir, col]);
    }
    for (const dc of [-1, 1]) {
      if (inBounds(row + dir, col + dc) && board[row + dir][col + dc]?.color === opp)
        moves.push([row + dir, col + dc]);
    }
  } else if (type === 'N') {
    for (const [dr, dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]) {
      let r = row + dr, c = col + dc;
      if (inBounds(r, c) && board[r][c]?.color !== color) moves.push([r, c]);
    }
  } else if (type === 'K') {
    for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) {
      let r = row + dr, c = col + dc;
      if (inBounds(r, c) && board[r][c]?.color !== color) moves.push([r, c]);
    }
  } else if (type === 'R') { addSlide(-1,0); addSlide(1,0); addSlide(0,-1); addSlide(0,1); }
  else if (type === 'B') { addSlide(-1,-1); addSlide(-1,1); addSlide(1,-1); addSlide(1,1); }
  else if (type === 'Q') {
    addSlide(-1,0); addSlide(1,0); addSlide(0,-1); addSlide(0,1);
    addSlide(-1,-1); addSlide(-1,1); addSlide(1,-1); addSlide(1,1);
  }
  return moves;
}

function evaluateChessBoard(board: ChessBoard): number {
  const vals: Record<string, number> = { P:1, N:3, B:3, R:5, Q:9, K:100 };
  let score = 0;
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = board[r][c];
      if (p) score += (p.color === 'w' ? -1 : 1) * (vals[p.type] || 0);
    }
  return score;
}

function getAllMoves(board: ChessBoard, color: 'w' | 'b'): [number, number, number, number][] {
  const moves: [number, number, number, number][] = [];
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++)
      if (board[r][c]?.color === color)
        for (const [tr, tc] of getChessMoves(board, r, c))
          moves.push([r, c, tr, tc]);
  return moves;
}

function applyChessMove(board: ChessBoard, fr: number, fc: number, tr: number, tc: number): ChessBoard {
  const nb = board.map(row => [...row]);
  nb[tr][tc] = nb[fr][fc];
  nb[fr][fc] = null;
  if (nb[tr][tc]?.type === 'P' && (tr === 0 || tr === 7))
    nb[tr][tc] = { type: 'Q', color: nb[tr][tc]!.color };
  return nb;
}

function minimax(board: ChessBoard, depth: number, alpha: number, beta: number, maximizing: boolean): number {
  if (depth === 0) return evaluateChessBoard(board);
  const color = maximizing ? 'b' : 'w';
  const moves = getAllMoves(board, color);
  if (moves.length === 0) return maximizing ? -Infinity : Infinity;
  if (maximizing) {
    let best = -Infinity;
    for (const [fr, fc, tr, tc] of moves) {
      const nb = applyChessMove(board, fr, fc, tr, tc);
      best = Math.max(best, minimax(nb, depth - 1, alpha, beta, false));
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  } else {
    let best = Infinity;
    for (const [fr, fc, tr, tc] of moves) {
      const nb = applyChessMove(board, fr, fc, tr, tc);
      best = Math.min(best, minimax(nb, depth - 1, alpha, beta, true));
      beta = Math.min(beta, best);
      if (beta <= alpha) break;
    }
    return best;
  }
}

function StepChess({ stepNum, total, onComplete }: { stepNum: number; total: number; onComplete: () => void }) {
  const [board, setBoard] = useState<ChessBoard>(initChessBoard);
  const [selected, setSelected] = useState<[number, number] | null>(null);
  const [validMoves, setValidMoves] = useState<[number, number][]>([]);
  const [turn, setTurn] = useState<'w' | 'b'>('w');
  const [status, setStatus] = useState('');
  const [gameOver, setGameOver] = useState(false);
  const [thinking, setThinking] = useState(false);

  const checkKingCaptured = (b: ChessBoard, color: 'w' | 'b') => {
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++)
        if (b[r][c]?.type === 'K' && b[r][c]?.color === color) return false;
    return true;
  };

  const doAIMove = useCallback((b: ChessBoard) => {
    setThinking(true);
    setTimeout(() => {
      const moves = getAllMoves(b, 'b');
      if (moves.length === 0) { setStatus('AI has no moves! You win!'); setGameOver(true); setThinking(false); return; }
      let bestScore = -Infinity;
      let bestMove = moves[0];
      for (const [fr, fc, tr, tc] of moves) {
        const nb = applyChessMove(b, fr, fc, tr, tc);
        let score = minimax(nb, 2, -Infinity, Infinity, false);
        if (score > bestScore) { bestScore = score; bestMove = [fr, fc, tr, tc]; }
      }
      const [fr, fc, tr, tc] = bestMove;
      const nb = applyChessMove(b, fr, fc, tr, tc);
      setBoard(nb);
      if (checkKingCaptured(nb, 'w')) {
        setStatus('AI captured your king. You lose!');
        setGameOver(true);
      } else {
        setStatus('Your turn (white)');
        setTurn('w');
      }
      setThinking(false);
    }, 100);
  }, []);

  const handleSquareClick = (row: number, col: number) => {
    if (turn !== 'w' || gameOver || thinking) return;
    if (selected) {
      const isValid = validMoves.some(([r, c]) => r === row && c === col);
      if (isValid) {
        const nb = applyChessMove(board, selected[0], selected[1], row, col);
        setBoard(nb);
        setSelected(null);
        setValidMoves([]);
        if (checkKingCaptured(nb, 'b')) {
          setStatus('You captured the AI king! You win!');
          setGameOver(true);
          setTimeout(() => onComplete(), 1000);
          return;
        }
        setTurn('b');
        setStatus('AI is thinking...');
        doAIMove(nb);
      } else if (board[row][col]?.color === 'w') {
        setSelected([row, col]);
        setValidMoves(getChessMoves(board, row, col));
      } else {
        setSelected(null);
        setValidMoves([]);
      }
    } else {
      if (board[row][col]?.color === 'w') {
        setSelected([row, col]);
        setValidMoves(getChessMoves(board, row, col));
        setStatus('');
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <p className="text-blue-600 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-gray-800 text-base text-center font-semibold">Beat the chess AI <span className="text-red-600 font-bold">(nearly unbeatable)</span></p>
      <p className="text-gray-500 text-xs text-center">You are white ♔. Capture the black king ♚ to pass.</p>
      {status && <p className={`text-sm font-bold ${gameOver && status.includes('win') ? 'text-green-600' : gameOver ? 'text-red-500' : 'text-blue-600'}`}>{status}</p>}
      {thinking && <p className="text-orange-500 text-xs animate-pulse">AI thinking...</p>}
      <div className="border-2 border-gray-400 rounded overflow-hidden" style={{ width: 'min(320px, 90vw)', height: 'min(320px, 90vw)' }}>
        {board.map((row, ri) => (
          <div key={ri} className="flex" style={{ height: '12.5%' }}>
            {row.map((cell, ci) => {
              const isLight = (ri + ci) % 2 === 0;
              const isSelected = selected?.[0] === ri && selected?.[1] === ci;
              const isValid = validMoves.some(([r, c]) => r === ri && c === ci);
              return (
                <button
                  key={ci}
                  onClick={() => handleSquareClick(ri, ci)}
                  className={`flex-1 flex items-center justify-center text-xl font-bold transition-all select-none ${
                    isSelected ? 'bg-yellow-300' : isValid ? (isLight ?'bg-green-200' : 'bg-green-300') :
                    isLight ? 'bg-amber-100' : 'bg-amber-700'
                  }`}
                  suppressHydrationWarning
                >
                  {isValid && !cell && <span className="w-3 h-3 rounded-full bg-green-500 opacity-60" />}
                  {cell && <span className={cell.color === 'w' ? 'text-gray-900' : 'text-gray-800'} style={{ fontSize: 'clamp(14px, 3.5vw, 22px)' }}>{pieceSymbol(cell)}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      {gameOver && !status.includes('win') && (
        <button onClick={() => { setBoard(initChessBoard()); setTurn('w'); setGameOver(false); setSelected(null); setValidMoves([]); setStatus(''); }} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-lg text-sm" suppressHydrationWarning>Restart</button>
      )}
    </div>
  );
}

// ─── Challenge 4: Tic-Tac-Toe vs AI ──────────────────────────────────────────
type TTTBoard = (null | 'X' | 'O')[];

function tttWinner(b: TTTBoard): 'X' | 'O' | null {
  const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  for (const [a, bb, c] of lines)
    if (b[a] && b[a] === b[bb] && b[a] === b[c]) return b[a] as 'X' | 'O';
  return null;
}

function tttMinimax(b: TTTBoard, isMax: boolean): number {
  const w = tttWinner(b);
  if (w === 'O') return 10;
  if (w === 'X') return -10;
  if (b.every(c => c !== null)) return 0;
  if (isMax) {
    let best = -Infinity;
    for (let i = 0; i < 9; i++) if (!b[i]) { const nb = [...b]; nb[i] = 'O'; best = Math.max(best, tttMinimax(nb, false)); }
    return best;
  } else {
    let best = Infinity;
    for (let i = 0; i < 9; i++) if (!b[i]) { const nb = [...b]; nb[i] = 'X'; best = Math.min(best, tttMinimax(nb, true)); }
    return best;
  }
}

function tttBestMove(b: TTTBoard): number {
  let best = -Infinity, move = -1;
  for (let i = 0; i < 9; i++) {
    if (!b[i]) {
      const nb = [...b]; nb[i] = 'O';
      let score = tttMinimax(nb, false);
      if (score > best) { best = score; move = i; }
    }
  }
  return move;
}

function StepTicTacToe({ stepNum, total, onComplete }: { stepNum: number; total: number; onComplete: () => void }) {
  const [board, setBoard] = useState<TTTBoard>(Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [winner, setWinner] = useState<'X' | 'O' | null | 'draw'>(null);
  const [thinking, setThinking] = useState(false);

  const handleClick = (i: number) => {
    if (board[i] || winner || turn !== 'X' || thinking) return;
    const nb = [...board]; nb[i] = 'X';
    const w = tttWinner(nb);
    setBoard(nb);
    if (w) { setWinner(w); return; }
    if (nb.every(c => c !== null)) { setWinner('draw'); return; }
    setTurn('O');
    setThinking(true);
    setTimeout(() => {
      let move = tttBestMove(nb);
      const nb2 = [...nb]; nb2[move] = 'O';
      const w2 = tttWinner(nb2);
      setBoard(nb2);
      if (w2) { setWinner(w2); setThinking(false); return; }
      if (nb2.every(c => c !== null)) { setWinner('draw'); setThinking(false); return; }
      setTurn('X');
      setThinking(false);
    }, 400);
  };

  useEffect(() => {
    if (winner === 'X') setTimeout(() => onComplete(), 800);
  }, [winner, onComplete]);

  const reset = () => { setBoard(Array(9).fill(null)); setTurn('X'); setWinner(null); setThinking(false); };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-blue-600 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-gray-800 text-base text-center font-semibold">Beat the Tic-Tac-Toe AI <span className="text-red-600 font-bold">(perfect play)</span></p>
      <p className="text-gray-500 text-xs text-center">You are X. The AI plays perfectly — a draw is the best possible outcome.</p>
      {winner === 'X' && <p className="text-green-600 font-bold text-lg">You won! 🎉 (How?!)</p>}
      {winner === 'O' && <p className="text-red-500 font-bold">AI wins. Try again.</p>}
      {winner === 'draw' && <p className="text-orange-500 font-bold">Draw! The AI accepted this... barely.</p>}
      {!winner && <p className="text-gray-600 text-sm">{thinking ? 'AI thinking...' : "Your turn (X)"}</p>}
      <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(3, 1fr)', width: 'min(240px, 80vw)' }}>
        {board.map((cell, i) => (
          <button
            key={i}
            onClick={() => handleClick(i)}
            className={`aspect-square rounded-xl text-4xl font-black flex items-center justify-center border-2 transition-all select-none ${
              cell === 'X' ? 'bg-blue-100 border-blue-400 text-blue-600' :
              cell === 'O'? 'bg-red-100 border-red-400 text-red-600' : 'bg-gray-100 border-gray-300 hover:bg-blue-50 hover:border-blue-300'
            }`}
            suppressHydrationWarning
          >{cell || ''}</button>
        ))}
      </div>
      {winner && winner !== 'X' && (
        <button onClick={reset} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-lg text-sm" suppressHydrationWarning>Try Again</button>
      )}
      {winner === 'draw' && (
        <button onClick={() => onComplete()} className="bg-green-600 hover:bg-green-700 text-white font-bold px-4 py-2 rounded-lg text-sm" suppressHydrationWarning>Accept Draw & Continue</button>
      )}
    </div>
  );
}

// ─── Challenge 5: Reaction Time < 200ms ──────────────────────────────────────
function StepFastReaction({ stepNum, total, onComplete }: { stepNum: number; total: number; onComplete: () => void }) {
  const [phase, setPhase] = useState<'wait' | 'ready' | 'go' | 'result'>('wait');
  const [startTime, setStartTime] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [failed, setFailed] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const maxMs = 200;

  const reset = useCallback(() => {
    setFailed(false);
    setPhase('ready');
    const delay = 2000 + Math.random() * 5000;
    timerRef.current = setTimeout(() => {
      setPhase('go');
      setStartTime(Date.now());
    }, delay);
  }, []);

  useEffect(() => { reset(); return () => { if (timerRef.current) clearTimeout(timerRef.current); }; }, [reset]);

  const handleClick = () => {
    if (phase === 'ready') { if (timerRef.current) clearTimeout(timerRef.current); setFailed(true); setPhase('result'); return; }
    if (phase === 'go') {
      const ms = Date.now() - startTime;
      setElapsed(ms);
      setPhase('result');
      if (ms <= maxMs) setTimeout(() => onComplete(), 800);
      else setFailed(true);
    }
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <p className="text-blue-600 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-gray-800 text-base text-center font-semibold">Click the instant it turns <span className="text-green-600 font-bold">green</span>!</p>
      <p className="text-gray-500 text-xs text-center">Must react in under <span className="text-red-600 font-bold">{maxMs}ms</span>. Humans average 250ms.</p>
      {phase === 'result' && failed && (
        <div className="flex flex-col items-center gap-2">
          <p className="text-red-500 font-bold">{elapsed === 0 ? 'Too early!' : `${elapsed}ms — need under ${maxMs}ms`}</p>
          <button onClick={reset} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-2 rounded-lg text-sm" suppressHydrationWarning>Try Again</button>
        </div>
      )}
      {phase === 'result' && !failed && <p className="text-green-600 font-bold text-xl">{elapsed}ms ✓</p>}
      <button
        onClick={handleClick}
        className={`w-36 h-36 rounded-full flex items-center justify-center transition-all select-none text-5xl border-4 ${phase === 'go' ? 'bg-green-400 border-green-600 scale-110 shadow-lg' : 'bg-gray-200 border-gray-400'}`}
        suppressHydrationWarning
      >{phase === 'go' ? '🟢' : '⬛'}</button>
      {phase === 'ready' && <p className="text-orange-500 text-sm animate-pulse font-semibold">Wait for green...</p>}
    </div>
  );
}

// ─── Challenge 6: Pixel-perfect color match ───────────────────────────────────
function StepColorMatch({ stepNum, total, onComplete }: { stepNum: number; total: number; onComplete: () => void }) {
  const [target] = useState<[number, number, number]>(() => [
    Math.floor(50 + Math.random() * 180), Math.floor(50 + Math.random() * 180), Math.floor(50 + Math.random() * 180),
  ]);
  const [r, setR] = useState(128);
  const [g, setG] = useState(128);
  const [b, setB] = useState(128);
  const [failed, setFailed] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const tolerance = 2;
  const dr = Math.abs(r - target[0]), dg = Math.abs(g - target[1]), db = Math.abs(b - target[2]);
  const closeEnough = dr <= tolerance && dg <= tolerance && db <= tolerance;
  const totalDiff = dr + dg + db;
  const warmth = Math.max(0, 100 - Math.round((totalDiff / 765) * 100));

  const handleSubmit = () => {
    if (closeEnough) setTimeout(() => onComplete(), 500);
    else { setFailed(true); setAttempts(a => a + 1); setTimeout(() => setFailed(false), 1200); }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-blue-600 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-gray-800 text-base text-center font-semibold">Match this color <span className="text-red-600 font-bold">exactly</span></p>
      <p className="text-gray-500 text-xs text-center">Tolerance: ±{tolerance} per channel</p>
      <div className="flex gap-4 justify-center">
        <div className="flex flex-col items-center gap-1">
          <span className="text-gray-500 text-xs font-bold uppercase">Target</span>
          <div className="w-20 h-20 rounded-xl border-2 border-gray-300 shadow" style={{ background: `rgb(${target[0]},${target[1]},${target[2]})` }} />
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-gray-500 text-xs font-bold uppercase">Yours</span>
          <div className="w-20 h-20 rounded-xl border-2 border-gray-300 shadow" style={{ background: `rgb(${r},${g},${b})` }} />
          <span className="text-gray-400 text-xs font-mono">{r},{g},{b}</span>
        </div>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
        <div className="h-2 rounded-full transition-all duration-300" style={{ width: `${warmth}%`, background: warmth > 95 ? '#16a34a' : warmth > 70 ? '#d97706' : '#dc2626' }} />
      </div>
      <p className="text-gray-500 text-xs">{warmth < 30 ? 'Way off.' : warmth < 70 ? 'Getting closer...' : warmth < 95 ? 'Almost...' : closeEnough ? '✓ Perfect!' : 'So close...'}</p>
      <div className="flex flex-col gap-3 w-full">
        {([['R', r, setR, '#dc2626'], ['G', g, setG, '#16a34a'], ['B', b, setB, '#2563eb']] as [string, number, React.Dispatch<React.SetStateAction<number>>, string][]).map(([ch, val, setter, color]) => (
          <div key={ch} className="flex items-center gap-3">
            <span className="text-xs font-black w-4 text-center" style={{ color }}>{ch}</span>
            <input type="range" min={0} max={255} value={val} onChange={(e) => setter(parseInt(e.target.value))}
              className="flex-1 h-3 rounded-full appearance-none cursor-pointer"
              style={{ background: `linear-gradient(to right, ${color} ${Math.round((val/255)*100)}%, #e5e7eb ${Math.round((val/255)*100)}%)` }}
              suppressHydrationWarning />
            <span className="text-gray-600 font-mono text-xs w-8 text-right">{val}</span>
          </div>
        ))}
      </div>
      {failed && <p className="text-red-500 text-sm font-bold animate-bounce">Not close enough. {attempts > 3 ? `${attempts} attempts.` : ''}</p>}
      <button onClick={handleSubmit} className={`font-bold px-6 py-2 rounded-lg transition-colors text-white ${closeEnough ? 'bg-green-600 hover:bg-green-700' : 'bg-gray-500 hover:bg-gray-600'}`} suppressHydrationWarning>Lock In Color</button>
    </div>
  );
}

// ─── Challenge 7: Memory sequence ────────────────────────────────────────────
function StepMemory({ stepNum, total, length, onComplete }: { stepNum: number; total: number; length: number; onComplete: () => void }) {
  const items = ['🤖','💻','🔌','⚡','🧠','📡','🔧','💾','🖥️'];
  const [sequence] = useState<number[]>(() => Array.from({ length }, () => Math.floor(Math.random() * items.length)));
  const [phase, setPhase] = useState<'showing' | 'input'>('showing');
  const [showIdx, setShowIdx] = useState(-1);
  const [userSeq, setUserSeq] = useState<number[]>([]);
  const [failed, setFailed] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [activeBtn, setActiveBtn] = useState<number | null>(null);

  useEffect(() => {
    let i = 0;
    const show = () => {
      if (i >= sequence.length) { setTimeout(() => setPhase('input'), 600); return; }
      setShowIdx(sequence[i]);
      setTimeout(() => { setShowIdx(-1); setTimeout(() => { i++; show(); }, 250); }, 600);
    };
    const t = setTimeout(show, 800);
    return () => clearTimeout(t);
  }, [sequence]);

  const handleInput = (idx: number) => {
    if (phase !== 'input') return;
    setActiveBtn(idx);
    setTimeout(() => setActiveBtn(null), 150);
    const next = [...userSeq, idx];
    const pos = next.length - 1;
    if (next[pos] !== sequence[pos]) {
      setFailed(true); setAttempts(a => a + 1); setUserSeq([]);
      setTimeout(() => setFailed(false), 900);
      return;
    }
    setUserSeq(next);
    if (next.length === sequence.length) setTimeout(() => onComplete(), 500);
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-blue-600 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-gray-800 text-base text-center font-semibold">{phase === 'showing' ? 'Memorize the sequence...' : `Repeat it (${userSeq.length}/${sequence.length})`}</p>
      <p className="text-gray-500 text-xs text-center">{length} items. Robots never forget.</p>
      {failed && <p className="text-red-500 font-bold animate-bounce">Wrong! {attempts > 1 ? `${attempts} mistakes.` : 'Start over.'}</p>}
      <div className="grid grid-cols-3 gap-2 w-full max-w-xs">
        {items.map((item, idx) => (
          <button key={idx} onClick={() => handleInput(idx)}
            className={`h-16 rounded-xl text-3xl flex items-center justify-center transition-all border-2 select-none ${showIdx === idx ? 'bg-blue-200 border-blue-500 scale-125' : activeBtn === idx ? 'bg-blue-100 border-blue-400 scale-110' : 'bg-gray-100 border-gray-300 hover:border-blue-400'}`}
            disabled={phase === 'showing'} suppressHydrationWarning>{item}</button>
        ))}
      </div>
      <p className="text-gray-400 text-xs italic">Progress: {userSeq.length}/{sequence.length}</p>
    </div>
  );
}

// ─── Challenge 8: Moving target ───────────────────────────────────────────────
function StepMovingTarget({ stepNum, total, needed, onComplete }: { stepNum: number; total: number; needed: number; onComplete: () => void }) {
  const [count, setCount] = useState(0);
  const [pos, setPos] = useState({ x: 50, y: 50 });
  const [flash, setFlash] = useState(false);
  const moveRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    moveRef.current = setInterval(() => setPos({ x: 5 + Math.random() * 88, y: 5 + Math.random() * 88 }), 450);
    return () => { if (moveRef.current) clearInterval(moveRef.current); };
  }, []);

  const handleClick = () => {
    const next = count + 1;
    setCount(next);
    setFlash(true);
    setTimeout(() => setFlash(false), 100);
    if (next >= needed) { if (moveRef.current) clearInterval(moveRef.current); setTimeout(() => onComplete(), 400); }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-blue-600 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-gray-800 text-base text-center font-semibold">Click the robot <span className="text-red-600 font-bold">{needed} times</span> — it moves!</p>
      <div className={`text-3xl font-extrabold transition-all ${flash ? 'text-blue-600' : 'text-gray-700'}`}>{count}/{needed}</div>
      <div className="relative w-full bg-gray-100 border-2 border-gray-300 rounded-xl overflow-hidden" style={{ height: 220 }}>
        <button onClick={handleClick}
          className="absolute transition-all duration-400 ease-in-out select-none hover:scale-110 active:scale-90"
          style={{ left: `${pos.x}%`, top: `${pos.y}%`, transform: 'translate(-50%, -50%)', fontSize: '28px' }}
          suppressHydrationWarning>🤖</button>
      </div>
    </div>
  );
}

// ─── Challenge 9: Precise slider ─────────────────────────────────────────────
function StepPreciseSlider({ stepNum, total, target, label, onComplete }: { stepNum: number; total: number; target: number; label: string; onComplete: () => void }) {
  const [value, setValue] = useState(0);
  const [submitted, setSubmitted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const tolerance = 1;

  const handleSubmit = () => {
    if (Math.abs(value - target) <= tolerance) { setSubmitted(true); setTimeout(() => onComplete(), 500); }
    else { setFailed(true); setAttempts(a => a + 1); setTimeout(() => setFailed(false), 1000); }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-blue-600 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-gray-800 text-base text-center font-semibold">{label}</p>
      <p className="text-blue-600 font-bold text-lg">Target: {target}% <span className="text-gray-500 text-sm font-normal">(±{tolerance}%)</span></p>
      <div className="text-4xl font-extrabold font-mono text-gray-800">{value}%</div>
      <input type="range" min={0} max={100} value={value}
        onChange={(e) => { setValue(parseInt(e.target.value)); setFailed(false); }}
        className="w-full h-4 rounded-full appearance-none cursor-pointer accent-blue-600"
        style={{ background: `linear-gradient(to right, #2563eb ${value}%, #e5e7eb ${value}%)` }}
        suppressHydrationWarning />
      <div className="flex justify-between w-full text-xs text-gray-400"><span>0%</span><span>100%</span></div>
      {failed && <p className="text-red-500 text-sm font-bold animate-bounce">Off by {Math.abs(value - target)}%. Need ±{tolerance}%. {attempts > 2 ? `(${attempts} attempts)` : ''}</p>}
      {submitted && <p className="text-green-600 font-bold">✓ Precise enough!</p>}
      <button onClick={handleSubmit} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2 rounded-lg transition-colors" suppressHydrationWarning>Lock In</button>
    </div>
  );
}

// ─── Challenge 10: Type exact text ───────────────────────────────────────────
function StepTypeExact({ stepNum, total, text, onComplete }: { stepNum: number; total: number; text: string; onComplete: () => void }) {
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);
  const [pasteWarning, setPasteWarning] = useState(false);
  const [attempts, setAttempts] = useState(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input === text) onComplete();
    else { setError(true); setAttempts(a => a + 1); setTimeout(() => setError(false), 1000); }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    setPasteWarning(true);
    setTimeout(() => setPasteWarning(false), 3000);
  };

  const correct = input.length > 0 && text.startsWith(input);

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-blue-600 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-gray-800 text-base text-center font-semibold">Type this <span className="text-red-600 font-bold">exactly</span> — no pasting:</p>
      <div className="bg-gray-100 border border-gray-300 rounded-xl px-4 py-3 w-full">
        <p className="text-blue-700 text-sm font-mono break-all leading-relaxed">{text}</p>
      </div>
      {pasteWarning && <p className="text-red-500 text-sm font-black animate-bounce">NO PASTING. Type it manually.</p>}
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 w-full" suppressHydrationWarning>
        <textarea value={input} onChange={(e) => { setInput(e.target.value); setError(false); }} onPaste={handlePaste}
          placeholder="Type here..." rows={3}
          className={`bg-white border text-gray-800 rounded-lg px-4 py-3 w-full focus:outline-none focus:ring-2 text-sm font-mono transition-all resize-none ${error ? 'border-red-400 focus:ring-red-400' : correct ? 'border-blue-400 focus:ring-blue-400' : 'border-gray-300 focus:ring-blue-400'}`}
          autoFocus suppressHydrationWarning />
        <p className="text-gray-400 text-xs">{input.length}/{text.length} characters</p>
        {error && <p className="text-red-500 text-xs text-center">Not exact. {attempts > 1 ? `${attempts} attempts.` : ''}</p>}
        <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-lg transition-colors" suppressHydrationWarning>Submit</button>
      </form>
    </div>
  );
}

// ─── Challenge 11: Find the odd symbol ───────────────────────────────────────
function StepFindOdd({ stepNum, total, onComplete }: { stepNum: number; total: number; onComplete: () => void }) {
  const symbols = Array(24).fill('◆');
  const oddSymbol = '◇';
  const [oddIdx] = useState(() => Math.floor(Math.random() * symbols.length));
  const [wrong, setWrong] = useState(false);
  const [attempts, setAttempts] = useState(0);

  const handleClick = (idx: number) => {
    if (idx === oddIdx) setTimeout(() => onComplete(), 400);
    else { setWrong(true); setAttempts(a => a + 1); setTimeout(() => setWrong(false), 700); }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-blue-600 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-gray-800 text-base text-center font-semibold">Find the <span className="text-red-600 font-bold">odd one out</span></p>
      <p className="text-gray-500 text-xs text-center">One symbol is slightly different. Look carefully.</p>
      {wrong && <p className="text-red-500 text-sm font-bold animate-bounce">That&apos;s not it. {attempts > 2 ? `${attempts} wrong clicks.` : 'Look closer.'}</p>}
      <div className="grid gap-1 w-full" style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}>
        {symbols.map((sym, idx) => (
          <button key={idx} onClick={() => handleClick(idx)}
            className="h-10 rounded-lg flex items-center justify-center text-xl transition-all border border-gray-300 hover:border-blue-400 hover:bg-blue-50 select-none text-gray-700"
            suppressHydrationWarning>
            {idx === oddIdx ? oddSymbol : sym}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Challenge 12: Hard trivia ────────────────────────────────────────────────
function StepTrivia({ stepNum, total, question, correct, options, onComplete }: { stepNum: number; total: number; question: string; correct: string; options: string[]; onComplete: () => void }) {
  const [selected, setSelected] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const [attempts, setAttempts] = useState(0);

  const handlePick = (item: string) => {
    setSelected(item);
    if (item === correct) setTimeout(() => onComplete(), 600);
    else { setWrong(true); setAttempts(a => a + 1); setTimeout(() => { setSelected(null); setWrong(false); }, 900); }
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      <p className="text-blue-600 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-gray-800 text-base text-center font-semibold">{question}</p>
      {wrong && <p className="text-red-500 text-sm font-bold animate-bounce">Wrong{attempts > 1 ? ` (${attempts} fails)` : ''}. Robots know everything.</p>}
      <div className="grid grid-cols-1 gap-3 w-full">
        {options.map((item) => (
          <button key={item} onClick={() => handlePick(item)}
            className={`py-3 rounded-xl font-bold text-sm transition-all border-2 ${selected === item && item === correct ? 'bg-green-100 border-green-500 text-green-800 scale-105' : selected === item ? 'bg-red-100 border-red-400 text-red-700' : 'bg-gray-100 border-gray-300 hover:bg-blue-50 hover:border-blue-400 text-gray-700'}`}
            suppressHydrationWarning>{item}</button>
        ))}
      </div>
    </div>
  );
}

// ─── Challenge 13: Click at exactly 0 ────────────────────────────────────────
function StepClickAtZero({ stepNum, total, onComplete }: { stepNum: number; total: number; onComplete: () => void }) {
  const [count, setCount] = useState(10);
  const [clicked, setClicked] = useState(false);
  const [result, setResult] = useState<'early' | 'late' | 'perfect' | null>(null);
  const [attempts, setAttempts] = useState(0);
  const countRef = useRef(10);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startCountdown = useCallback(() => {
    setCount(10); countRef.current = 10; setClicked(false); setResult(null);
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      countRef.current -= 1;
      setCount(countRef.current);
      if (countRef.current <= 0) clearInterval(intervalRef.current!);
    }, 1000);
  }, []);

  useEffect(() => { startCountdown(); return () => { if (intervalRef.current) clearInterval(intervalRef.current); }; }, [startCountdown]);

  const handleClick = () => {
    if (clicked) return;
    setClicked(true);
    if (intervalRef.current) clearInterval(intervalRef.current);
    const cur = countRef.current;
    if (cur === 0) { setResult('perfect'); setTimeout(() => onComplete(), 800); }
    else if (cur > 0) { setResult('early'); setAttempts(a => a + 1); setTimeout(() => startCountdown(), 1500); }
    else { setResult('late'); setAttempts(a => a + 1); setTimeout(() => startCountdown(), 1500); }
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <p className="text-blue-600 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-gray-800 text-base text-center font-semibold">Click when the countdown hits <span className="text-red-600 font-bold">exactly 0</span></p>
      <p className="text-gray-500 text-xs text-center">Not before. Not after. Exactly at zero.</p>
      <div className="text-8xl font-black font-mono tabular-nums transition-all"
        style={{ color: count <= 2 ? '#dc2626' : count <= 5 ? '#d97706' : '#2563eb' }}>
        {count}
      </div>
      {result === 'early' && <p className="text-red-500 font-bold animate-bounce">Too early! {attempts > 1 ? `${attempts} attempts.` : ''}</p>}
      {result === 'late' && <p className="text-red-500 font-bold animate-bounce">Too late! {attempts > 1 ? `${attempts} attempts.` : ''}</p>}
      {result === 'perfect' && <p className="text-green-600 font-bold text-xl">✓ Perfect timing!</p>}
      <button onClick={handleClick} disabled={clicked && result !== null && result !== 'perfect'}
        className="bg-white border-4 border-blue-500 hover:border-blue-700 text-gray-800 font-black px-10 py-4 rounded-2xl text-xl transition-all hover:scale-105 active:scale-95 select-none shadow"
        suppressHydrationWarning>CLICK AT ZERO</button>
    </div>
  );
}

// ─── Challenge 14: Blind hold ─────────────────────────────────────────────────
function StepBlindHold({ stepNum, total, seconds, onComplete }: { stepNum: number; total: number; seconds: number; onComplete: () => void }) {
  const [holding, setHolding] = useState(false);
  const [failed, setFailed] = useState(false);
  const [msg, setMsg] = useState('');
  const [attempts, setAttempts] = useState(0);
  const startRef = useRef<number>(0);
  const doneRef = useRef(false);

  const startHold = () => { if (doneRef.current) return; setHolding(true); setFailed(false); setMsg(''); startRef.current = Date.now(); };
  const stopHold = () => {
    if (doneRef.current || !holding) return;
    setHolding(false);
    const held = (Date.now() - startRef.current) / 1000;
    if (Math.abs(held - seconds) <= 0.15) { doneRef.current = true; setTimeout(() => onComplete(), 400); }
    else { setFailed(true); setAttempts(a => a + 1); setMsg(held < seconds ? `Too short (${held.toFixed(2)}s). Need ${seconds}s.` : `Too long (${held.toFixed(2)}s). Need ${seconds}s.`); }
  };

  return (
    <div className="flex flex-col items-center gap-5">
      <p className="text-blue-600 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-gray-800 text-base text-center font-semibold">Hold for <span className="text-red-600 font-bold">exactly {seconds} seconds</span></p>
      <p className="text-gray-500 text-xs text-center">No timer shown. Count in your head. Tolerance: ±0.15s</p>
      {failed && <p className="text-red-500 text-sm font-bold animate-bounce">{msg} {attempts > 2 ? `(${attempts} attempts)` : ''}</p>}
      <button onMouseDown={startHold} onMouseUp={stopHold} onMouseLeave={stopHold} onTouchStart={startHold} onTouchEnd={stopHold}
        className={`w-32 h-32 rounded-full text-4xl font-extrabold select-none transition-all shadow-lg flex items-center justify-center border-4 ${holding ? 'bg-blue-200 border-blue-500 scale-95' : 'bg-gray-100 border-gray-400 hover:border-blue-400'}`}
        suppressHydrationWarning>🤖</button>
      <p className="text-gray-400 text-xs italic">Hold and release at exactly {seconds}s</p>
    </div>
  );
}

// ─── Challenge 15: Blind slider ───────────────────────────────────────────────
function StepBlindSlider({ stepNum, total, target, onComplete }: { stepNum: number; total: number; target: number; onComplete: () => void }) {
  const [value, setValue] = useState(50);
  const [submitted, setSubmitted] = useState(false);
  const [failed, setFailed] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const tolerance = 2;

  const handleSubmit = () => {
    if (Math.abs(value - target) <= tolerance) { setSubmitted(true); setTimeout(() => onComplete(), 500); }
    else { setFailed(true); setAttempts(a => a + 1); setTimeout(() => setFailed(false), 1000); }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <p className="text-blue-600 text-lg font-bold text-center">Step {stepNum} of {total}</p>
      <p className="text-gray-800 text-base text-center font-semibold">Set the slider to <span className="text-red-600 font-bold">exactly 50%</span></p>
      <p className="text-gray-500 text-xs text-center">Use your instincts. Tolerance: ±{tolerance}%</p>
      <div className="text-4xl font-extrabold font-mono text-gray-800">{value}%</div>
      <input type="range" min={0} max={100} value={value}
        onChange={(e) => { setValue(parseInt(e.target.value)); setFailed(false); }}
        className="w-full h-4 rounded-full appearance-none cursor-pointer accent-blue-600"
        style={{ background: `linear-gradient(to right, #2563eb ${value}%, #e5e7eb ${value}%)` }}
        suppressHydrationWarning />
      {failed && <p className="text-red-500 text-sm font-bold animate-bounce">Off by {Math.abs(value - target)}%. {attempts > 2 ? `${attempts} attempts.` : 'Try again.'}</p>}
      {submitted && <p className="text-green-600 font-bold">✓ Close enough!</p>}
      <button onClick={handleSubmit} className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-6 py-2 rounded-lg transition-colors" suppressHydrationWarning>Lock In</button>
    </div>
  );
}

// ─── Step Config ──────────────────────────────────────────────────────────────
interface StepConfig { type: string; [key: string]: unknown; }

const STEPS: StepConfig[] = [
  { type: 'math-grid' },
  { type: 'chess' },
  { type: 'tic-tac-toe' },
  { type: 'fast-reaction' },
  { type: 'color-match' },
  { type: 'memory', length: 9 },
  { type: 'moving-target', needed: 12 },
  { type: 'precise-slider', target: 73, label: 'Set the slider to exactly 73%' },
  { type: 'type-exact', text: 'I am definitely not a robot. I have feelings, dreams, and a crippling fear of software updates.' },
  { type: 'find-odd' },
  { type: 'trivia', question: 'What is the maximum number of bits in an IPv6 address?', correct: '128', options: ['32', '64', '128', '256'] },
  { type: 'click-at-zero' },
  { type: 'blind-hold', seconds: 3.5 },
  { type: 'blind-slider', target: 50 },
];

// ─── Main Component ───────────────────────────────────────────────────────────
export default function AmIARobot({ onClose }: AmIARobotProps) {
  const [step, setStep] = useState(0);
  const [verified, setVerified] = useState(false);
  const [checkboxChecked, setCheckboxChecked] = useState(false);
  const [captchaStarted, setCaptchaStarted] = useState(false);

  const total = STEPS.length;

  const handleComplete = useCallback(() => {
    if (step + 1 >= total) setVerified(true);
    else setStep(s => s + 1);
  }, [step, total]);

  const handleCheckbox = () => {
    if (verified) return;
    setCheckboxChecked(true);
    setTimeout(() => setCaptchaStarted(true), 400);
  };

  const renderStep = () => {
    const s = STEPS[step];
    switch (s.type) {
      case 'math-grid': return <StepMathGrid key={step} stepNum={step + 1} total={total} onComplete={handleComplete} />;
      case 'chess': return <StepChess key={step} stepNum={step + 1} total={total} onComplete={handleComplete} />;
      case 'tic-tac-toe': return <StepTicTacToe key={step} stepNum={step + 1} total={total} onComplete={handleComplete} />;
      case 'fast-reaction': return <StepFastReaction key={step} stepNum={step + 1} total={total} onComplete={handleComplete} />;
      case 'color-match': return <StepColorMatch key={step} stepNum={step + 1} total={total} onComplete={handleComplete} />;
      case 'memory': return <StepMemory key={step} stepNum={step + 1} total={total} length={s.length as number} onComplete={handleComplete} />;
      case 'moving-target': return <StepMovingTarget key={step} stepNum={step + 1} total={total} needed={s.needed as number} onComplete={handleComplete} />;
      case 'precise-slider': return <StepPreciseSlider key={step} stepNum={step + 1} total={total} target={s.target as number} label={s.label as string} onComplete={handleComplete} />;
      case 'type-exact': return <StepTypeExact key={step} stepNum={step + 1} total={total} text={s.text as string} onComplete={handleComplete} />;
      case 'find-odd': return <StepFindOdd key={step} stepNum={step + 1} total={total} onComplete={handleComplete} />;
      case 'trivia': return <StepTrivia key={step} stepNum={step + 1} total={total} question={s.question as string} correct={s.correct as string} options={s.options as string[]} onComplete={handleComplete} />;
      case 'click-at-zero': return <StepClickAtZero key={step} stepNum={step + 1} total={total} onComplete={handleComplete} />;
      case 'blind-hold': return <StepBlindHold key={step} stepNum={step + 1} total={total} seconds={s.seconds as number} onComplete={handleComplete} />;
      case 'blind-slider': return <StepBlindSlider key={step} stepNum={step + 1} total={total} target={s.target as number} onComplete={handleComplete} />;
      default: return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-white overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 flex-shrink-0 bg-white shadow-sm">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🤖</span>
          <span className="text-gray-800 font-black text-lg tracking-wide">Am I a Robot?</span>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-700 font-bold text-2xl leading-none transition-colors" suppressHydrationWarning aria-label="Close">✕</button>
      </div>

      {/* Main content */}
      <div className="flex-1 flex items-center justify-center px-4 py-8 bg-gray-50">
        {!captchaStarted ? (
          /* CAPTCHA widget */
          <div className="flex flex-col items-stretch rounded-2xl overflow-hidden shadow-xl" style={{ width: '340px', background: '#f9fafb', border: '1px solid #d1d5db' }}>
            <div className="flex items-center gap-4 px-5 py-5">
              <button onClick={handleCheckbox}
                className="flex-shrink-0 w-8 h-8 rounded border-2 flex items-center justify-center transition-all select-none bg-white"
                style={{ borderColor: checkboxChecked ? '#16a34a' : '#9ca3af', cursor: verified ? 'default' : 'pointer' }}
                suppressHydrationWarning>
                {checkboxChecked && (
                  <svg viewBox="0 0 24 24" fill="none" stroke="#16a34a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </button>
              <span className="text-gray-800 font-semibold text-xl select-none">{verified ? "I'm Not a Robot ✓" : "I'm not a robot"}</span>
            </div>
            <div className="flex items-center justify-between px-4 py-2" style={{ background: '#e5e7eb', borderTop: '1px solid #d1d5db' }}>
              <span className="text-gray-500 text-xs font-semibold tracking-wide select-none">reCAPTCHA</span>
              <div className="flex items-center gap-1">
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z" fill="#4285f4" />
                  <path d="M12 6v6l4 2" stroke="white" strokeWidth="2" strokeLinecap="round" />
                </svg>
                <span className="text-gray-500 text-xs select-none">Privacy - Terms</span>
              </div>
            </div>
          </div>
        ) : verified ? (
          /* Verified screen */
          <div className="flex flex-col items-center gap-6 text-center max-w-sm">
            <div className="text-8xl animate-bounce">✅</div>
            <h2 className="text-gray-800 font-black text-3xl">Verification Complete</h2>
            <p className="text-gray-600 text-base">After {total} grueling challenges, you have proven you are <span className="text-blue-600 font-bold">probably not a robot</span>.</p>
            <p className="text-gray-400 text-sm italic">Or you are a very advanced one. We can&apos;t be sure.</p>
            <button onClick={onClose} className="bg-blue-600 hover:bg-blue-700 text-white font-black px-8 py-3 rounded-xl text-lg transition-colors" suppressHydrationWarning>Close</button>
          </div>
        ) : (
          /* Challenge steps */
          <div className="w-full max-w-md">
            <div className="mb-6">
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Challenge {step + 1} of {total}</span>
                <span>{Math.round((step / total) * 100)}% complete</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                <div className="h-2 rounded-full transition-all duration-500" style={{ width: `${(step / total) * 100}%`, background: 'linear-gradient(90deg, #2563eb, #7c3aed)' }} />
              </div>
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-lg">
              {renderStep()}
            </div>
            <p className="text-center text-gray-400 text-xs mt-4 italic">Robots fail here. Humans struggle here. What are you?</p>
          </div>
        )}
      </div>
    </div>
  );
}
