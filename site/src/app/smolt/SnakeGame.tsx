'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';

interface SnakeGameProps {
  onClose: () => void;
}

type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
type Cell = { x: number; y: number };

const GRID_SIZE = 20;
const CELL_SIZE = 20;
const INITIAL_SPEED = 150;

function getInitialSnake(): Cell[] {
  return [
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ];
}

function randomFood(snake: Cell[]): Cell {
  let food: Cell;
  do {
    food = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
  } while (snake.some((s) => s.x === food.x && s.y === food.y));
  return food;
}

export default function SnakeGame({ onClose }: SnakeGameProps) {
  const [snake, setSnake] = useState<Cell[]>(getInitialSnake());
  const [food, setFood] = useState<Cell>(() => randomFood(getInitialSnake()));
  const [direction, setDirection] = useState<Direction>('RIGHT');
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);

  const directionRef = useRef<Direction>('RIGHT');
  const snakeRef = useRef<Cell[]>(getInitialSnake());
  const foodRef = useRef<Cell>(food);
  const gameOverRef = useRef(false);
  const pausedRef = useRef(false);

  directionRef.current = direction;
  snakeRef.current = snake;
  foodRef.current = food;
  gameOverRef.current = gameOver;
  pausedRef.current = paused;

  const resetGame = useCallback(() => {
    const initSnake = getInitialSnake();
    const initFood = randomFood(initSnake);
    setSnake(initSnake);
    setFood(initFood);
    setDirection('RIGHT');
    setScore(0);
    setGameOver(false);
    setStarted(false);
    setPaused(false);
  }, []);

  const tick = useCallback(() => {
    if (gameOverRef.current || pausedRef.current) return;

    const currentSnake = snakeRef.current;
    const currentDir = directionRef.current;
    const head = currentSnake[0];

    let newHead: Cell;
    switch (currentDir) {
      case 'UP': newHead = { x: head.x, y: head.y - 1 }; break;
      case 'DOWN': newHead = { x: head.x, y: head.y + 1 }; break;
      case 'LEFT': newHead = { x: head.x - 1, y: head.y }; break;
      case 'RIGHT': newHead = { x: head.x + 1, y: head.y }; break;
    }

    // Wall collision
    if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
      setGameOver(true);
      return;
    }

    // Self collision
    if (currentSnake.some((s) => s.x === newHead.x && s.y === newHead.y)) {
      setGameOver(true);
      return;
    }

    const ateFood = newHead.x === foodRef.current.x && newHead.y === foodRef.current.y;
    const newSnake = ateFood ? [newHead, ...currentSnake] : [newHead, ...currentSnake.slice(0, -1)];

    setSnake(newSnake);

    if (ateFood) {
      setScore((s) => s + 10);
      const newFood = randomFood(newSnake);
      setFood(newFood);
    }
  }, []);

  useEffect(() => {
    if (!started || gameOver) return;
    const interval = setInterval(tick, INITIAL_SPEED);
    return () => clearInterval(interval);
  }, [started, gameOver, tick]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': case'w': case'W':
          e.preventDefault();
          if (directionRef.current !== 'DOWN') setDirection('UP');
          break;
        case 'ArrowDown': case's': case'S':
          e.preventDefault();
          if (directionRef.current !== 'UP') setDirection('DOWN');
          break;
        case 'ArrowLeft': case'a': case'A':
          e.preventDefault();
          if (directionRef.current !== 'RIGHT') setDirection('LEFT');
          break;
        case 'ArrowRight': case'd': case'D':
          e.preventDefault();
          if (directionRef.current !== 'LEFT') setDirection('RIGHT');
          break;
        case ' ':
          e.preventDefault();
          if (!started) setStarted(true);
          else setPaused((p) => !p);
          break;
        case 'Escape':
          onClose();
          break;
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [started, onClose]);

  const boardWidth = GRID_SIZE * CELL_SIZE;
  const boardHeight = GRID_SIZE * CELL_SIZE;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-gray-900 border-b border-gray-700 flex-shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-green-400 font-extrabold text-lg tracking-widest">🐍 SNAKE</span>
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
      <div className="flex-1 flex flex-col items-center justify-center gap-4 p-4">
        <div
          className="relative border-2 border-green-700"
          style={{ width: boardWidth, height: boardHeight, background: '#0a1a0a' }}
        >
          {/* Food */}
          <div
            className="absolute rounded-sm"
            style={{
              left: food.x * CELL_SIZE,
              top: food.y * CELL_SIZE,
              width: CELL_SIZE - 1,
              height: CELL_SIZE - 1,
              background: '#ef4444',
            }}
          />

          {/* Snake */}
          {snake.map((cell, i) => (
            <div
              key={i}
              className="absolute"
              style={{
                left: cell.x * CELL_SIZE,
                top: cell.y * CELL_SIZE,
                width: CELL_SIZE - 1,
                height: CELL_SIZE - 1,
                background: i === 0 ? '#4ade80' : '#16a34a',
                borderRadius: i === 0 ? '3px' : '1px',
              }}
            />
          ))}

          {/* Overlay messages */}
          {!started && !gameOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 gap-3">
              <p className="text-green-400 font-extrabold text-2xl">SNAKE</p>
              <p className="text-gray-300 text-sm text-center">Use Arrow Keys or WASD to move</p>
              <button
                onClick={() => setStarted(true)}
                className="bg-green-700 hover:bg-green-600 text-white font-bold px-6 py-2 rounded-lg text-sm transition-colors"
                suppressHydrationWarning
              >
                Start Game
              </button>
            </div>
          )}

          {paused && !gameOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 gap-3">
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
              <p className="text-white font-bold text-lg">Score: {score}</p>
              <button
                onClick={resetGame}
                className="bg-green-700 hover:bg-green-600 text-white font-bold px-6 py-2 rounded-lg text-sm transition-colors"
                suppressHydrationWarning
              >
                Play Again
              </button>
            </div>
          )}
        </div>

        {/* Mobile controls */}
        <div className="flex flex-col items-center gap-1 mt-2">
          <button
            onClick={() => { if (!started) setStarted(true); if (directionRef.current !== 'DOWN') setDirection('UP'); }}
            className="w-12 h-12 bg-gray-800 hover:bg-gray-700 rounded-lg text-xl flex items-center justify-center"
            suppressHydrationWarning
          >▲</button>
          <div className="flex gap-1">
            <button
              onClick={() => { if (!started) setStarted(true); if (directionRef.current !== 'RIGHT') setDirection('LEFT'); }}
              className="w-12 h-12 bg-gray-800 hover:bg-gray-700 rounded-lg text-xl flex items-center justify-center"
              suppressHydrationWarning
            >◀</button>
            <button
              onClick={() => { if (!started) setStarted(true); if (directionRef.current !== 'UP') setDirection('DOWN'); }}
              className="w-12 h-12 bg-gray-800 hover:bg-gray-700 rounded-lg text-xl flex items-center justify-center"
              suppressHydrationWarning
            >▼</button>
            <button
              onClick={() => { if (!started) setStarted(true); if (directionRef.current !== 'LEFT') setDirection('RIGHT'); }}
              className="w-12 h-12 bg-gray-800 hover:bg-gray-700 rounded-lg text-xl flex items-center justify-center"
              suppressHydrationWarning
            >▶</button>
          </div>
          <p className="text-gray-600 text-xs mt-1">Space to pause</p>
        </div>
      </div>
    </div>
  );
}
