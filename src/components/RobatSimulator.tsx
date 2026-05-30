/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw, ShieldAlert, Radio, Volume2, ArrowRight, Activity, Smile } from 'lucide-react';
import { RobatCommand, RobatInstruction } from '../types';

interface RobatSimulatorProps {
  instructions: RobatInstruction[];
  avatarBase64: string | null;
  compileSuccess: boolean;
}

// Coordinate grid size: 10 x 10 (cells 0-9)
const GRID_SIZE = 8;

export default function RobatSimulator({ instructions, avatarBase64, compileSuccess }: RobatSimulatorProps) {
  // Simulator State
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIdx, setCurrentIdx] = useState<number>(-1);
  const [posX, setPosX] = useState<number>(3); // start at grid center
  const [posY, setPosY] = useState<number>(3);
  const [accentColor, setAccentColor] = useState<string>('#6366f1');
  const [glowState, setGlowState] = useState<boolean>(true);
  const [speedIntensity, setSpeedIntensity] = useState<number>(3);
  const [speechBubble, setSpeechBubble] = useState<string | null>(null);
  
  // Animation flags
  const [spinTrigger, setSpinTrigger] = useState(false);
  const [danceClass, setDanceClass] = useState<string>('');

  // Audio configuration
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Stop running and reset if instructions change
  useEffect(() => {
    resetSimulation();
  }, [instructions]);

  // Audio Synthesizer Beep Runner
  const triggerAudioBeep = (pitch: number, duration: number) => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }

      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.type = 'square'; // pure retro synth sound
      oscillator.frequency.value = pitch;

      gainNode.gain.setValueAtTime(0.04, ctx.currentTime);
      // Fade out to prevent popping sounds
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration / 1000);

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.start();
      oscillator.stop(ctx.currentTime + duration / 1000);
    } catch {
      // Fallback if browser audio permissions block context
    }
  };

  // Robot simulation engine interpreter
  const playTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  
  // Create state references so we can read stable values in the timer loop without constantly restarting it
  const currentIdxRef = useRef(currentIdx);
  const speedIntensityRef = useRef(speedIntensity);
  const instructionsRef = useRef(instructions);

  useEffect(() => {
    currentIdxRef.current = currentIdx;
  }, [currentIdx]);

  useEffect(() => {
    speedIntensityRef.current = speedIntensity;
  }, [speedIntensity]);

  useEffect(() => {
    instructionsRef.current = instructions;
  }, [instructions]);

  useEffect(() => {
    if (!isPlaying) {
      if (playTimeoutRef.current) clearTimeout(playTimeoutRef.current);
      return;
    }

    const executeNextStep = () => {
      const activeInstructions = instructionsRef.current;
      const nextIdx = currentIdxRef.current + 1;

      // Completed script routine
      if (nextIdx >= activeInstructions.length) {
        setIsPlaying(false);
        setCurrentIdx(-1);
        setSpeechBubble("Sequence completed!");
        triggerAudioBeep(600, 100);
        setTimeout(() => triggerAudioBeep(800, 200), 120);
        return;
      }

      setCurrentIdx(nextIdx);
      const inst = activeInstructions[nextIdx];

      // Reset animation frames per tick
      setSpinTrigger(false);
      setDanceClass('');

      // Standard sleep delay per speed factor
      // Speed 1 = multiplier 2.0 (slower), Speed 3 = 1.0 (normal), Speed 5 = 0.4 (very fast)
      const currentSpeed = speedIntensityRef.current;
      const speedMultiplier = 1.5 - ((currentSpeed - 1) * 0.25);
      let stepDuration = 1000 * Math.max(0.1, speedMultiplier);

      // Process Instruction parameters
      switch (inst.type) {
        case RobatCommand.SAY:
          if (inst.params.text) {
            setSpeechBubble(inst.params.text);
            triggerAudioBeep(520, 80);
          }
          break;

        case RobatCommand.MOVE:
          const dir = inst.params.direction;
          const steps = inst.params.steps || 1;
          setPosX((prevX) => {
            let nextX = prevX;
            if (dir === 'left') nextX -= steps;
            if (dir === 'right') nextX += steps;
            return Math.max(0, Math.min(nextX, GRID_SIZE - 1));
          });
          setPosY((prevY) => {
            let nextY = prevY;
            if (dir === 'up' || dir === 'forward') nextY -= steps;
            if (dir === 'down' || dir === 'backward') nextY += steps;
            return Math.max(0, Math.min(nextY, GRID_SIZE - 1));
          });
          triggerAudioBeep(330, 60);
          break;

        case RobatCommand.COLOR:
          if (inst.params.color) {
            setAccentColor(inst.params.color);
            triggerAudioBeep(440, 50);
          }
          break;

        case RobatCommand.BEEP:
          const pitch = inst.params.pitch || 440;
          const duration = inst.params.duration || 100;
          triggerAudioBeep(pitch, duration);
          // adjust execution duration to match acoustic play time
          stepDuration = Math.max(stepDuration, duration + 100);
          break;

        case RobatCommand.SPIN:
          setSpinTrigger(true);
          triggerAudioBeep(650, 120);
          stepDuration = Math.max(stepDuration, 600);
          break;

        case RobatCommand.DANCE:
          const style = inst.params.danceStyle;
          if (style === 'wiggle') setDanceClass('animate-bounce');
          else if (style === 'bounce') setDanceClass('animate-[pulse_0.4s_infinite]');
          else if (style === 'shake') setDanceClass('animate-[ping_0.5s_infinite]');
          else if (style === 'wave') setDanceClass('animate-pulse');
          triggerAudioBeep(700, 180);
          stepDuration = Math.max(stepDuration, 800);
          break;

        case RobatCommand.GLOW:
          setGlowState(!!inst.params.glowState);
          triggerAudioBeep(480, 50);
          break;

        case RobatCommand.SPEED:
          if (inst.params.speedIntensity) {
            setSpeedIntensity(inst.params.speedIntensity);
          }
          break;

        case RobatCommand.DELAY:
          stepDuration = inst.params.delayMs || 300;
          break;
      }

      // Chain schedule for next virtual clock Tick
      playTimeoutRef.current = setTimeout(executeNextStep, stepDuration);
    };

    playTimeoutRef.current = setTimeout(executeNextStep, 400);

    return () => {
      if (playTimeoutRef.current) clearTimeout(playTimeoutRef.current);
    };
  }, [isPlaying]);

  const resetSimulation = () => {
    setIsPlaying(false);
    if (playTimeoutRef.current) clearTimeout(playTimeoutRef.current);
    setCurrentIdx(-1);
    setPosX(3);
    setPosY(3);
    setAccentColor('#6366f1');
    setGlowState(true);
    setSpeedIntensity(3);
    setSpeechBubble(null);
    setSpinTrigger(false);
    setDanceClass('');
  };

  const toggleSimulation = () => {
    if (!compileSuccess || instructions.length === 0) return;
    setIsPlaying(!isPlaying);
  };

  // Convert coordinate inputs directly to css grid percentages is highly accurate
  const robotLeft = `${(posX / GRID_SIZE) * 100}%`;
  const robotTop = `${(posY / GRID_SIZE) * 100}%`;

  return (
    <div id="robat-simulator-panel" className="glass rounded-2xl p-6 shadow-xl flex flex-col gap-5 h-full">
      {/* Title Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-slate-800/80 border border-white/10 text-indigo-400 rounded-xl">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Интерактивный симулятор</h2>
            <p className="text-xs text-slate-400">Пошаговый отладчик и карта координат</p>
          </div>
        </div>

        {/* Playback controller deck */}
        <div className="flex items-center gap-2">
          <button
            id="sim-play-pause-btn"
            onClick={toggleSimulation}
            disabled={!compileSuccess || instructions.length === 0}
            className={`p-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition select-none cursor-pointer ${
              isPlaying
                ? 'bg-amber-600 hover:bg-amber-500 text-white'
                : 'bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-white" /> Пауза
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-white" /> Запустить
              </>
            )}
          </button>
          
          <button
            id="sim-reset-btn"
            onClick={resetSimulation}
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-gray-800 hover:border-gray-700 text-gray-400 hover:text-white rounded-lg text-xs font-semibold transition cursor-pointer"
            title="Reset Robot Coordinates"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!compileSuccess ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 bg-slate-950/40 border border-gray-800/40 rounded-xl text-center min-h-[300px]">
          <ShieldAlert className="w-12 h-12 text-rose-500 mb-3 animate-[bounce_1s_infinite]" />
          <h3 className="text-sm font-semibold text-white">Ожидание компиляции скрипта</h3>
          <p className="text-xs text-gray-500 max-w-sm mt-1 leading-normal">
            В вашем исходном коде есть ошибки или предупреждения. Исправьте синтаксические конфликты в редакторе кода для запуска симуляции.
          </p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col lg:flex-row gap-6">
          {/* Virtual Map Area */}
          <div className="flex-1 flex items-center justify-center">
            <div className="relative w-full aspect-square max-w-[340px] bg-slate-950 rounded-xl border border-gray-800/80 shadow-inner overflow-hidden grid grid-cols-8 grid-rows-8">
              {/* Matrix Grid Lines */}
              {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => (
                <div
                  key={i}
                  className="border-r border-b border-gray-900 last:border-0 relative select-none"
                >
                  {/* Subtle dots for a retro matrix look */}
                  <div className="absolute top-1 left-1 w-1 h-1 bg-slate-900/40 rounded-full"></div>
                </div>
              ))}

              {/* Speech Bubble */}
              {speechBubble && (
                <div
                  className="absolute z-10 p-2 bg-[#2a2a2a] border border-gray-700 text-white rounded-lg shadow-xl text-[10px] sm:text-xs font-medium max-w-[124px] pointer-events-none break-words leading-tight"
                  style={{
                    left: `calc(${robotLeft} - 45px)`,
                    top: `calc(${robotTop} - 50px)`,
                    transform: 'translate(10px, -10px)',
                  }}
                >
                  <p>{speechBubble}</p>
                  <div className="absolute bottom-0 left-[40px] transform translate-y-full w-2 h-2 bg-[#2a2a2a] border-r border-b border-gray-700 rotate-45"></div>
                </div>
              )}

              {/* Animated Glowing Ring (Glow Command indicator) */}
              {glowState && (
                <div
                  className="absolute w-24 h-24 rounded-full -translate-x-[26px] -translate-y-[26px] pointer-events-none transition-all duration-300 animate-pulse bg-gradient-to-r opacity-20"
                  style={{
                    left: robotLeft,
                    top: robotTop,
                    backgroundImage: `radial-gradient(circle, ${accentColor} 0%, transparent 70%)`
                  }}
                ></div>
              )}

              {/* Robot Avatar Unit */}
              <div
                id="virtual-robot-unit"
                className={`absolute w-11 h-11 -translate-x-1/2 -translate-y-1/2 transition-all duration-500 ease-out flex items-center justify-center`}
                style={{
                  left: `calc(${robotLeft} + 6.25%)`,
                  top: `calc(${robotTop} + 6.25%)`,
                }}
              >
                <div
                  id="robot-graphic-container"
                  className={`w-full h-full p-0.5 rounded-lg border-2 shadow-lg transition-transform duration-300 overflow-hidden bg-[#161a22] flex items-center justify-center ${danceClass} ${
                    spinTrigger ? 'animate-[spin_0.8s_linear]' : ''
                  }`}
                  style={{
                    borderColor: accentColor,
                    boxShadow: glowState ? `0 0 10px ${accentColor}70` : 'none',
                  }}
                >
                  {avatarBase64 ? (
                    <img
                      src={avatarBase64}
                      alt="Robot Unit"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain"
                    />
                  ) : (
                    /* Fallback beautifully-crafted SVG robot head if no uploaded image is present */
                    <svg viewBox="0 0 100 100" className="w-full h-full">
                      <rect width="100" height="100" fill="#0f172a" rx="10"/>
                      <circle cx="50" cy="50" r="30" fill={accentColor} opacity="0.1"/>
                      <path d="M30 40h40v30H30z" fill="#1e293b" stroke={accentColor} strokeWidth="4"/>
                      <circle cx="42" cy="52" r="6" fill={accentColor} className="animate-pulse"/>
                      <circle cx="58" cy="52" r="6" fill={accentColor} className="animate-pulse"/>
                      <rect x="44" y="62" width="12" height="3" fill={accentColor} rx="1"/>
                    </svg>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Tracer Instructions Sidebar */}
          <div className="w-full lg:w-44 flex flex-col h-[300px]">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1 leading-none select-none">
              <Activity className="w-3.5 h-3.5 text-indigo-400" /> Активный след команд
            </span>
            <div className="flex-1 bg-slate-950 rounded-xl border border-slate-900/60 p-3 overflow-y-auto space-y-1 sm:space-y-1.5 font-mono text-[10px]">
              {instructions.map((inst, index) => {
                const isActive = index === currentIdx;
                return (
                  <div
                    key={inst.id}
                    id={`tracer-step-${index}`}
                    className={`p-1.5 rounded-xl border transition flex items-center justify-between ${
                      isActive
                        ? 'bg-indigo-950/40 border-indigo-500/85 text-white shadow-md font-bold'
                        : 'bg-[#151a24]/10 border-transparent text-slate-500'
                    }`}
                  >
                    <span className="truncate flex-1">
                      {isActive && <span className="text-indigo-400 font-black mr-1">►</span>}
                      {inst.raw}
                    </span>
                    <span className="text-[8px] opacity-60">L{inst.line}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Telemetry Dashboard Stats */}
      {compileSuccess && instructions.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-950 p-3.5 rounded-xl border border-slate-900/60 font-mono text-center">
          <div>
            <span className="text-[9px] text-slate-500 uppercase tracking-widest block leading-none">Карта X/Y</span>
            <strong className="text-indigo-300 text-xs font-semibold block mt-1.5">
              ({posX}, {posY})
            </strong>
          </div>
          <div>
            <span className="text-[9px] text-slate-500 uppercase tracking-widest block leading-none">Скорость</span>
            <strong className="text-slate-300 text-xs font-semibold block mt-1.5">
              {speedIntensity}x / 5
            </strong>
          </div>
          <div>
            <span className="text-[9px] text-slate-500 uppercase tracking-widest block leading-none">Подсветка</span>
            <strong className={`text-xs font-semibold block mt-1.5 ${glowState ? 'text-emerald-400 font-bold' : 'text-slate-500 font-bold'}`}>
              {glowState ? 'ВКЛ' : 'ВЫКЛ'}
            </strong>
          </div>
          <div>
            <span className="text-[9px] text-slate-500 uppercase tracking-widest block leading-none">Основная аура</span>
            <span className="inline-flex items-center gap-1 justify-center mt-1.5 text-slate-300 text-xs font-semibold">
              <span className="w-2.5 h-2.5 rounded-full inline-block border border-black/40" style={{ backgroundColor: accentColor }}></span>
              {accentColor}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
