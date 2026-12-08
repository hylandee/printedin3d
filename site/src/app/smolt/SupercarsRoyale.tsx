'use client';

import React, { useEffect, useRef, useCallback } from 'react';

// ── Constants ────────────────────────────────────────────────────────────────
const W = 900, H = 600;
const TRACK_OUTER_RX = 380, TRACK_OUTER_RY = 240;
const TRACK_INNER_RX = 240, TRACK_INNER_RY = 130;
const CX = W / 2, CY = H / 2;
const NUM_AI = 7;
const LAPS_TO_WIN = 3;

// ── Car colours ──────────────────────────────────────────────────────────────
const CAR_COLORS = ['#e74c3c','#3498db','#2ecc71','#f39c12','#9b59b6','#1abc9c','#e67e22','#e91e63'];
const CAR_NAMES  = ['YOU','Blaze','Nitro','Turbo','Viper','Storm','Ghost','Rocket'];

// ── Track path helpers ───────────────────────────────────────────────────────
function trackPoint(t: number, rx: number, ry: number): [number, number] {
  return [CX + rx * Math.cos(t), CY + ry * Math.sin(t)];
}

function trackMidPoint(t: number): [number, number] {
  const rx = (TRACK_OUTER_RX + TRACK_INNER_RX) / 2;
  const ry = (TRACK_OUTER_RY + TRACK_INNER_RY) / 2;
  return [CX + rx * Math.cos(t), CY + ry * Math.sin(t)];
}

// ── Car state ────────────────────────────────────────────────────────────────
interface Car {
  x: number; y: number;
  angle: number;
  speed: number;
  trackAngle: number;   // position on the oval (radians)
  lap: number;
  lastSector: number;   // -1 = not yet crossed start
  finished: boolean;
  finishPos: number;
  color: string;
  name: string;
  isPlayer: boolean;
  nitro: number;        // 0-100
  nitroActive: boolean;
  spinTimer: number;
  trail: Array<[number,number]>;
}

function makeCar(i: number, isPlayer: boolean): Car {
  const startAngle = -Math.PI / 2 + (i * 0.18);
  const [x, y] = trackMidPoint(startAngle);
  return {
    x, y,
    angle: startAngle + Math.PI / 2,
    speed: 0,
    trackAngle: startAngle,
    lap: 0,
    lastSector: -1,
    finished: false,
    finishPos: 0,
    color: CAR_COLORS[i % CAR_COLORS.length],
    name: CAR_NAMES[i] ?? `Car${i}`,
    isPlayer,
    nitro: 100,
    nitroActive: false,
    spinTimer: 0,
    trail: [],
  };
}

// ── Powerup ──────────────────────────────────────────────────────────────────
interface Powerup {
  x: number; y: number;
  type: 'nitro' | 'spin';
  active: boolean;
  respawn: number;
}

function makePowerups(): Powerup[] {
  const pups: Powerup[] = [];
  const angles = [0, Math.PI / 2, Math.PI, -Math.PI / 2, Math.PI / 4, -Math.PI / 4, 3 * Math.PI / 4, -3 * Math.PI / 4];
  angles.forEach((a, i) => {
    const [x, y] = trackMidPoint(a);
    pups.push({ x, y, type: i % 2 === 0 ? 'nitro' : 'spin', active: true, respawn: 0 });
  });
  return pups;
}

// ── On-track check ───────────────────────────────────────────────────────────
function onTrack(x: number, y: number): boolean {
  const dx = x - CX, dy = y - CY;
  const outer = (dx * dx) / (TRACK_OUTER_RX * TRACK_OUTER_RX) + (dy * dy) / (TRACK_OUTER_RY * TRACK_OUTER_RY);
  const inner = (dx * dx) / (TRACK_INNER_RX * TRACK_INNER_RX) + (dy * dy) / (TRACK_INNER_RY * TRACK_INNER_RY);
  return outer <= 1.0 && inner >= 1.0;
}

// ── Draw car ─────────────────────────────────────────────────────────────────
function drawCar(ctx: CanvasRenderingContext2D, car: Car, tick: number) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);

  // Glow for player
  if (car.isPlayer) {
    ctx.shadowColor = car.nitroActive ? '#00ffff' : car.color;
    ctx.shadowBlur = car.nitroActive ? 20 : 8;
  }

  // Body
  ctx.fillStyle = car.color;
  ctx.beginPath();
  ctx.roundRect(-10, -18, 20, 36, 4);
  ctx.fill();

  // Windshield
  ctx.fillStyle = 'rgba(150,220,255,0.8)';
  ctx.fillRect(-7, -14, 14, 10);

  // Rear window
  ctx.fillStyle = 'rgba(150,220,255,0.6)';
  ctx.fillRect(-6, 8, 12, 7);

  // Wheels
  ctx.fillStyle = '#111';
  [[-12,-12],[12,-12],[-12,10],[12,10]].forEach(([wx,wy]) => {
    ctx.fillRect(wx - 3, wy - 4, 6, 8);
  });

  // Nitro flame
  if (car.nitroActive) {
    ctx.fillStyle = `hsl(${(tick*10)%60+20},100%,60%)`;
    ctx.beginPath();
    ctx.moveTo(-5, 18);
    ctx.lineTo(5, 18);
    ctx.lineTo(0, 18 + 12 + Math.random() * 8);
    ctx.closePath();
    ctx.fill();
  }

  // Spin effect
  if (car.spinTimer > 0) {
    ctx.strokeStyle = '#ff0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.shadowBlur = 0;
  ctx.restore();

  // Name tag
  ctx.fillStyle = car.isPlayer ? '#fff' : 'rgba(255,255,255,0.7)';
  ctx.font = car.isPlayer ? 'bold 10px monospace' : '8px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(car.name, car.x, car.y - 24);
}

// ── Draw track ───────────────────────────────────────────────────────────────
function drawTrack(ctx: CanvasRenderingContext2D, tick: number) {
  // Outer grass
  ctx.fillStyle = '#2d5a1b';
  ctx.fillRect(0, 0, W, H);

  // Outer ellipse (tarmac)
  ctx.fillStyle = '#444';
  ctx.beginPath();
  ctx.ellipse(CX, CY, TRACK_OUTER_RX + 4, TRACK_OUTER_RY + 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Inner grass
  ctx.fillStyle = '#3a7a28';
  ctx.beginPath();
  ctx.ellipse(CX, CY, TRACK_INNER_RX - 4, TRACK_INNER_RY - 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Track surface
  ctx.fillStyle = '#555';
  ctx.beginPath();
  ctx.ellipse(CX, CY, TRACK_OUTER_RX, TRACK_OUTER_RY, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a7a28';
  ctx.beginPath();
  ctx.ellipse(CX, CY, TRACK_INNER_RX, TRACK_INNER_RY, 0, 0, Math.PI * 2);
  ctx.fill();

  // Track border stripes
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.setLineDash([20, 20]);
  ctx.lineDashOffset = -(tick % 40);
  ctx.beginPath();
  ctx.ellipse(CX, CY, (TRACK_OUTER_RX + TRACK_INNER_RX) / 2, (TRACK_OUTER_RY + TRACK_INNER_RY) / 2, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Start/finish line
  const lineX = CX;
  const lineY1 = CY - TRACK_OUTER_RY;
  const lineY2 = CY - TRACK_INNER_RY;
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#fff' : '#000';
    ctx.fillRect(lineX - 6, lineY1 + i * ((lineY2 - lineY1) / 6), 12, (lineY2 - lineY1) / 6);
  }

  // Kerb stripes on outer edge
  for (let a = 0; a < Math.PI * 2; a += 0.15) {
    const [ox, oy] = trackPoint(a, TRACK_OUTER_RX, TRACK_OUTER_RY);
    ctx.fillStyle = Math.floor(a / 0.15) % 2 === 0 ? '#e74c3c' : '#fff';
    ctx.beginPath();
    ctx.arc(ox, oy, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Inner kerb
  for (let a = 0; a < Math.PI * 2; a += 0.2) {
    const [ix, iy] = trackPoint(a, TRACK_INNER_RX, TRACK_INNER_RY);
    ctx.fillStyle = Math.floor(a / 0.2) % 2 === 0 ? '#3498db' : '#fff';
    ctx.beginPath();
    ctx.arc(ix, iy, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Grandstand
  ctx.fillStyle = '#888';
  ctx.fillRect(CX - 60, 10, 120, 30);
  ctx.fillStyle = '#aaa';
  for (let i = 0; i < 8; i++) ctx.fillRect(CX - 55 + i * 15, 14, 10, 22);
  ctx.fillStyle = '#e74c3c';
  ctx.fillRect(CX - 60, 10, 120, 6);
}

// ── Main component ───────────────────────────────────────────────────────────
type GamePhase = 'countdown' | 'racing' | 'finished';

export default function SupercarsRoyale({ onClose }: { onClose: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const rafRef = useRef<number>(0);
  const gameRef = useRef<{
    cars: Car[];
    powerups: Powerup[];
    phase: GamePhase;
    countdown: number;
    tick: number;
    finishCount: number;
    playerMessage: string;
    msgTimer: number;
  }>({
    cars: [makeCar(0, true), ...Array.from({ length: NUM_AI }, (_, i) => makeCar(i + 1, false))],
    powerups: makePowerups(),
    phase: 'countdown',
    countdown: 180,
    tick: 0,
    finishCount: 0,
    playerMessage: '',
    msgTimer: 0,
  });

  const resetGame = useCallback(() => {
    gameRef.current = {
      cars: [makeCar(0, true), ...Array.from({ length: NUM_AI }, (_, i) => makeCar(i + 1, false))],
      powerups: makePowerups(),
      phase: 'countdown',
      countdown: 180,
      tick: 0,
      finishCount: 0,
      playerMessage: '',
      msgTimer: 0,
    };
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current.add(e.key.toLowerCase());
      if (['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d',' '].includes(e.key.toLowerCase())) e.preventDefault();
    };
    const up = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loop = () => {
      const g = gameRef.current;
      const keys = keysRef.current;
      g.tick++;
      const tick = g.tick;

      // ── Countdown ─────────────────────────────────────────────────────────
      if (g.phase === 'countdown') {
        g.countdown--;
        if (g.countdown <= 0) g.phase = 'racing';
      }

      // ── Physics ───────────────────────────────────────────────────────────
      if (g.phase === 'racing') {
        g.cars.forEach((car, ci) => {
          if (car.finished) return;
          if (car.spinTimer > 0) { car.spinTimer--; car.angle += 0.15; return; }

          const MAX_SPEED = car.isPlayer ? 4.5 : 3.2 + Math.random() * 0.4;
          const ACCEL = car.isPlayer ? 0.12 : 0.08;
          const BRAKE = 0.06;
          const TURN = car.isPlayer ? 0.045 : 0.035;
          const NITRO_BOOST = 2.5;

          if (car.isPlayer) {
            const nitroKey = keys.has(' ') || keys.has('shift');
            car.nitroActive = nitroKey && car.nitro > 0;
            if (car.nitroActive) car.nitro = Math.max(0, car.nitro - 1.5);
            else car.nitro = Math.min(100, car.nitro + 0.3);

            const accel = keys.has('arrowup') || keys.has('w');
            const brake = keys.has('arrowdown') || keys.has('s');
            const left  = keys.has('arrowleft') || keys.has('a');
            const right = keys.has('arrowright') || keys.has('d');

            if (accel) car.speed = Math.min(MAX_SPEED + (car.nitroActive ? NITRO_BOOST : 0), car.speed + ACCEL);
            else if (brake) car.speed = Math.max(-1.5, car.speed - BRAKE);
            else car.speed *= 0.97;

            if (left)  car.angle -= TURN * (car.speed / MAX_SPEED);
            if (right) car.angle += TURN * (car.speed / MAX_SPEED);
          } else {
            // AI: follow track angle
            const targetAngle = car.trackAngle + Math.PI / 2 + (Math.sin(tick * 0.01 + ci) * 0.05);
            let da = targetAngle - car.angle;
            while (da > Math.PI) da -= Math.PI * 2;
            while (da < -Math.PI) da += Math.PI * 2;
            car.angle += da * 0.08;
            car.speed = Math.min(MAX_SPEED, car.speed + ACCEL * 0.7);
            // Occasional nitro
            if (tick % (120 + ci * 17) === 0) car.nitroActive = true;
            if (tick % (120 + ci * 17) === 30) car.nitroActive = false;
            if (car.nitroActive) car.speed = Math.min(MAX_SPEED + 1.5, car.speed + 0.1);
          }

          // Move
          const nx = car.x + Math.sin(car.angle) * car.speed;
          const ny = car.y - Math.cos(car.angle) * car.speed;

          if (onTrack(nx, ny)) {
            car.x = nx; car.y = ny;
          } else {
            // Bounce back
            car.speed *= -0.3;
            car.x += Math.sin(car.angle) * car.speed;
            car.y -= Math.cos(car.angle) * car.speed;
          }

          // Update track angle (for lap counting)
          const dx = car.x - CX, dy = car.y - CY;
          car.trackAngle = Math.atan2(dy, dx);

          // Lap detection: crossing top of track (angle near -π/2)
          const sector = car.trackAngle > -Math.PI / 2 - 0.15 && car.trackAngle < -Math.PI / 2 + 0.15 ? 0 : 1;
          if (sector === 0 && car.lastSector === 1) {
            car.lap++;
            if (car.isPlayer) {
              g.playerMessage = car.lap >= LAPS_TO_WIN ? '🏁 FINISH!' : `Lap ${car.lap}/${LAPS_TO_WIN}!`;
              g.msgTimer = 120;
            }
            if (car.lap >= LAPS_TO_WIN && !car.finished) {
              car.finished = true;
              g.finishCount++;
              car.finishPos = g.finishCount;
              if (car.isPlayer) g.phase = 'finished';
            }
          }
          car.lastSector = sector;

          // Trail
          car.trail.push([car.x, car.y]);
          if (car.trail.length > 20) car.trail.shift();
        });

        // AI finish check
        if (g.cars.every(c => c.finished)) g.phase = 'finished';

        // Powerups
        g.powerups.forEach(p => {
          if (!p.active) {
            p.respawn--;
            if (p.respawn <= 0) p.active = true;
            return;
          }
          g.cars.forEach(car => {
            const dx = car.x - p.x, dy = car.y - p.y;
            if (Math.sqrt(dx*dx+dy*dy) < 18) {
              p.active = false;
              p.respawn = 300;
              if (p.type === 'nitro') {
                car.nitro = Math.min(100, car.nitro + 50);
                if (car.isPlayer) { g.playerMessage = '⚡ Nitro boost!'; g.msgTimer = 90; }
              } else {
                // Spin nearby enemies
                g.cars.forEach(other => {
                  if (other === car) return;
                  const ex = other.x - car.x, ey = other.y - car.y;
                  if (Math.sqrt(ex*ex+ey*ey) < 80) other.spinTimer = 60;
                });
                if (car.isPlayer) { g.playerMessage = '🌀 Spin attack!'; g.msgTimer = 90; }
              }
            }
          });
        });

        // Car collisions
        for (let i = 0; i < g.cars.length; i++) {
          for (let j = i + 1; j < g.cars.length; j++) {
            let a = g.cars[i], b = g.cars[j];
            const dx = b.x - a.x, dy = b.y - a.y;
            const dist = Math.sqrt(dx*dx+dy*dy);
            if (dist < 22 && dist > 0) {
              const nx2 = dx / dist, ny2 = dy / dist;
              const overlap = (22 - dist) / 2;
              a.x -= nx2 * overlap; a.y -= ny2 * overlap;
              b.x += nx2 * overlap; b.y += ny2 * overlap;
              const relSpeed = a.speed - b.speed;
              a.speed -= relSpeed * 0.3;
              b.speed += relSpeed * 0.3;
            }
          }
        }
      }

      // ── Render ────────────────────────────────────────────────────────────
      drawTrack(ctx, tick);

      // Trails
      g.cars.forEach(car => {
        car.trail.forEach(([tx2, ty2], i) => {
          ctx.fillStyle = `rgba(${car.isPlayer ? '255,200,0' : '200,200,200'},${i / car.trail.length * 0.3})`;
          ctx.beginPath();
          ctx.arc(tx2, ty2, 3, 0, Math.PI * 2);
          ctx.fill();
        });
      });

      // Powerups
      g.powerups.forEach(p => {
        if (!p.active) return;
        const pulse = 0.8 + Math.sin(tick * 0.1) * 0.2;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = p.type === 'nitro' ? '#00ffff' : '#ff6600';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.type === 'nitro' ? '⚡' : '🌀', 0, 0);
        ctx.restore();
      });

      // Cars (sorted by y for depth)
      [...g.cars].sort((a, b) => a.y - b.y).forEach(car => drawCar(ctx, car, tick));

      // ── HUD ───────────────────────────────────────────────────────────────
      const player = g.cars[0];

      // Speed bar
      ctx.fillStyle = 'rgba(0,0,0,0.7)';
      ctx.fillRect(8, 8, 160, 70);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`Lap: ${Math.min(player.lap + 1, LAPS_TO_WIN)}/${LAPS_TO_WIN}`, 14, 24);
      ctx.fillText(`Speed: ${(player.speed * 40).toFixed(0)} km/h`, 14, 38);
      // Nitro bar
      ctx.fillStyle = '#333';
      ctx.fillRect(14, 44, 140, 10);
      ctx.fillStyle = player.nitro > 30 ? '#00ffff' : '#ff4444';
      ctx.fillRect(14, 44, player.nitro / 100 * 140, 10);
      ctx.fillStyle = '#fff';
      ctx.font = '9px monospace';
      ctx.fillText(`⚡ NITRO [SPACE]`, 14, 62);

      // Leaderboard
      const sorted = [...g.cars].sort((a, b) => {
        if (a.finished && !b.finished) return -1;
        if (!a.finished && b.finished) return 1;
        if (a.finished && b.finished) return a.finishPos - b.finishPos;
        return (b.lap * 1000 - b.trackAngle) - (a.lap * 1000 - a.trackAngle);
      });
      ctx.fillStyle = 'rgba(0,0,0,0.75)';
      ctx.fillRect(W - 130, 8, 122, 16 + sorted.length * 16);
      ctx.fillStyle = '#f1c40f';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'left';
      ctx.fillText('STANDINGS', W - 126, 20);
      sorted.forEach((c, i) => {
        ctx.fillStyle = c.isPlayer ? '#f1c40f' : '#ccc';
        ctx.font = c.isPlayer ? 'bold 9px monospace' : '9px monospace';
        ctx.fillText(`${i + 1}. ${c.name} L${c.lap}`, W - 126, 34 + i * 16);
      });

      // Countdown
      if (g.phase === 'countdown') {
        const sec = Math.ceil(g.countdown / 60);
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = sec <= 0 ? '#2ecc71' : '#e74c3c';
        ctx.font = 'bold 80px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(sec > 0 ? String(sec) : 'GO!', W / 2, H / 2 + 28);
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 18px monospace';
        ctx.fillText('SUPERCARS ROYALE', W / 2, H / 2 - 60);
        ctx.font = '13px monospace';
        ctx.fillText('WASD/Arrows: Steer  |  SPACE: Nitro', W / 2, H / 2 + 80);
      }

      // Player message
      if (g.msgTimer > 0) {
        g.msgTimer--;
        const alpha = Math.min(1, g.msgTimer / 30);
        ctx.fillStyle = `rgba(0,0,0,${alpha * 0.7})`;
        ctx.fillRect(W / 2 - 120, H / 2 - 30, 240, 40);
        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.font = 'bold 20px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(g.playerMessage, W / 2, H / 2 - 4);
      }

      // Finish screen
      if (g.phase === 'finished') {
        ctx.fillStyle = 'rgba(0,0,0,0.8)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#f1c40f';
        ctx.font = 'bold 40px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('🏁 RACE OVER! 🏁', W / 2, 100);
        const finalSorted = [...g.cars].sort((a, b) => {
          if (a.finished && !b.finished) return -1;
          if (!a.finished && b.finished) return 1;
          if (a.finished && b.finished) return a.finishPos - b.finishPos;
          return (b.lap * 1000 - b.trackAngle) - (a.lap * 1000 - a.trackAngle);
        });
        const medals = ['🥇','🥈','🥉'];
        finalSorted.forEach((c, i) => {
          ctx.fillStyle = c.isPlayer ? '#f1c40f' : '#fff';
          ctx.font = c.isPlayer ? 'bold 22px monospace' : '18px monospace';
          ctx.fillText(`${medals[i] ?? `${i+1}.`} ${c.name}${c.isPlayer ? ' ← YOU' : ''}`, W / 2, 160 + i * 36);
        });
        ctx.fillStyle = '#aaa';
        ctx.font = '14px monospace';
        ctx.fillText('Press R to race again', W / 2, H - 60);
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  // R key to restart
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'r' && gameRef.current.phase === 'finished') resetGame();
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [resetGame]);

  return (
    <div className="flex flex-col w-full h-full bg-black" style={{ userSelect: 'none' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-gray-900 border-b border-red-800 shrink-0">
        <div className="flex items-center gap-3">
          <span className="text-red-400 font-bold text-sm">🏎️ Supercars Royale</span>
          <span className="text-gray-400 text-xs">WASD/Arrows: Drive  |  SPACE: Nitro  |  R: Restart</span>
        </div>
        <button onClick={onClose} className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3 py-1 rounded">✕ Exit</button>
      </div>
      <div className="flex-1 flex items-center justify-center bg-black overflow-hidden">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="block"
          style={{ imageRendering: 'pixelated', maxWidth: '100%', maxHeight: '100%' }}
        />
      </div>
    </div>
  );
}
