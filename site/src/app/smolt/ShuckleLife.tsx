'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';

// ── Tile types ──────────────────────────────────────────────────────────────
const T = {
  GRASS: 0, DIRT: 1, WATER: 2, STONE: 3, TREE: 4,
  HOUSE_WALL: 5, HOUSE_FLOOR: 6, HOUSE_DOOR: 7,
  BERRY_BUSH: 8, CAVE: 9, SAND: 10, FLOWER: 11,
};

const TILE_SIZE = 32;
const MAP_W = 60;
const MAP_H = 60;
const PLAYER_SPEED = 2.5;

// ── Colour palette ───────────────────────────────────────────────────────────
const TILE_COLORS: Record<number, string> = {
  [T.GRASS]: '#4a7c3f',
  [T.DIRT]: '#8b6914',
  [T.WATER]: '#2255aa',
  [T.STONE]: '#888',
  [T.TREE]: '#2d5a1b',
  [T.HOUSE_WALL]: '#8b4513',
  [T.HOUSE_FLOOR]: '#d2a679',
  [T.HOUSE_DOOR]: '#5c3317',
  [T.BERRY_BUSH]: '#c0392b',
  [T.CAVE]: '#333',
  [T.SAND]: '#e8d5a3',
  [T.FLOWER]: '#e74c8b',
};

// ── Procedural map generation ────────────────────────────────────────────────
function generateMap(): number[][] {
  const map: number[][] = Array.from({ length: MAP_H }, () =>
    Array(MAP_W).fill(T.GRASS)
  );

  // Water lake
  for (let y = 10; y < 18; y++)
    for (let x = 8; x < 18; x++) map[y][x] = T.WATER;

  // Sand beach around lake
  for (let y = 9; y < 19; y++)
    for (let x = 7; x < 19; x++)
      if (map[y][x] === T.GRASS) map[y][x] = T.SAND;

  // Stone path
  for (let x = 20; x < 40; x++) { map[25][x] = T.DIRT; map[26][x] = T.DIRT; }
  for (let y = 10; y < 26; y++) { map[y][25] = T.DIRT; map[y][26] = T.DIRT; }

  // Trees scattered
  const treePositions = [
    [3,3],[4,5],[6,2],[2,8],[5,12],[7,7],[30,5],[32,3],[35,7],[28,10],
    [40,15],[42,12],[45,18],[38,20],[50,8],[52,5],[55,12],[48,22],
    [3,30],[5,35],[8,40],[2,45],[10,50],[15,48],[20,52],[25,55],
    [35,40],[38,45],[42,50],[48,38],[52,42],[55,48],[58,35],
  ];
  treePositions.forEach(([x, y]) => {
    if (map[y]?.[x] === T.GRASS) map[y][x] = T.TREE;
  });

  // Berry bushes
  [[22,15],[23,15],[22,16],[45,30],[46,30],[45,31]].forEach(([x,y]) => {
    if (map[y]?.[x] === T.GRASS) map[y][x] = T.BERRY_BUSH;
  });

  // Flowers
  [[15,5],[16,5],[17,6],[30,30],[31,30],[32,31],[10,40],[11,40]].forEach(([x,y]) => {
    if (map[y]?.[x] === T.GRASS) map[y][x] = T.FLOWER;
  });

  // Cave entrance
  map[45][45] = T.CAVE; map[45][46] = T.CAVE; map[46][45] = T.CAVE; map[46][46] = T.CAVE;

  // Starter house (Shuckle's home)
  for (let y = 5; y < 10; y++)
    for (let x = 28; x < 35; x++) map[y][x] = T.HOUSE_WALL;
  for (let y = 6; y < 9; y++)
    for (let x = 29; x < 34; x++) map[y][x] = T.HOUSE_FLOOR;
  map[9][31] = T.HOUSE_DOOR;

  // Ludicolo's hut near the lake
  for (let y = 20; y < 24; y++)
    for (let x = 5; x < 10; x++) map[y][x] = T.HOUSE_WALL;
  for (let y = 21; y < 23; y++)
    for (let x = 6; x < 9; x++) map[y][x] = T.HOUSE_FLOOR;
  map[23][7] = T.HOUSE_DOOR;

  return map;
}

// ── NPC definitions ──────────────────────────────────────────────────────────
interface NPC {
  id: string;
  name: string;
  x: number; y: number;
  color: string;
  hatColor: string;
  dialogue: string[];
  questId?: string;
  isLudicolo?: boolean;
}

const NPCS: NPC[] = [
  {
    id: 'ludicolo',
    name: 'Ludicolo',
    x: 7 * TILE_SIZE + 16,
    y: 22 * TILE_SIZE + 16,
    color: '#2ecc71',
    hatColor: '#e74c3c',
    dialogue: [
      "¡Cha-cha-cha! Welcome, Shuckle! I am Ludicolo!",
      "I guard the lake and keep the berries growing.",
      "The cave to the south-east holds ancient treasures...",
      "But beware — it's dark and full of mystery!",
      "Bring me 3 berries and I'll teach you a secret dance move!",
    ],
    questId: 'ludicolo_berries',
    isLudicolo: true,
  },
  {
    id: 'elder',
    name: 'Elder Oak',
    x: 38 * TILE_SIZE + 16,
    y: 12 * TILE_SIZE + 16,
    color: '#8b6914',
    hatColor: '#5c3317',
    dialogue: [
      "Ah, young Shuckle! This land needs a hero.",
      "Build yourself a home, gather resources, and grow strong.",
      "The cave at the south-east holds the Crystal Berry.",
      "Bring it to me and I'll reward you handsomely!",
    ],
    questId: 'crystal_berry',
  },
  {
    id: 'merchant',
    name: 'Merchant Mew',
    x: 30 * TILE_SIZE + 16,
    y: 30 * TILE_SIZE + 16,
    color: '#9b59b6',
    hatColor: '#6c3483',
    dialogue: [
      "Psst! I have rare items for trade!",
      "Bring me wood and stone and I'll give you something special.",
      "I heard Ludicolo knows a secret about the lake...",
    ],
    questId: 'merchant_trade',
  },
];

// ── Quest definitions ────────────────────────────────────────────────────────
interface Quest {
  id: string;
  title: string;
  description: string;
  objective: string;
  reward: string;
  completed: boolean;
  progress: number;
  target: number;
}

const INITIAL_QUESTS: Quest[] = [
  { id: 'ludicolo_berries', title: "Ludicolo's Dance", description: "Ludicolo wants berries!", objective: "Collect 3 berries", reward: "+50 XP, Dance Emote", completed: false, progress: 0, target: 3 },
  { id: 'crystal_berry', title: "The Crystal Berry", description: "Find the Crystal Berry in the cave", objective: "Explore the cave", reward: "+100 XP, Crystal Shard", completed: false, progress: 0, target: 1 },
  { id: 'merchant_trade', title: "Merchant's Request", description: "Gather resources for Merchant Mew", objective: "Collect 5 wood", reward: "+30 XP, Mystery Item", completed: false, progress: 0, target: 5 },
];

// ── Inventory item ───────────────────────────────────────────────────────────
interface InventoryItem { name: string; count: number; emoji: string; }

// ── Main game state ──────────────────────────────────────────────────────────
interface GameState {
  playerX: number; playerY: number;
  hp: number; maxHp: number;
  hunger: number; maxHunger: number;
  energy: number; maxEnergy: number;
  xp: number; level: number;
  inventory: InventoryItem[];
  quests: Quest[];
  dialogue: string[] | null;
  dialogueSpeaker: string;
  dialoguePage: number;
  buildMode: boolean;
  selectedBuildTile: number;
  map: number[][];
  message: string;
  messageTimer: number;
  danceMode: boolean;
  danceTick: number;
}

function initState(): GameState {
  return {
    playerX: 31 * TILE_SIZE + 16,
    playerY: 12 * TILE_SIZE + 16,
    hp: 100, maxHp: 100,
    hunger: 100, maxHunger: 100,
    energy: 100, maxEnergy: 100,
    xp: 0, level: 1,
    inventory: [
      { name: 'Berry', count: 0, emoji: '🍓' },
      { name: 'Wood', count: 0, emoji: '🪵' },
      { name: 'Stone', count: 0, emoji: '🪨' },
      { name: 'Crystal', count: 0, emoji: '💎' },
    ],
    quests: INITIAL_QUESTS.map(q => ({ ...q })),
    dialogue: null,
    dialogueSpeaker: '',
    dialoguePage: 0,
    buildMode: false,
    selectedBuildTile: T.HOUSE_WALL,
    map: generateMap(),
    message: 'Welcome to Shuckle Life! WASD/Arrows to move, E to interact, B for build mode.',
    messageTimer: 300,
    danceMode: false,
    danceTick: 0,
  };
}

// ── Drawing helpers ──────────────────────────────────────────────────────────
function drawTile(ctx: CanvasRenderingContext2D, tile: number, px: number, py: number) {
  ctx.fillStyle = TILE_COLORS[tile] ?? '#4a7c3f';
  ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

  // Details
  if (tile === T.TREE) {
    ctx.fillStyle = '#1a3d0f';
    ctx.beginPath();
    ctx.arc(px + 16, py + 14, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d2b1a';
    ctx.fillRect(px + 13, py + 22, 6, 10);
  } else if (tile === T.WATER) {
    ctx.fillStyle = 'rgba(100,180,255,0.3)';
    ctx.fillRect(px + 2, py + 8, TILE_SIZE - 4, 4);
    ctx.fillRect(px + 4, py + 18, TILE_SIZE - 8, 4);
  } else if (tile === T.BERRY_BUSH) {
    ctx.fillStyle = '#27ae60';
    ctx.beginPath(); ctx.arc(px + 16, py + 16, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e74c3c';
    [[10,12],[20,10],[14,20],[22,18]].forEach(([bx,by]) => {
      ctx.beginPath(); ctx.arc(px + bx, py + by, 3, 0, Math.PI * 2); ctx.fill();
    });
  } else if (tile === T.FLOWER) {
    ctx.fillStyle = '#f1c40f';
    ctx.beginPath(); ctx.arc(px + 16, py + 16, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e74c8b';
    for (let a = 0; a < 6; a++) {
      const ax = px + 16 + Math.cos(a * Math.PI / 3) * 8;
      const ay = py + 16 + Math.sin(a * Math.PI / 3) * 8;
      ctx.beginPath(); ctx.arc(ax, ay, 4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (tile === T.CAVE) {
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.ellipse(px + 16, py + 20, 12, 14, 0, Math.PI, 0);
    ctx.fill();
  } else if (tile === T.HOUSE_DOOR) {
    ctx.fillStyle = '#3d1f0a';
    ctx.fillRect(px + 10, py + 8, 12, 24);
    ctx.fillStyle = '#f1c40f';
    ctx.beginPath(); ctx.arc(px + 19, py + 20, 2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawShuckle(ctx: CanvasRenderingContext2D, px: number, py: number, tick: number, danceMode: boolean, shuckleImg: HTMLImageElement | null) {
  if (shuckleImg && shuckleImg.complete) {
    const bob = danceMode ? Math.sin(tick * 0.3) * 6 : Math.sin(tick * 0.08) * 2;
    ctx.drawImage(shuckleImg, px - 16, py - 20 + bob, 32, 32);
  } else {
    // Fallback drawn Shuckle
    const bob = danceMode ? Math.sin(tick * 0.3) * 6 : Math.sin(tick * 0.08) * 2;
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath(); ctx.ellipse(px, py - 4 + bob, 14, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.ellipse(px, py - 4 + bob, 10, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f39c12';
    ctx.beginPath(); ctx.ellipse(px - 8, py + 4 + bob, 5, 4, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(px + 8, py + 4 + bob, 5, 4, 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(px - 4, py - 6 + bob, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 4, py - 6 + bob, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(px - 4, py - 6 + bob, 1.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 4, py - 6 + bob, 1.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawLudicolo(ctx: CanvasRenderingContext2D, px: number, py: number, tick: number, ludicoloImg: HTMLImageElement | null) {
  if (ludicoloImg && ludicoloImg.complete) {
    const sway = Math.sin(tick * 0.05) * 4;
    ctx.drawImage(ludicoloImg, px - 18, py - 22 + sway, 36, 36);
  } else {
    // Fallback drawn Ludicolo
    const sway = Math.sin(tick * 0.05) * 4;
    // Body
    ctx.fillStyle = '#2ecc71';
    ctx.beginPath(); ctx.ellipse(px, py + sway, 14, 16, 0, 0, Math.PI * 2); ctx.fill();
    // Sombrero
    ctx.fillStyle = '#e74c3c';
    ctx.beginPath(); ctx.ellipse(px, py - 14 + sway, 18, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.ellipse(px, py - 18 + sway, 8, 7, 0, 0, Math.PI * 2); ctx.fill();
    // Lily pad on head
    ctx.fillStyle = '#27ae60';
    ctx.beginPath(); ctx.ellipse(px, py - 14 + sway, 14, 4, 0, 0, Math.PI * 2); ctx.fill();
    // Face
    ctx.fillStyle = '#f9e4b7';
    ctx.beginPath(); ctx.ellipse(px, py - 4 + sway, 8, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(px - 3, py - 6 + sway, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + 3, py - 6 + sway, 2, 0, Math.PI * 2); ctx.fill();
    // Smile
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(px, py - 2 + sway, 4, 0.2, Math.PI - 0.2); ctx.stroke();
    // Arms
    ctx.fillStyle = '#2ecc71';
    ctx.beginPath(); ctx.ellipse(px - 18, py + sway, 5, 10, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(px + 18, py + sway, 5, 10, 0.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawNPC(ctx: CanvasRenderingContext2D, npc: NPC, tick: number, ludicoloImg: HTMLImageElement | null) {
  if (npc.isLudicolo) {
    drawLudicolo(ctx, npc.x, npc.y, tick, ludicoloImg);
    return;
  }
  const bob = Math.sin(tick * 0.05 + npc.x) * 2;
  ctx.fillStyle = npc.color;
  ctx.beginPath(); ctx.ellipse(npc.x, npc.y + bob, 10, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = npc.hatColor;
  ctx.beginPath(); ctx.ellipse(npc.x, npc.y - 10 + bob, 12, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(npc.x - 6, npc.y - 18 + bob, 12, 10);
  ctx.fillStyle = '#f9e4b7';
  ctx.beginPath(); ctx.ellipse(npc.x, npc.y - 2 + bob, 7, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.arc(npc.x - 2.5, npc.y - 4 + bob, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(npc.x + 2.5, npc.y - 4 + bob, 1.5, 0, Math.PI * 2); ctx.fill();
  // Name tag
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(npc.x - 28, npc.y - 30 + bob, 56, 14);
  ctx.fillStyle = npc.isLudicolo ? '#2ecc71' : '#fff';
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(npc.name, npc.x, npc.y - 20 + bob);
}

// ── Collision check ──────────────────────────────────────────────────────────
function isSolid(map: number[][], tx: number, ty: number): boolean {
  if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return true;
  const t = map[ty][tx];
  return t === T.WATER || t === T.TREE;
}

// ── Main component ───────────────────────────────────────────────────────────
export default function ShuckleLife({ onClose }: { onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stateRef = useRef<GameState>(initState());
  const keysRef = useRef<Set<string>>(new Set());
  const tickRef = useRef(0);
  const rafRef = useRef<number>(0);
  const shuckleImgRef = useRef<HTMLImageElement | null>(null);
  const ludicoloImgRef = useRef<HTMLImageElement | null>(null);
  const [uiTick, setUiTick] = useState(0);

  // Load sprites
  useEffect(() => {
    const img = new window.Image();
    img.src = '/assets/images/om_spotlight_shuckle-1776986913431.png';
    img.onload = () => { shuckleImgRef.current = img; };

    const limg = new window.Image();
    limg.src = '/assets/images/Pokemans_272-1776987368327.webp';
    limg.onload = () => { ludicoloImgRef.current = limg; };
  }, []);

  const showMessage = useCallback((msg: string) => {
    stateRef.current.message = msg;
    stateRef.current.messageTimer = 240;
  }, []);

  const tryInteract = useCallback(() => {
    const s = stateRef.current;
    if (s.dialogue) {
      // Advance dialogue
      if (s.dialoguePage < (s.dialogue.length - 1)) {
        s.dialoguePage++;
      } else {
        s.dialogue = null;
        s.dialogueSpeaker = '';
        s.dialoguePage = 0;
      }
      return;
    }

    const px = s.playerX, py = s.playerY;

    // Check NPC interaction
    for (const npc of NPCS) {
      let dx = npc.x - px, dy = npc.y - py;
      if (Math.sqrt(dx * dx + dy * dy) < 48) {
        s.dialogue = npc.dialogue;
        s.dialogueSpeaker = npc.name;
        s.dialoguePage = 0;

        // Quest progress
        if (npc.id === 'ludicolo') {
          const q = s.quests.find(q => q.id === 'ludicolo_berries');
          const berries = s.inventory.find(i => i.name === 'Berry');
          if (q && !q.completed && berries && berries.count >= 3) {
            berries.count -= 3;
            q.completed = true;
            s.xp += 50;
            s.danceMode = true;
            s.danceTick = 0;
            showMessage('🎉 Quest complete! Ludicolo taught you the Cha-Cha dance! +50 XP');
          }
        }
        return;
      }
    }

    // Check tile interaction
    let tx = Math.floor(px / TILE_SIZE);
    let ty = Math.floor(py / TILE_SIZE);
    const nearby = [
      [tx, ty], [tx+1, ty], [tx-1, ty], [tx, ty+1], [tx, ty-1]
    ];
    for (const [nx, ny] of nearby) {
      if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H) continue;
      const tile = s.map[ny][nx];
      if (tile === T.BERRY_BUSH) {
        const berry = s.inventory.find(i => i.name === 'Berry');
        if (berry) { berry.count++; showMessage('🍓 Picked a berry!'); }
        const q = s.quests.find(q => q.id === 'ludicolo_berries');
        if (q && !q.completed) { q.progress = Math.min((s.inventory.find(i=>i.name==='Berry')?.count??0), q.target); }
        return;
      }
      if (tile === T.TREE) {
        const wood = s.inventory.find(i => i.name === 'Wood');
        if (wood) { wood.count++; showMessage('🪵 Chopped some wood!'); }
        const q = s.quests.find(q => q.id === 'merchant_trade');
        if (q && !q.completed) { q.progress = Math.min((s.inventory.find(i=>i.name==='Wood')?.count??0), q.target); }
        return;
      }
      if (tile === T.STONE || tile === T.CAVE) {
        const stone = s.inventory.find(i => i.name === 'Stone');
        if (stone) { stone.count++; showMessage('🪨 Mined some stone!'); }
        if (tile === T.CAVE) {
          const crystal = s.inventory.find(i => i.name === 'Crystal');
          if (crystal && crystal.count === 0) {
            crystal.count++;
            const q = s.quests.find(q => q.id === 'crystal_berry');
            if (q && !q.completed) { q.completed = true; s.xp += 100; showMessage('💎 Found the Crystal Berry! Quest complete! +100 XP'); }
          }
        }
        return;
      }
    }
  }, [showMessage]);

  const tryBuild = useCallback((x: number, y: number) => {
    const s = stateRef.current;
    let tx = Math.floor(x / TILE_SIZE);
    let ty = Math.floor(y / TILE_SIZE);
    if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return;
    const cur = s.map[ty][tx];
    if (cur === T.WATER || cur === T.TREE) { showMessage('Cannot build here!'); return; }
    s.map[ty][tx] = s.selectedBuildTile;
    showMessage('🏗️ Built!');
  }, [showMessage]);

  // Key handlers
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current.add(e.key.toLowerCase());
      if (e.key.toLowerCase() === 'e') tryInteract();
      if (e.key.toLowerCase() === 'b') {
        stateRef.current.buildMode = !stateRef.current.buildMode;
        showMessage(stateRef.current.buildMode ? '🏗️ Build mode ON — click to place tiles' : '🏗️ Build mode OFF');
        setUiTick(t => t + 1);
      }
      if (['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d',' '].includes(e.key.toLowerCase())) {
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [tryInteract, showMessage]);

  // Canvas click for build mode
  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const s = stateRef.current;
    if (!s.buildMode) return;
    const rect = (e.target as HTMLCanvasElement).getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const camX = s.playerX - canvas.width / 2;
    const camY = s.playerY - canvas.height / 2;
    tryBuild(cx + camX, cy + camY);
  }, [tryBuild]);

  // Game loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loop = () => {
      const s = stateRef.current;
      const keys = keysRef.current;
      tickRef.current++;
      const tick = tickRef.current;

      // Dance mode
      if (s.danceMode) {
        s.danceTick++;
        if (s.danceTick > 180) s.danceMode = false;
      }

      // Movement
      if (!s.dialogue) {
        let dx = 0, dy = 0;
        if (keys.has('arrowleft') || keys.has('a')) dx -= PLAYER_SPEED;
        if (keys.has('arrowright') || keys.has('d')) dx += PLAYER_SPEED;
        if (keys.has('arrowup') || keys.has('w')) dy -= PLAYER_SPEED;
        if (keys.has('arrowdown') || keys.has('s')) dy += PLAYER_SPEED;

        const nx = s.playerX + dx;
        const ny = s.playerY + dy;
        const margin = 12;
        const txL = Math.floor((nx - margin) / TILE_SIZE);
        const txR = Math.floor((nx + margin) / TILE_SIZE);
        const tyT = Math.floor((ny - margin) / TILE_SIZE);
        const tyB = Math.floor((ny + margin) / TILE_SIZE);

        if (!isSolid(s.map, txL, Math.floor(s.playerY / TILE_SIZE)) &&
            !isSolid(s.map, txR, Math.floor(s.playerY / TILE_SIZE))) {
          s.playerX = Math.max(margin, Math.min(MAP_W * TILE_SIZE - margin, nx));
        }
        if (!isSolid(s.map, Math.floor(s.playerX / TILE_SIZE), tyT) &&
            !isSolid(s.map, Math.floor(s.playerX / TILE_SIZE), tyB)) {
          s.playerY = Math.max(margin, Math.min(MAP_H * TILE_SIZE - margin, ny));
        }

        // Passive stat drain
        if (tick % 300 === 0) {
          s.hunger = Math.max(0, s.hunger - 2);
          s.energy = Math.max(0, s.energy - 1);
          if (s.hunger === 0) s.hp = Math.max(0, s.hp - 5);
        }
      }

      // Message timer
      if (s.messageTimer > 0) s.messageTimer--;

      // ── Render ──────────────────────────────────────────────────────────
      const W = canvas.width, H = canvas.height;
      const camX = Math.floor(s.playerX - W / 2);
      const camY = Math.floor(s.playerY - H / 2);

      ctx.fillStyle = '#2d5a1b';
      ctx.fillRect(0, 0, W, H);

      // Tiles
      const startTX = Math.max(0, Math.floor(camX / TILE_SIZE));
      const endTX = Math.min(MAP_W - 1, Math.floor((camX + W) / TILE_SIZE) + 1);
      const startTY = Math.max(0, Math.floor(camY / TILE_SIZE));
      const endTY = Math.min(MAP_H - 1, Math.floor((camY + H) / TILE_SIZE) + 1);

      for (let ty = startTY; ty <= endTY; ty++) {
        for (let tx = startTX; tx <= endTX; tx++) {
          drawTile(ctx, s.map[ty][tx], tx * TILE_SIZE - camX, ty * TILE_SIZE - camY);
        }
      }

      // Grid overlay in build mode
      if (s.buildMode) {
        ctx.strokeStyle = 'rgba(255,255,0,0.2)';
        ctx.lineWidth = 0.5;
        for (let ty = startTY; ty <= endTY; ty++) {
          for (let tx = startTX; tx <= endTX; tx++) {
            ctx.strokeRect(tx * TILE_SIZE - camX, ty * TILE_SIZE - camY, TILE_SIZE, TILE_SIZE);
          }
        }
      }

      // NPCs
      for (const npc of NPCS) {
        const sx = npc.x - camX, sy = npc.y - camY;
        if (sx > -50 && sx < W + 50 && sy > -50 && sy < H + 50) {
          drawNPC(ctx, npc, tick, ludicoloImgRef.current);
          // Name tag for Ludicolo
          if (npc.isLudicolo) {
            const sway = Math.sin(tick * 0.05) * 4;
            ctx.fillStyle = 'rgba(0,0,0,0.75)';
            ctx.fillRect(sx - 32, sy - 36 + sway, 64, 16);
            ctx.fillStyle = '#2ecc71';
            ctx.font = 'bold 10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('✨ LUDICOLO ✨', sx, sy - 24 + sway);
          }
          // Interact hint
          let dx = npc.x - s.playerX, dy = npc.y - s.playerY;
          if (Math.sqrt(dx*dx+dy*dy) < 48) {
            ctx.fillStyle = 'rgba(255,255,255,0.9)';
            ctx.fillRect(sx - 20, sy - 50, 40, 16);
            ctx.fillStyle = '#000';
            ctx.font = '10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('[E] Talk', sx, sy - 38);
          }
        }
      }

      // Player (Shuckle)
      const px = s.playerX - camX, py = s.playerY - camY;
      drawShuckle(ctx, px, py, tick, s.danceMode, shuckleImgRef.current);

      // Dance particles
      if (s.danceMode) {
        for (let i = 0; i < 5; i++) {
          const angle = (tick * 0.2 + i * 1.26);
          const r = 30 + Math.sin(tick * 0.1 + i) * 10;
          ctx.fillStyle = `hsl(${(tick * 5 + i * 60) % 360},100%,60%)`;
          ctx.beginPath();
          ctx.arc(px + Math.cos(angle) * r, py + Math.sin(angle) * r, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('🎵 CHA-CHA-CHA! 🎵', px, py - 50);
      }

      // ── HUD ─────────────────────────────────────────────────────────────
      // Stat bars
      const barW = 100, barH = 8;
      const drawBar = (label: string, val: number, max: number, color: string, bx: number, by: number) => {
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(bx - 2, by - 12, barW + 4, barH + 14);
        ctx.fillStyle = '#333';
        ctx.fillRect(bx, by, barW, barH);
        ctx.fillStyle = color;
        ctx.fillRect(bx, by, (val / max) * barW, barH);
        ctx.fillStyle = '#fff';
        ctx.font = '9px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`${label} ${val}/${max}`, bx, by - 2);
      };
      drawBar('❤️', s.hp, s.maxHp, '#e74c3c', 8, 20);
      drawBar('🍖', s.hunger, s.maxHunger, '#f39c12', 8, 46);
      drawBar('⚡', s.energy, s.maxEnergy, '#3498db', 8, 72);

      // Level / XP
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(6, 88, 110, 18);
      ctx.fillStyle = '#f1c40f';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`Lv.${s.level}  XP: ${s.xp}`, 10, 101);

      // Build mode indicator
      if (s.buildMode) {
        ctx.fillStyle = 'rgba(255,200,0,0.9)';
        ctx.fillRect(W / 2 - 70, 6, 140, 20);
        ctx.fillStyle = '#000';
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('🏗️ BUILD MODE — Click to place', W / 2, 20);
      }

      // Message
      if (s.messageTimer > 0) {
        const alpha = Math.min(1, s.messageTimer / 40);
        ctx.fillStyle = `rgba(0,0,0,${alpha * 0.8})`;
        ctx.fillRect(W / 2 - 200, H - 50, 400, 28);
        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.font = '11px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(s.message, W / 2, H - 31);
      }

      // Dialogue box
      if (s.dialogue) {
        const dh = 90;
        ctx.fillStyle = 'rgba(10,10,30,0.95)';
        ctx.fillRect(10, H - dh - 10, W - 20, dh);
        ctx.strokeStyle = s.dialogueSpeaker === 'Ludicolo' ? '#2ecc71' : '#f1c40f';
        ctx.lineWidth = 2;
        ctx.strokeRect(10, H - dh - 10, W - 20, dh);
        ctx.fillStyle = s.dialogueSpeaker === 'Ludicolo' ? '#2ecc71' : '#f1c40f';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(s.dialogueSpeaker, 20, H - dh + 4);
        ctx.fillStyle = '#fff';
        ctx.font = '11px monospace';
        const line = s.dialogue[s.dialoguePage] ?? '';
        // Word wrap
        const words = line.split(' ');
        let row = '', rows: string[] = [];
        for (const w of words) {
          const test = row ? row + ' ' + w : w;
          if (ctx.measureText(test).width > W - 50) { rows.push(row); row = w; }
          else row = test;
        }
        if (row) rows.push(row);
        rows.forEach((r, i) => ctx.fillText(r, 20, H - dh + 22 + i * 16));
        ctx.fillStyle = '#aaa';
        ctx.font = '9px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(`[E] ${s.dialoguePage < s.dialogue.length - 1 ? 'Next' : 'Close'} (${s.dialoguePage + 1}/${s.dialogue.length})`, W - 16, H - 16);
      }

      // Controls hint (top right)
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(W - 130, 6, 124, 56);
      ctx.fillStyle = '#ccc';
      ctx.font = '8px monospace';
      ctx.textAlign = 'left';
      ['WASD/Arrows: Move', 'E: Interact/Collect', 'B: Build Mode', 'Click: Place (build)'].forEach((t, i) => {
        ctx.fillText(t, W - 126, 18 + i * 11);
      });

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const s = stateRef.current;

  return (
    <div className="flex flex-col w-full h-full bg-black" style={{ userSelect: 'none' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-gray-900 border-b border-green-800 shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-green-400 font-bold text-sm">🐌 Shuckle Life</span>
          <span className="text-gray-400 text-xs">featuring ✨ Ludicolo ✨</span>
        </div>
        <div className="flex items-center gap-2">
          {/* Build tile selector */}
          <select
            className="bg-gray-800 text-white text-xs px-2 py-1 rounded border border-gray-600"
            onChange={e => { stateRef.current.selectedBuildTile = Number(e.target.value); }}
            defaultValue={T.HOUSE_WALL}
          >
            <option value={T.HOUSE_WALL}>🧱 Wall</option>
            <option value={T.HOUSE_FLOOR}>🟫 Floor</option>
            <option value={T.HOUSE_DOOR}>🚪 Door</option>
            <option value={T.DIRT}>🟤 Dirt</option>
            <option value={T.STONE}>⬜ Stone</option>
            <option value={T.FLOWER}>🌸 Flower</option>
          </select>
          <button
            onClick={() => { stateRef.current.buildMode = !stateRef.current.buildMode; setUiTick(t=>t+1); }}
            className={`text-xs px-3 py-1 rounded font-bold transition-colors ${stateRef.current.buildMode ? 'bg-yellow-500 text-black' : 'bg-gray-700 text-white hover:bg-gray-600'}`}
          >
            🏗️ Build
          </button>
          <button onClick={onClose} className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3 py-1 rounded">✕ Exit</button>
        </div>
      </div>

      {/* Game canvas + inventory side panel */}
      <div className="flex flex-1 overflow-hidden">
        <canvas
          ref={canvasRef}
          width={800}
          height={560}
          className="flex-1 block"
          style={{ imageRendering: 'pixelated', cursor: s.buildMode ? 'crosshair' : 'default', maxWidth: '100%' }}
          onClick={handleCanvasClick}
        />
        {/* Side panel */}
        <div className="w-44 bg-gray-900 border-l border-gray-700 flex flex-col overflow-y-auto shrink-0">
          {/* Inventory */}
          <div className="p-2 border-b border-gray-700">
            <p className="text-yellow-400 font-bold text-xs mb-1">🎒 Inventory</p>
            {s.inventory.map(item => (
              <div key={item.name} className="flex justify-between text-xs text-white py-0.5">
                <span>{item.emoji} {item.name}</span>
                <span className="text-green-400 font-bold">×{item.count}</span>
              </div>
            ))}
          </div>
          {/* Quests */}
          <div className="p-2">
            <p className="text-yellow-400 font-bold text-xs mb-1">📜 Quests</p>
            {s.quests.map(q => (
              <div key={q.id} className={`mb-2 p-1.5 rounded text-xs ${q.completed ? 'bg-green-900 border border-green-600' : 'bg-gray-800 border border-gray-600'}`}>
                <p className={`font-bold ${q.completed ? 'text-green-400' : 'text-white'}`}>{q.completed ? '✅' : '🔲'} {q.title}</p>
                <p className="text-gray-400 mt-0.5">{q.objective}</p>
                {!q.completed && <p className="text-blue-400">{q.progress}/{q.target}</p>}
                {q.completed && <p className="text-yellow-400">{q.reward}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
