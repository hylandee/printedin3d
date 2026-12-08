'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';

interface TetrisGameProps {
  onClose: () => void;
}

const COLS = 10;
const ROWS = 20;
const CELL = 28;

type Board = (string | null)[][];

const TETROMINOES: { shape: number[][]; color: string }[] = [
  { shape: [[1,1,1,1]], color: '#06b6d4' },           // I
  { shape: [[1,1],[1,1]], color: '#eab308' },           // O
  { shape: [[0,1,0],[1,1,1]], color: '#a855f7' },       // T
  { shape: [[1,0],[1,0],[1,1]], color: '#f97316' },     // L
  { shape: [[0,1],[0,1],[1,1]], color: '#3b82f6' },     // J
  { shape: [[0,1,1],[1,1,0]], color: '#22c55e' },       // S
  { shape: [[1,1,0],[0,1,1]], color: '#ef4444' },       // Z
];

function emptyBoard(): Board {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

function randomPiece() {
  const t = TETROMINOES[Math.floor(Math.random() * TETROMINOES.length)];
  return { shape: t.shape, color: t.color, x: Math.floor(COLS / 2) - Math.floor(t.shape[0].length / 2), y: 0 };
}

function rotate(shape: number[][]): number[][] {
  const rows = shape.length;
  const cols = shape[0].length;
  const result: number[][] = Array.from({ length: cols }, () => Array(rows).fill(0));
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      result[c][rows - 1 - r] = shape[r][c];
    }
  }
  return result;
}

function isValid(board: Board, shape: number[][], x: number, y: number): boolean {
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (!shape[r][c]) continue;
      const nx = x + c;
      let ny = y + r;
      if (nx < 0 || nx >= COLS || ny >= ROWS) return false;
      if (ny >= 0 && board[ny][nx]) return false;
    }
  }
  return true;
}

function placePiece(board: Board, shape: number[][], x: number, y: number, color: string): Board {
  const newBoard = board.map((row) => [...row]);
  for (let r = 0; r < shape.length; r++) {
    for (let c = 0; c < shape[r].length; c++) {
      if (shape[r][c] && y + r >= 0) {
        newBoard[y + r][x + c] = color;
      }
    }
  }
  return newBoard;
}

function clearLines(board: Board): { board: Board; cleared: number } {
  const newBoard = board.filter((row) => row.some((cell) => !cell));
  const cleared = ROWS - newBoard.length;
  const emptyRows: Board = Array.from({ length: cleared }, () => Array(COLS).fill(null));
  return { board: [...emptyRows, ...newBoard], cleared };
}

export default function TetrisGame({ onClose }: TetrisGameProps) {
  const [board, setBoard] = useState<Board>(emptyBoard());
  const [piece, setPiece] = useState(() => randomPiece());
  const [nextPiece, setNextPiece] = useState(() => randomPiece());
  const [score, setScore] = useState(0);
  const [lines, setLines] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);

  const boardRef = useRef(board);
  const pieceRef = useRef(piece);
  const gameOverRef = useRef(gameOver);
  const pausedRef = useRef(paused);
  const startedRef = useRef(started);

  boardRef.current = board;
  pieceRef.current = piece;
  gameOverRef.current = gameOver;
  pausedRef.current = paused;
  startedRef.current = started;

  const level = Math.floor(lines / 10);
  const speed = Math.max(100, 600 - level * 50);

  const lockPiece = useCallback(() => {
    const p = pieceRef.current;
    const b = boardRef.current;
    const newBoard = placePiece(b, p.shape, p.x, p.y, p.color);
    const { board: clearedBoard, cleared } = clearLines(newBoard);

    setBoard(clearedBoard);
    setLines((l) => l + cleared);
    setScore((s) => s + [0, 100, 300, 500, 800][cleared] || 0);

    const next = randomPiece();
    if (!isValid(clearedBoard, next.shape, next.x, next.y)) {
      setGameOver(true);
    } else {
      setPiece(nextPiece);
      setNextPiece(next);
    }
  }, [nextPiece]);

  const drop = useCallback(() => {
    if (gameOverRef.current || pausedRef.current || !startedRef.current) return;
    const p = pieceRef.current;
    if (isValid(boardRef.current, p.shape, p.x, p.y + 1)) {
      setPiece((prev) => ({ ...prev, y: prev.y + 1 }));
    } else {
      lockPiece();
    }
  }, [lockPiece]);

  useEffect(() => {
    if (!started || gameOver) return;
    const interval = setInterval(drop, speed);
    return () => clearInterval(interval);
  }, [started, gameOver, drop, speed]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (gameOverRef.current) return;
      if (!startedRef.current) {
        if (e.key === ' ') { e.preventDefault(); setStarted(true); }
        return;
      }
      const p = pieceRef.current;
      const b = boardRef.current;

      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          if (!pausedRef.current && isValid(b, p.shape, p.x - 1, p.y)) setPiece((prev) => ({ ...prev, x: prev.x - 1 }));
          break;
        case 'ArrowRight':
          e.preventDefault();
          if (!pausedRef.current && isValid(b, p.shape, p.x + 1, p.y)) setPiece((prev) => ({ ...prev, x: prev.x + 1 }));
          break;
        case 'ArrowDown':
          e.preventDefault();
          if (!pausedRef.current) drop();
          break;
        case 'ArrowUp': case'x': case'X': {
          e.preventDefault();
          if (pausedRef.current) break;
          const rotated = rotate(p.shape);
          if (isValid(b, rotated, p.x, p.y)) setPiece((prev) => ({ ...prev, shape: rotated }));
          break;
        }
        case ' ':
          e.preventDefault();
          if (!pausedRef.current) {
            // Hard drop
            let ny = p.y;
            while (isValid(b, p.shape, p.x, ny + 1)) ny++;
            setPiece((prev) => ({ ...prev, y: ny }));
            setTimeout(() => lockPiece(), 0);
          }
          break;
        case 'p': case'P':
          e.preventDefault();
          setPaused((prev) => !prev);
          break;
        case 'Escape':
          onClose();
          break;
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [drop, lockPiece, onClose]);

  const resetGame = useCallback(() => {
    setBoard(emptyBoard());
    const p = randomPiece();
    const n = randomPiece();
    setPiece(p);
    setNextPiece(n);
    setScore(0);
    setLines(0);
    setGameOver(false);
    setStarted(false);
    setPaused(false);
  }, []);

  // Ghost piece
  let ghostY = piece.y;
  while (isValid(board, piece.shape, piece.x, ghostY + 1)) ghostY++;

  // Render board with current piece
  const displayBoard: (string | null)[][] = board.map((row) => [...row]);
  // Ghost
  for (let r = 0; r < piece.shape.length; r++) {
    for (let c = 0; c < piece.shape[r].length; c++) {
      if (piece.shape[r][c] && ghostY + r >= 0 && ghostY + r < ROWS) {
        if (!displayBoard[ghostY + r][piece.x + c]) {
          displayBoard[ghostY + r][piece.x + c] = 'ghost';
        }
      }
    }
  }
  // Active piece
  for (let r = 0; r < piece.shape.length; r++) {
    for (let c = 0; c < piece.shape[r].length; c++) {
      if (piece.shape[r][c] && piece.y + r >= 0 && piece.y + r < ROWS) {
        displayBoard[piece.y + r][piece.x + c] = piece.color;
      }
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-900 border-b border-gray-700 flex-shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-purple-400 font-extrabold text-lg tracking-widest">🟦 TETRIS</span>
          <span className="text-yellow-400 font-bold text-sm">Score: {score}</span>
        </div>
        <button
          onClick={onClose}
          className="bg-gray-800 hover:bg-gray-700 text-white font-bold px-4 py-1 rounded text-sm transition-colors"
          suppressHydrationWarning
        >
          Close
        </button>
      </div>

      {/* Game area */}
      <div className="flex-1 flex items-center justify-center gap-6 p-4 overflow-auto">
        {/* Board */}
        <div
          className="relative border-2 border-gray-600 flex-shrink-0"
          style={{ width: COLS * CELL, height: ROWS * CELL, background: '#0a0a1a' }}
        >
          {displayBoard.map((row, r) =>
            row.map((cell, c) => (
              cell ? (
                <div
                  key={`${r}-${c}`}
                  className="absolute"
                  style={{
                    left: c * CELL,
                    top: r * CELL,
                    width: CELL - 1,
                    height: CELL - 1,
                    background: cell === 'ghost' ? 'rgba(255,255,255,0.1)' : cell,
                    border: cell === 'ghost' ? '1px solid rgba(255,255,255,0.2)' : `1px solid rgba(255,255,255,0.3)`,
                    borderRadius: '2px',
                  }}
                />
              ) : null
            ))
          )}

          {/* Overlays */}
          {!started && !gameOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 gap-3">
              <p className="text-purple-400 font-extrabold text-2xl">TETRIS</p>
              <p className="text-gray-300 text-xs text-center px-2">← → Move &nbsp; ↑/X Rotate &nbsp; ↓ Soft drop &nbsp; Space Hard drop</p>
              <button
                onClick={() => setStarted(true)}
                className="bg-purple-700 hover:bg-purple-600 text-white font-bold px-6 py-2 rounded-lg text-sm transition-colors"
                suppressHydrationWarning
              >
                Start Game
              </button>
            </div>
          )}

          {paused && !gameOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 gap-3">
              <p className="text-yellow-400 font-extrabold text-2xl">PAUSED</p>
              <button
                onClick={() => setPaused(false)}
                className="bg-yellow-700 hover:bg-yellow-600 text-white font-bold px-6 py-2 rounded-lg text-sm transition-colors"
                suppressHydrationWarning
              >
                Resume
              </button>
            </div>
          )}

          {gameOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 gap-3">
              <p className="text-red-400 font-extrabold text-2xl">GAME OVER</p>
              <p className="text-white font-bold">Score: {score}</p>
              <p className="text-gray-400 text-sm">Lines: {lines}</p>
              <button
                onClick={resetGame}
                className="bg-purple-700 hover:bg-purple-600 text-white font-bold px-6 py-2 rounded-lg text-sm transition-colors"
                suppressHydrationWarning
              >
                Play Again
              </button>
            </div>
          )}
        </div>

        {/* Side panel */}
        <div className="flex flex-col gap-4 flex-shrink-0">
          <div className="bg-gray-900 border border-gray-700 rounded-lg p-3">
            <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">Next</p>
            <div
              className="relative"
              style={{ width: 4 * CELL, height: 4 * CELL, background: '#0a0a1a' }}
            >
              {nextPiece.shape.map((row, r) =>
                row.map((cell, c) =>
                  cell ? (
                    <div
                      key={`${r}-${c}`}
                      className="absolute"
                      style={{
                        left: (c + Math.floor((4 - nextPiece.shape[0].length) / 2)) * CELL,
                        top: (r + Math.floor((4 - nextPiece.shape.length) / 2)) * CELL,
                        width: CELL - 1,
                        height: CELL - 1,
                        background: nextPiece.color,
                        border: '1px solid rgba(255,255,255,0.3)',
                        borderRadius: '2px',
                      }}
                    />
                  ) : null
                )
              )}
            </div>
          </div>

          <div className="bg-gray-900 border border-gray-700 rounded-lg p-3 flex flex-col gap-2">
            <div>
              <p className="text-gray-400 text-xs uppercase tracking-widest">Score</p>
              <p className="text-white font-extrabold text-lg">{score}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs uppercase tracking-widest">Lines</p>
              <p className="text-white font-bold">{lines}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs uppercase tracking-widest">Level</p>
              <p className="text-white font-bold">{level}</p>
            </div>
          </div>

          {/* Mobile controls */}
          <div className="flex flex-col items-center gap-1">
            <button
              onClick={() => { if (!started) setStarted(true); const rotated = rotate(pieceRef.current.shape); if (isValid(boardRef.current, rotated, pieceRef.current.x, pieceRef.current.y)) setPiece((prev) => ({ ...prev, shape: rotated })); }}
              className="w-10 h-10 bg-gray-800 hover:bg-gray-700 rounded text-sm flex items-center justify-center"
              suppressHydrationWarning
            >↻</button>
            <div className="flex gap-1">
              <button
                onClick={() => { if (!started) setStarted(true); if (isValid(boardRef.current, pieceRef.current.shape, pieceRef.current.x - 1, pieceRef.current.y)) setPiece((prev) => ({ ...prev, x: prev.x - 1 })); }}
                className="w-10 h-10 bg-gray-800 hover:bg-gray-700 rounded text-sm flex items-center justify-center"
                suppressHydrationWarning
              >◀</button>
              <button
                onClick={() => { if (!started) setStarted(true); drop(); }}
                className="w-10 h-10 bg-gray-800 hover:bg-gray-700 rounded text-sm flex items-center justify-center"
                suppressHydrationWarning
              >▼</button>
              <button
                onClick={() => { if (!started) setStarted(true); if (isValid(boardRef.current, pieceRef.current.shape, pieceRef.current.x + 1, pieceRef.current.y)) setPiece((prev) => ({ ...prev, x: prev.x + 1 })); }}
                className="w-10 h-10 bg-gray-800 hover:bg-gray-700 rounded text-sm flex items-center justify-center"
                suppressHydrationWarning
              >▶</button>
            </div>
            <p className="text-gray-600 text-xs mt-1">P to pause</p>
          </div>
        </div>
      </div>
    </div>
  );
}
