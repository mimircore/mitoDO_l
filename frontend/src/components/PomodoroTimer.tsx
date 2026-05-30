import { useState, useEffect, useRef } from 'react';
import { Timer, Play, Pause, RotateCcw, X } from 'lucide-react';

type PomodoroMode = 'work' | 'break';

const WORK_DURATION = 25 * 60;
const BREAK_DURATION = 5 * 60;
const STORAGE_KEY = 'mitodo_pomodoro';

interface StoredState {
    timeLeft: number;
    mode: PomodoroMode;
    isRunning: boolean;
    lastTick: number | null; // timestamp in ms when we last saved
    sessionsToday: number;
    lastSessionDate: string; // YYYY-MM-DD
}

function getToday(): string {
    return new Date().toISOString().slice(0, 10);
}

// ── Sounds via Web Audio API (no external deps) ────────
function playWorkDoneSound() {
    // Soft triple chime — "relax, break time"
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
    notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t = ctx.currentTime + i * 0.18;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.25, t + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
        osc.start(t);
        osc.stop(t + 0.6);
    });
    setTimeout(() => ctx.close(), 2000);
}

function playBreakDoneSound() {
    // Energetic two-tone alert — "focus, back to work"
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const notes = [
        { freq: 440, t: 0 },     // A4
        { freq: 554.37, t: 0.22 }, // C#5
        { freq: 659.25, t: 0.44 }, // E5
        { freq: 880, t: 0.7 },   // A5 (punch)
    ];
    notes.forEach(({ freq, t }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'triangle';
        osc.frequency.value = freq;
        const st = ctx.currentTime + t;
        gain.gain.setValueAtTime(0, st);
        gain.gain.linearRampToValueAtTime(0.3, st + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, st + 0.35);
        osc.start(st);
        osc.stop(st + 0.4);
    });
    setTimeout(() => ctx.close(), 2500);
}

function playStartSound() {
    // Soft double-blip — "session started"
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    [{ freq: 660, t: 0 }, { freq: 880, t: 0.12 }].forEach(({ freq, t }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.value = freq;
        const st = ctx.currentTime + t;
        gain.gain.setValueAtTime(0, st);
        gain.gain.linearRampToValueAtTime(0.18, st + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, st + 0.18);
        osc.start(st);
        osc.stop(st + 0.2);
    });
    setTimeout(() => ctx.close(), 1000);
}

function playTickSound(secondsLeft: number) {
    // Short high-freq tick — volume ramps up as deadline approaches
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'square';
    osc.frequency.value = 1200 + (5 - secondsLeft) * 80; // pitch rises: 1200→1520Hz
    const vol = 0.04 + (5 - secondsLeft) * 0.025;         // volume rises: 0.04→0.14
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(vol, ctx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.08);
    setTimeout(() => ctx.close(), 500);
}

function playFailSound() {
    // Sad descending melody "tu ru tu tuuu"
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    const notes = [
        { f: 392, d: 0.15 },   // G4
        { f: 330, d: 0.15 },   // E4
        { f: 293.6, d: 0.15 }, // D4
        { f: 261.6, d: 0.6 }   // C4 (long)
    ];
    
    let t = ctx.currentTime;
    notes.forEach((note) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'triangle';
        osc.frequency.value = note.f;
        
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.2, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + note.d);
        
        osc.start(t);
        osc.stop(t + note.d);
        t += note.d + 0.05;
    });
    
    setTimeout(() => ctx.close(), 2000);
}


function loadState(): StoredState {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return defaultState();
        const parsed: StoredState = JSON.parse(raw);

        // If timer was running, calculate how much time passed since last tick
        if (parsed.isRunning && parsed.lastTick) {
            const elapsed = Math.floor((Date.now() - parsed.lastTick) / 1000);
            const newTimeLeft = Math.max(0, parsed.timeLeft - elapsed);
            return { ...parsed, timeLeft: newTimeLeft, isRunning: newTimeLeft > 0 };
        }
        return parsed;
    } catch {
        return defaultState();
    }
}

function defaultState(): StoredState {
    return {
        timeLeft: WORK_DURATION,
        mode: 'work',
        isRunning: false,
        lastTick: null,
        sessionsToday: 0,
        lastSessionDate: getToday(),
    };
}

export function PomodoroTimer() {
    const [isOpen, setIsOpen] = useState(false);
    const [state, setState] = useState<StoredState>(loadState);
    const [failMessage, setFailMessage] = useState<string | null>(null);
    const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const { timeLeft, mode, isRunning, sessionsToday, lastSessionDate } = state;

    // Reset session counter if it's a new day
    const effectiveSessions = lastSessionDate === getToday() ? sessionsToday : 0;

    // Persist to localStorage on every state change
    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            ...state,
            sessionsToday: effectiveSessions,
            lastSessionDate: getToday(),
            lastTick: isRunning ? Date.now() : null,
        }));
    }, [state, isRunning, effectiveSessions]);

    // Hardcore mode: Tab switching penalty
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden && state.isRunning && state.mode === 'work') {
                playFailSound();
                setState(prev => ({
                    ...prev,
                    isRunning: false,
                    timeLeft: WORK_DURATION,
                }));
                setFailMessage("Фокус потерян! Не отвлекайся на другие вкладки.");
                setIsOpen(true); // Auto-open to show the message
                
                setTimeout(() => setFailMessage(null), 4000);
            }
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);
        return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
    }, [state.isRunning, state.mode]);

    // Timer tick
    useEffect(() => {
        if (isRunning && timeLeft > 0) {
            tickRef.current = setInterval(() => {
                setState(prev => {
                    const newTimeLeft = prev.timeLeft - 1;

                    // Countdown ticks for last 5 seconds
                    if (newTimeLeft > 0 && newTimeLeft <= 5) {
                        playTickSound(newTimeLeft);
                    }

                    if (newTimeLeft <= 0) {
                        // Session done — play different sound for each transition
                        const nextMode: PomodoroMode = prev.mode === 'work' ? 'break' : 'work';
                        if (prev.mode === 'work') {
                            playWorkDoneSound();
                        } else {
                            playBreakDoneSound();
                        }
                        const sessions = prev.mode === 'work' ? effectiveSessions + 1 : effectiveSessions;
                        return {
                            ...prev,
                            mode: nextMode,
                            timeLeft: nextMode === 'work' ? WORK_DURATION : BREAK_DURATION,
                            isRunning: false,
                            sessionsToday: sessions,
                            lastSessionDate: getToday(),
                        };
                    }
                    return { ...prev, timeLeft: newTimeLeft };
                });
            }, 1000);
        }
        return () => { if (tickRef.current) clearInterval(tickRef.current); };
    }, [isRunning, timeLeft, effectiveSessions]);

    const toggleTimer = () => {
        setState(prev => {
            // Play start sound only when going from paused → running
            if (!prev.isRunning) playStartSound();
            return { ...prev, isRunning: !prev.isRunning };
        });
    };

    const resetTimer = () => setState(prev => ({
        ...prev,
        isRunning: false,
        timeLeft: prev.mode === 'work' ? WORK_DURATION : BREAK_DURATION,
    }));

    const setModeHandler = (newMode: PomodoroMode) => setState(prev => ({
        ...prev,
        mode: newMode,
        isRunning: false,
        timeLeft: newMode === 'work' ? WORK_DURATION : BREAK_DURATION,
    }));

    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;
    const totalDuration = mode === 'work' ? WORK_DURATION : BREAK_DURATION;
    const progress = 1 - (timeLeft / totalDuration);

    if (!isOpen) {
        return (
            <button
                onClick={() => setIsOpen(true)}
                className="fixed bottom-6 right-6 bg-accent text-white p-4 rounded-full shadow-lg hover:scale-105 transition-transform z-50 flex items-center justify-center"
                title="Open Pomodoro Timer"
            >
                <Timer size={24} />
                {isRunning && (
                    <span className="absolute -top-1 -right-1 w-3 h-3 bg-green-400 rounded-full border-2 border-white animate-pulse" />
                )}
            </button>
        );
    }

    return (
        <div className="fixed bottom-6 right-6 bg-card border border-border shadow-2xl rounded-2xl w-72 z-50 overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b border-border bg-subtle">
                <h3 className="font-bold text-primary flex items-center gap-2">
                    <Timer size={18} className="text-accent" />
                    Pomodoro
                    {effectiveSessions > 0 && (
                        <span className="text-xs text-muted font-normal">
                            {effectiveSessions} today
                        </span>
                    )}
                </h3>
                <button onClick={() => setIsOpen(false)} className="text-muted hover:text-overdue transition-colors">
                    <X size={18} />
                </button>
            </div>
            
            <div className="p-5 flex flex-col items-center">
                <div className="flex gap-2 mb-6 w-full p-1 bg-subtle rounded-lg">
                    <button 
                        onClick={() => setModeHandler('work')}
                        className={`flex-1 text-sm py-1 rounded-md font-medium transition-colors ${mode === 'work' ? 'bg-card text-primary shadow-sm' : 'text-muted hover:text-primary'}`}
                    >
                        Focus
                    </button>
                    <button 
                        onClick={() => setModeHandler('break')}
                        className={`flex-1 text-sm py-1 rounded-md font-medium transition-colors ${mode === 'break' ? 'bg-card text-primary shadow-sm' : 'text-muted hover:text-primary'}`}
                    >
                        Break
                    </button>
                </div>

                {failMessage && (
                    <div className="absolute top-16 left-4 right-4 bg-overdue text-white text-xs font-bold text-center py-2 px-3 rounded-md shadow-lg animate-in fade-in slide-in-from-top-2 z-20">
                        {failMessage}
                    </div>
                )}

                <div className="relative w-40 h-40 mb-6 flex items-center justify-center">
                    <svg className="absolute inset-0 w-full h-full -rotate-90">
                        <circle
                            cx="80"
                            cy="80"
                            r="76"
                            fill="none"
                            stroke="var(--color-border)"
                            strokeWidth="4"
                        />
                        <circle
                            cx="80"
                            cy="80"
                            r="76"
                            fill="none"
                            stroke={mode === 'work' ? 'var(--color-accent)' : '#34d399'}
                            strokeWidth="4"
                            strokeDasharray={2 * Math.PI * 76}
                            strokeDashoffset={2 * Math.PI * 76 * (1 - progress)}
                            className="transition-all duration-1000 ease-linear"
                            strokeLinecap="round"
                        />
                    </svg>
                    <div className="flex flex-col items-center z-10">
                        <div className="text-4xl font-bold tracking-tighter text-primary font-mono tabular-nums">
                            {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
                        </div>
                        <div className="text-xs text-muted mt-1 capitalize">{mode === 'work' ? 'Focus' : 'Break'}</div>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <button 
                        onClick={resetTimer}
                        className="p-3 text-muted hover:text-primary hover:bg-subtle rounded-full transition-colors"
                        title="Reset"
                    >
                        <RotateCcw size={20} />
                    </button>
                    <button 
                        onClick={toggleTimer}
                        className="p-4 bg-accent text-white rounded-full hover:scale-105 active:scale-95 transition-all shadow-md"
                    >
                        {isRunning ? <Pause size={24} /> : <Play size={24} className="ml-1" />}
                    </button>
                </div>

                {/* Session dots */}
                {effectiveSessions > 0 && (
                    <div className="mt-4 flex gap-1.5 items-center">
                        {Array.from({ length: Math.min(effectiveSessions, 8) }).map((_, i) => (
                            <div key={i} className="w-2 h-2 rounded-full bg-accent/70" />
                        ))}
                        {effectiveSessions > 8 && <span className="text-xs text-muted">+{effectiveSessions - 8}</span>}
                    </div>
                )}
            </div>
        </div>
    );
}
