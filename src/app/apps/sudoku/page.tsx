'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Topnav from "@/components/Topnav";
import BackLink from "@/components/BackLink";
import Container from "@/components/Container";
import PopupModal from "@/components/PopupModal";
import {
  DIFFICULTIES, SIZES, formatTime, generatePuzzle, getLayout,
  type BoardSize, type Difficulty, type Grid,
} from "@/utils/sudokuUtils";

const STORAGE_KEY = 'sudoku-v1';
const HISTORY_LIMIT = 200;

type Snapshot = { values: Grid; notes: number[] };

type Game = {
  size: BoardSize;
  difficulty: Difficulty;
  puzzle: Grid;      // given clues (0 = empty)
  solution: Grid;
  values: Grid;      // current board, clues included
  notes: number[];   // per cell bitmask of pencil marks (bit d = digit d)
  seconds: number;   // only read when saving/restoring; live value is in its own state
  mistakes: number;
  hints: number;
  done: boolean;
};

function newGame(difficulty: Difficulty, size: BoardSize): Game {
  const { puzzle, solution } = generatePuzzle(difficulty, size);
  return {
    size, difficulty, puzzle, solution, values: [...puzzle], notes: Array(size * size).fill(0),
    seconds: 0, mistakes: 0, hints: 0, done: false,
  };
}

function loadGame(): Game | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const g = JSON.parse(raw) as Game;
    const size: BoardSize = g?.size === 6 ? 6 : 9; // games saved before sizes existed are 9×9
    const n = size * size;
    if (g?.puzzle?.length !== n || g?.solution?.length !== n || g?.values?.length !== n || g?.notes?.length !== n) return null;
    return { ...g, size };
  } catch {
    return null;
  }
}

export default function SudokuPage() {
  const [game, setGame] = useState<Game | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [notesMode, setNotesMode] = useState(false);
  const [paused, setPaused] = useState(false);
  // New game picker: step 1 chooses the size, step 2 the difficulty.
  // Out of a game it is shown on the page; during a game it opens as a pop-up.
  const [picker, setPicker] = useState<null | 'size' | 'difficulty'>(null);
  const [inGame, setInGame] = useState(false);
  const [pickedSize, setPickedSize] = useState<BoardSize>(9);
  const history = useRef<Snapshot[]>([]);
  const [canUndo, setCanUndo] = useState(false);

  // Coming back to an unfinished game opens it paused, on the Resume screen.
  // With no game to continue, the page opens on the New game choices.
  useEffect(() => {
    const saved = loadGame();
    if (saved && !saved.done) {
      setGame(saved);
      setSeconds(saved.seconds);
      setInGame(true);
      setPaused(true);
    } else {
      setPicker('size');
    }
    setPickedSize(saved?.size ?? 9);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    if (game) localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...game, seconds }));
    else localStorage.removeItem(STORAGE_KEY);
  }, [game, seconds, loaded]);

  // Timer: runs while the game is open, unfinished, unpaused and the tab is visible.
  const running = inGame && !!game && !game.done && !paused && !picker;
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') setSeconds(x => x + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const startNew = useCallback((difficulty: Difficulty, size: BoardSize) => {
    setPicker(null);
    setInGame(true);
    setGame(newGame(difficulty, size));
    setSeconds(0);
    setSelected(null);
    setPaused(false);
    history.current = [];
    setCanUndo(false);
  }, []);

  const pushHistory = (g: Game) => {
    history.current.push({ values: [...g.values], notes: [...g.notes] });
    if (history.current.length > HISTORY_LIMIT) history.current.shift();
    setCanUndo(true);
  };

  /** Write a digit into cell i, clear its notes and that digit from its peers' notes. */
  const place = (g: Game, i: number, digit: number, extra: Partial<Game> = {}): Game => {
    const values = [...g.values];
    const notes = [...g.notes];
    values[i] = digit;
    notes[i] = 0;
    if (digit && digit === g.solution[i]) for (const p of getLayout(g.size).peers[i]) notes[p] &= ~(1 << digit);
    const done = values.every((v, k) => v === g.solution[k]);
    return { ...g, ...extra, values, notes, done };
  };

  /** Put a digit in the selected cell (0 = erase), or toggle a note in notes mode. */
  const input = (digit: number) => {
    const g = game;
    if (!g || g.done || paused || selected === null || g.puzzle[selected] || digit > g.size) return;
    const i = selected;

    if (notesMode && digit) {
      if (g.values[i]) return; // notes only on empty cells
      pushHistory(g);
      const notes = [...g.notes];
      notes[i] ^= 1 << digit;
      setGame({ ...g, notes });
      return;
    }

    if (g.values[i] === digit && g.notes[i] === 0) return; // nothing changes
    pushHistory(g);
    const wrong = digit !== 0 && digit !== g.solution[i];
    setGame(place(g, i, digit, { mistakes: g.mistakes + (wrong ? 1 : 0) }));
  };

  const undo = () => {
    if (!game || game.done || paused) return;
    const snap = history.current.pop();
    setCanUndo(history.current.length > 0);
    if (snap) setGame({ ...game, values: snap.values, notes: snap.notes });
  };

  const hint = () => {
    const g = game;
    if (!g || g.done || paused) return;
    // Prefer the selected cell if it is empty or wrong; otherwise a random unsolved cell.
    let i = selected !== null && g.values[selected] !== g.solution[selected] ? selected : -1;
    if (i === -1) {
      const open = g.values.map((v, k) => (v !== g.solution[k] ? k : -1)).filter(k => k >= 0);
      if (!open.length) return;
      i = open[Math.floor(Math.random() * open.length)];
    }
    pushHistory(g);
    setSelected(i);
    setGame(place(g, i, g.solution[i], { hints: g.hints + 1 }));
  };

  // Latest handlers for the keyboard listener, so it is attached once.
  const handlers = useRef({ input, undo, size: 9, playing: false, pickerOpen: false });
  handlers.current = { input, undo, size: game?.size ?? 9, playing: inGame, pickerOpen: picker !== null };

  // Keyboard: digits, arrows, Backspace/Delete, N for notes, Ctrl/Cmd+Z for undo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest('input, select, textarea')) return;
      const { input, undo, size, playing, pickerOpen } = handlers.current;
      if (!playing) return;
      if (pickerOpen) { if (e.key === 'Escape') setPicker(null); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[1-9]$/.test(e.key)) { input(Number(e.key)); return; }
      if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') { input(0); return; }
      if (e.key.toLowerCase() === 'n') { setNotesMode(m => !m); return; }
      const move: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
      if (move[e.key]) {
        e.preventDefault();
        setSelected(s => {
          if (s === null) return 0;
          const r = (Math.floor(s / size) + move[e.key][0] + size) % size;
          const c = (s % size + move[e.key][1] + size) % size;
          return r * size + c;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // How many of each digit are correctly placed, to grey out finished digits.
  const placed = useMemo(() => {
    const counts = Array(10).fill(0);
    if (game) game.values.forEach((v, i) => { if (v && v === game.solution[i]) counts[v]++; });
    return counts;
  }, [game]);

  const openPicker = () => {
    if (game) setPickedSize(game.size);
    setPicker('size');
  };

  /** Finished game: clear it away and go straight to choosing the next one. */
  const closeFinished = () => {
    setGame(null);
    setSeconds(0);
    setSelected(null);
    history.current = [];
    setCanUndo(false);
    setInGame(false);
    setPicker('size');
  };

  const continueGame = () => {
    setInGame(true);
    setPicker(null);
  };

  const L = getLayout(game?.size ?? 9);
  const { rowOf, colOf, boxOf } = L;
  const gridCols = game?.size === 6 ? 'grid-cols-6' : 'grid-cols-9';
  const selValue = game && selected !== null ? game.values[selected] : 0;
  const difficultyLabel = DIFFICULTIES.find(d => d.key === game?.difficulty)?.label;
  const canContinue = !!game && !game.done;
  const step = picker ?? 'size';
  const pickerTitle = step === 'size' ? 'New game: choose size' : 'New game: choose difficulty';
  const choice = (active: boolean) =>
    `w-full flex items-center justify-between gap-4 px-5 py-4 md:px-6 md:py-5 text-left border rounded-xl md:hover:bg-field_hover ${active ? 'border-border_active border-2 bg-field_color' : 'border-border_color'}`;

  const btn = "px-2 py-1 text-sm border border-border_color rounded-md bg-main_background md:hover:bg-field_hover disabled:opacity-40";

  const pickerBody = (
    <>
    {step === 'size' ? (
      <div className="flex flex-col gap-3 md:gap-4 overflow-y-auto">
        {canContinue && game && (
          <button type="button" autoFocus className={choice(true)} onClick={continueGame}>
            <span className="flex flex-col">
              <span className="text-lg font-semibold">Continue current game</span>
              <span className="text-sm opacity-70 mt-0.5">
                {game.size}×{game.size} · {DIFFICULTIES.find(d => d.key === game.difficulty)?.label} · {formatTime(seconds)}
              </span>
            </span>
          </button>
        )}
        {SIZES.map(sz => (
          <button
            key={sz.key}
            type="button"
            autoFocus={!canContinue && sz.key === pickedSize}
            className={choice(false)}
            onClick={() => { setPickedSize(sz.key); setPicker('difficulty'); }}
          >
            <span className="flex flex-col">
              <span className="text-lg font-semibold">{sz.label}</span>
              <span className="text-sm opacity-70 mt-0.5">
                {sz.key === 6 ? 'Numbers 1–6, six 2×3 boxes. Quicker game.' : 'Numbers 1–9, nine 3×3 boxes. The classic.'}
              </span>
            </span>
          </button>
        ))}
      </div>
    ) : (
      <div className="flex flex-col gap-3 md:gap-4 overflow-y-auto">
        <span className="text-sm opacity-70 mb-1">Size: {SIZES.find(sz => sz.key === pickedSize)?.label}</span>
        {DIFFICULTIES.map(d => {
          const current = !!game && d.key === game.difficulty && pickedSize === game.size;
          return (
            <button
              key={d.key}
              type="button"
              autoFocus={current}
              className={choice(current)}
              onClick={() => startNew(d.key, pickedSize)}
            >
              <span className="flex flex-col">
                <span className="text-lg font-semibold">{d.label}</span>
                <span className="text-sm opacity-70 mt-0.5">About {d.clues[pickedSize]} numbers given</span>
              </span>
              {current && <span className="text-sm opacity-60 whitespace-nowrap">Current</span>}
            </button>
          );
        })}
        <button type="button" className={`${btn} self-start mt-2 px-4 py-2`} onClick={() => setPicker('size')}>← Back</button>
      </div>
    )}
    </>
  );

  return (
    <div className="w-full">
      <Topnav>
        {inGame && (
          <button type="button" className="ml-auto px-2 py-1 text-sm rounded-md bg-accent_color_hover text-accent_contrast" onClick={openPicker}>
            New game
          </button>
        )}
      </Topnav>

      <Container className="px-3 xl:px-6 py-4 text-text_color">
        <div className={`mx-auto w-full flex flex-col mb-3 ${inGame && game ? 'max-w-[32rem]' : 'max-w-[36rem]'}`}>
          <BackLink href="/apps" label="Apps" />
          <h1 className="sr-only">Sudoku</h1>
        </div>
        {!loaded ? (
          <div className="text-center m-6">Loading…</div>
        ) : !inGame || !game ? (
          <section aria-labelledby="new-game-title" className="mx-auto w-full max-w-[36rem] mt-2 md:mt-4 flex flex-col gap-5">
            <h2 id="new-game-title" className="text-2xl font-semibold border-b border-border_color pb-3">{pickerTitle}</h2>
            {pickerBody}
          </section>
        ) : (
        <div className="mx-auto w-full max-w-[32rem] flex flex-col gap-3">
          {/* Status bar */}
          <div className="flex items-center justify-between text-sm">
            <span>{game.size}×{game.size} · {difficultyLabel}</span>
            <span>Mistakes: {game.mistakes}</span>
            <span className="flex items-center gap-2">
              <span className="tabular-nums" aria-label="Time">{formatTime(seconds)}</span>
              {!game.done && (
                <button type="button" className={btn} onClick={() => setPaused(p => !p)} aria-pressed={paused}>
                  {paused ? 'Resume' : 'Pause'}
                </button>
              )}
            </span>
          </div>

          {/* Board */}
          <div className="relative">
            <div
              role="grid"
              aria-label="Sudoku board"
              className={`grid ${gridCols} border-2 border-border_active rounded-md overflow-hidden select-none ${paused ? 'blur-md pointer-events-none' : ''}`}
            >
              {game.values.map((v, i) => {
                const r = rowOf(i), c = colOf(i);
                const given = game.puzzle[i] !== 0;
                const wrong = v !== 0 && v !== game.solution[i];
                const isSel = selected === i;
                const sameDigit = !isSel && selValue !== 0 && v === selValue;
                const isPeer = !isSel && selected !== null &&
                  (rowOf(selected) === r || colOf(selected) === c || boxOf(selected) === boxOf(i));

                const bg = isSel ? 'bg-accent_color_hover text-accent_contrast'
                  : sameDigit ? 'bg-accent_color text-accent_contrast'
                    : isPeer ? 'bg-field_hover' : 'bg-field_color';
                const borders = [
                  c < game.size - 1 ? ((c + 1) % L.boxCols === 0 ? 'border-r-2 border-r-border_active' : 'border-r border-r-border_color') : '',
                  r < game.size - 1 ? ((r + 1) % L.boxRows === 0 ? 'border-b-2 border-b-border_active' : 'border-b border-b-border_color') : '',
                ].join(' ');

                return (
                  <button
                    key={i}
                    type="button"
                    role="gridcell"
                    aria-label={`Row ${r + 1}, column ${c + 1}${v ? `, ${v}` : ', empty'}${given ? ', given' : ''}${wrong ? ', wrong' : ''}`}
                    aria-selected={isSel}
                    onClick={() => setSelected(i)}
                    className={`aspect-square flex items-center justify-center ${game.size === 6 ? 'text-2xl md:text-3xl' : 'text-xl md:text-2xl'} ${bg} ${borders} ${given ? 'font-bold' : 'font-normal'} ${wrong ? '!text-red-500' : ''}`}
                  >
                    {v ? v : game.notes[i] ? (
                      <span className={`grid grid-cols-3 w-full h-full p-0.5 leading-none opacity-80 ${game.size === 6 ? 'text-[0.7rem] md:text-sm' : 'text-[0.55rem] md:text-[0.7rem]'}`}>
                        {L.digits.map(d => (
                          <span key={d} className="flex items-center justify-center">{game.notes[i] & (1 << d) ? d : ''}</span>
                        ))}
                      </span>
                    ) : ''}
                  </button>
                );
              })}
            </div>

            {paused && (
              <div className="absolute inset-0 flex items-center justify-center">
                <button type="button" autoFocus className="px-4 py-2 rounded-md bg-accent_color_hover text-accent_contrast" onClick={() => setPaused(false)}>Resume</button>
              </div>
            )}

            {game.done && (
              <div className="absolute inset-0 flex items-center justify-center" role="status">
                <div className="absolute inset-0 bg-main_background opacity-80" aria-hidden="true" />
                <div className="relative border border-border_color rounded-lg bg-field_color p-5 text-center flex flex-col gap-2 shadow-lg">
                  <span className="text-lg font-semibold">Solved!</span>
                  <span className="text-sm">{difficultyLabel} · {formatTime(seconds)} · {game.mistakes} mistakes · {game.hints} hints</span>
                  <button type="button" autoFocus className="mt-2 px-4 py-1.5 rounded-md bg-accent_color_hover text-accent_contrast" onClick={closeFinished}>
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="grid grid-cols-4 gap-2">
            <button type="button" className={btn} onClick={undo} disabled={!canUndo || game.done || paused}>Undo</button>
            <button type="button" className={btn} onClick={() => input(0)} disabled={game.done || paused}>Erase</button>
            <button
              type="button"
              onClick={() => setNotesMode(m => !m)}
              aria-pressed={notesMode}
              disabled={game.done || paused}
              className={`${btn} ${notesMode ? '!bg-accent_color_hover text-accent_contrast' : ''}`}
            >
              Notes {notesMode ? 'on' : 'off'}
            </button>
            <button type="button" className={btn} onClick={hint} disabled={game.done || paused}>Hint</button>
          </div>

          {/* Number pad */}
          <div className={`grid ${gridCols} gap-1`}>
            {L.digits.map(d => {
              const remaining = game.size - placed[d];
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => input(d)}
                  disabled={game.done || paused || remaining === 0}
                  aria-label={`${d}, ${remaining} left`}
                  className="flex flex-col items-center py-1.5 border border-border_color rounded-md bg-field_color md:hover:bg-field_hover disabled:opacity-30"
                >
                  <span className="text-xl md:text-2xl font-semibold leading-tight">{d}</span>
                  <span className="text-[0.65rem] opacity-60">{remaining}</span>
                </button>
              );
            })}
          </div>

          <p className="text-xs opacity-60 hidden md:block">
            Keyboard: 1–{game.size} to fill, Backspace to erase, arrows to move, N for notes, Ctrl+Z to undo.
          </p>
        </div>
        )}
      </Container>
      {inGame && picker && (
        <PopupModal title={pickerTitle} onClose={() => setPicker(null)}>
          {pickerBody}
        </PopupModal>
      )}

    </div>
  );
}
