/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Github, CloudLightning, Check, AlertCircle, Link, RefreshCw, FolderClosed, ExternalLink } from 'lucide-react';
import { GitHubConfig, RobatInstruction } from '../types';

interface GitHubDeployerProps {
  config: GitHubConfig;
  instructions: RobatInstruction[];
  rawContent: string;
  avatarBase64: string | null;
  version: string;
  bytecode: string;
  fileName: string;
  compileSuccess: boolean;
}

interface StepState {
  label: string;
  status: 'idle' | 'loading' | 'success' | 'error';
}

export default function GitHubDeployer({
  config,
  instructions,
  rawContent,
  avatarBase64,
  version,
  bytecode,
  fileName,
  compileSuccess,
}: GitHubDeployerProps) {
  const [deploying, setDeploying] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successLink, setSuccessLink] = useState('');
  
  // Pipeline status stepper state
  const [steps, setSteps] = useState<StepState[]>([
    { label: 'Проверить или создать репозиторий GitHub', status: 'idle' },
    { label: 'Фиксация исходного файла .catrobat', status: 'idle' },
    { label: 'Сохранение аватара робота', status: 'idle' },
    { label: 'Создание автономного симулятора в формате HTML', status: 'idle' },
  ]);

  const updateStepStatus = (index: number, status: StepState['status']) => {
    setSteps((prev) => prev.map((step, idx) => (idx === index ? { ...step, status } : step)));
  };

  const getFileSHA = async (path: string, token: string): Promise<string | null> => {
    try {
      const response = await fetch(
        `https://api.github.com/repos/${config.username}/${config.repoName}/contents/${path}`,
        {
          headers: {
            Authorization: `token ${token}`,
            Accept: 'application/vnd.github.v3+json',
          },
        }
      );
      if (response.ok) {
        const data = await response.json();
        return data.sha;
      }
      return null;
    } catch {
      return null;
    }
  };

  const commitToGitHub = async (
    path: string,
    contentBase64: string,
    message: string,
    token: string
  ): Promise<boolean> => {
    // Check if file exists to fetch sha for overwrite
    const sha = await getFileSHA(path, token);
    const body: any = {
      message,
      content: contentBase64,
    };
    if (sha) {
      body.sha = sha;
    }

    const response = await fetch(
      `https://api.github.com/repos/${config.username}/${config.repoName}/contents/${path}`,
      {
        method: 'PUT',
        headers: {
          Authorization: `token ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/vnd.github.v3+json',
        },
        body: JSON.stringify(body),
      }
    );

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.message || `Unable to commit file at: ${path}`);
    }
    return true;
  };

  // Compile a fully self-contained HTML file!
  const compileStandaloneHTML = (robotName: string, avatar: string | null, bytecodeStr: string, sourceCode: string): string => {
    const avatarImg = avatar || 'data:image/svg+xml;utf8,<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect width="100" height="100" fill="%230f172a"/><circle cx="50" cy="50" r="30" fill="%236366f1" opacity="0.1"/><path d="M30 40h40v30H30z" fill="%231e293b" stroke="%236366f1" stroke-width="4"/><circle cx="42" cy="52" r="6" fill="%236366f1"/><circle cx="58" cy="52" r="6" fill="%236366f1"/><rect x="44" y="62" width="12" height="3" fill="%236366f1"/></svg>';
    
    // Convert instructions to JS Array
    const instructionsJson = JSON.stringify(instructions, null, 2);

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Robat Standalone Compiled Applet - v${version}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;700&display=swap');
    body { font-family: 'Inter', sans-serif; }
    .font-mono { font-family: 'JetBrains Mono', monospace; }
  </style>
</head>
<body class="bg-[#0f172a] text-slate-100 flex flex-col items-center justify-center min-h-screen p-4">
  <div class="max-w-2xl w-full bg-[#1e293b] rounded-2xl border border-slate-800 p-6 shadow-2xl flex flex-col gap-6">
    <div class="flex items-center gap-4 border-b border-slate-800 pb-4">
      <img src="${avatarImg}" class="w-12 h-12 rounded-xl object-contain bg-slate-950 border border-slate-800" />
      <div>
        <h1 class="text-xl font-bold tracking-tight">Robot Simulation Engine</h1>
        <p class="text-xs text-indigo-400 font-medium tracking-wide">Version v${version} • Standalone Build</p>
      </div>
    </div>
    
    <div class="flex flex-col md:flex-row gap-6">
      <!-- Grid Simulation canvas -->
      <div class="flex-1 flex items-center justify-center">
        <div class="relative w-full aspect-square max-w-[280px] bg-slate-950 rounded-xl border border-slate-800 shadow-inner grid grid-cols-8 grid-rows-8 relative">
          <!-- Grid cells -->
          ${Array.from({ length: 64 }).map(() => `<div class="border-r border-b border-slate-900/40 relative"><div class="absolute top-1 left-1 w-0.5 h-0.5 bg-slate-900 rounded-full"></div></div>`).join('')}
          
          <!-- Speech Bubble -->
          <div id="speech-bubble" class="hidden absolute z-10 p-2 bg-[#2a2a2a] border border-gray-700 text-white rounded-lg shadow-xl text-[10px] font-medium max-w-[124px] pointer-events-none transition-all"></div>
          
          <!-- Robot visual unit -->
          <div id="robot-unit" class="absolute w-10 h-10 -translate-x-1/2 -translate-y-1/2 transition-all duration-500 flex items-center justify-center" style="left: 43.75%; top: 43.75%;">
            <div id="robot-border" class="w-full h-full p-0.5 rounded-lg border-2 border-indigo-500 shadow-lg bg-[#161a22] flex items-center justify-center transition-transform">
              <img src="${avatarImg}" class="w-full h-full object-contain" />
            </div>
          </div>
        </div>
      </div>
      
      <!-- Side controllers and logs -->
      <div class="flex-1 flex flex-col justify-between">
        <div class="bg-slate-950/60 rounded-xl p-4 border border-slate-800 text-xs font-mono space-y-3 h-52 overflow-y-auto">
          <div class="text-indigo-400 text-[10px] font-semibold uppercase tracking-wider border-b border-slate-900 pb-1 flex justify-between select-none">
            <span>Runtime Memory Traces</span>
            <span id="step-trace">L0</span>
          </div>
          <div class="space-y-1 text-slate-400 text-[10px]" id="step-tracer-deck">
            ${JSON.parse(instructionsJson).map((ins: any, i: number) => `<div id="tracer-line-${i}" class="p-1 px-1.5 rounded transition border border-transparent select-none">${ins.raw}</div>`).join('')}
          </div>
        </div>
        
        <div class="flex items-center gap-2 mt-4">
          <button id="main-act-btn" onclick="toggleSim()" class="flex-1 py-3 px-4 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-xs font-semibold text-white transition-all cursor-pointer shadow-lg shadow-indigo-600/20 active:scale-95">
            Run Program
          </button>
          <button id="main-reset-btn" onclick="resetSim()" class="py-3 px-4 bg-slate-800 hover:bg-slate-755 border border-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition cursor-pointer">
            Reset
          </button>
        </div>
      </div>
    </div>
    
    <div class="bg-slate-950 p-3 rounded-lg border border-slate-900 font-mono text-[9px] text-slate-500 line-clamp-1 word-break break-all select-all select-none">
      Bytecode signature: ${bytecodeStr}
    </div>
  </div>

  <script>
    const instructions = ${instructionsJson};
    let currentIdx = -1;
    let isPlaying = false;
    let timer = null;
    let posX = 3;
    let posY = 3;
    let accentColor = '#6366f1';
    let speed = 3;
    let glow = true;
    
    const robotEl = document.getElementById('robot-unit');
    const borderEl = document.getElementById('robot-border');
    const bubbleEl = document.getElementById('speech-bubble');
    const traceEl = document.getElementById('step-trace');
    const actBtn = document.getElementById('main-act-btn');
    
    // Synth audio helper
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    function beep(pitch, duration) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(pitch, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.02, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration/1000);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration/1000);
    }
    
    function updateRobotVisual() {
      robotEl.style.left = \`\${(posX / 8) * 100 + 6.25}%\`;
      robotEl.style.top = \`\${(posY / 8) * 100 + 6.25}%\`;
      borderEl.style.borderColor = accentColor;
      borderEl.style.boxShadow = glow ? \`0 0 10px \${accentColor}80\` : 'none';
      
      // Update tracer highlights
      for(let i=0; i<instructions.length; i++) {
        const el = document.getElementById('tracer-line-' + i);
        if(el) {
          if(i === currentIdx) {
            el.className = 'p-1 px-1.5 rounded bg-slate-900 border border-slate-800 text-white font-semibold transition';
            try { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch(e) {}
          } else {
            el.className = 'p-1 px-1.5 rounded text-slate-500 border border-transparent transition';
          }
        }
      }
    }
    
    function resetSim() {
      isPlaying = false;
      if(timer) clearTimeout(timer);
      currentIdx = -1;
      posX = 3;
      posY = 3;
      accentColor = '#6366f1';
      speed = 3;
      glow = true;
      bubbleEl.style.display = 'none';
      traceEl.innerText = 'L0';
      actBtn.className = 'flex-1 py-3 px-4 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-xs font-semibold text-white transition cursor-pointer';
      actBtn.innerText = 'Run Program';
      borderEl.className = 'w-full h-full p-0.5 rounded-lg border-2 border-indigo-500 shadow-lg bg-[#161a22] flex items-center justify-center transition-transform';
      updateRobotVisual();
    }
    
    function step() {
      const next = currentIdx + 1;
      if(next >= instructions.length) {
        resetSim();
        bubbleEl.innerText = 'All steps complete!';
        bubbleEl.style.display = 'block';
        bubbleEl.style.left = \`\${(posX / 8) * 100}% \`;
        bubbleEl.style.top = \`\${(posY / 8) * 100 - 15}% \`;
        beep(700, 200);
        return;
      }
      
      currentIdx = next;
      const inst = instructions[currentIdx];
      traceEl.innerText = 'L' + inst.line;
      borderEl.className = 'w-full h-full p-0.5 rounded-lg border-2 border-indigo-500 shadow-lg bg-[#161a22] flex items-center justify-center transition-transform';
      bubbleEl.style.display = 'none';
      
      let delay = 1000 - ((speed - 1) * 150);
      
      switch(inst.type) {
        case 'SAY':
          bubbleEl.innerText = inst.params.text;
          bubbleEl.style.display = 'block';
          bubbleEl.style.left = \`\${(posX / 8) * 100}% \`;
          bubbleEl.style.top = \`\${(posY / 8) * 100 - 15}% \`;
          beep(520, 80);
          break;
        case 'MOVE':
          const d = inst.params.direction;
          const s = inst.params.steps || 1;
          if(d === 'left') posX = Math.max(0, posX - s);
          if(d === 'right') posX = Math.min(7, posX + s);
          if(d === 'up' || d === 'forward') posY = Math.max(0, posY - s);
          if(d === 'down' || d === 'backward') posY = Math.min(7, posY + s);
          beep(330, 60);
          break;
        case 'COLOR':
          accentColor = inst.params.color;
          beep(440, 50);
          break;
        case 'BEEP':
          const p = inst.params.pitch || 440;
          const dur = inst.params.duration || 100;
          beep(p, dur);
          delay = Math.max(delay, dur + 100);
          break;
        case 'SPIN':
          borderEl.className = 'w-full h-full p-0.5 rounded-lg border-2 border-indigo-500 shadow-lg bg-[#161a22] flex items-center justify-center transition-transform rotate-360 duration-500';
          beep(650, 120);
          break;
        case 'DANCE':
          borderEl.className = 'w-full h-full p-0.5 rounded-lg border-2 border-indigo-500 shadow-lg bg-[#161a22] flex items-center justify-center transition-transform scale-110 animate-bounce';
          beep(700, 180);
          break;
        case 'GLOW':
          glow = !!inst.params.glowState;
          beep(480, 50);
          break;
        case 'SPEED':
          speed = inst.params.speedIntensity;
          break;
        case 'DELAY':
          delay = inst.params.delayMs;
          break;
      }
      
      updateRobotVisual();
      timer = setTimeout(step, delay);
    }
    
    function toggleSim() {
      if(audioCtx.state === 'suspended') audioCtx.resume();
      if(isPlaying) {
        isPlaying = false;
        clearTimeout(timer);
        actBtn.innerText = 'Resume';
      } else {
        isPlaying = true;
        actBtn.innerText = 'Pause';
        actBtn.className = 'flex-1 py-3 px-4 bg-amber-655 hover:bg-amber-500 rounded-xl text-xs font-semibold text-white transition cursor-pointer';
        step();
      }
    }
  </script>
</body>
</html>`;
  };

  const executeDeployment = async () => {
    if (!config.token || !compileSuccess) return;

    setDeploying(true);
    setErrorMessage('');
    setSuccessLink('');

    // Reset pipeline statuses
    setSteps([
      { label: 'Проверить или создать репозиторий GitHub', status: 'loading' },
      { label: 'Фиксация исходного файла .catrobat', status: 'idle' },
      { label: 'Сохранение аватара робота', status: 'idle' },
      { label: 'Создание автономного симулятора в формате HTML', status: 'idle' },
    ]);

    const token = config.token;

    try {
      // Step 1: Ensure Target Repository Exists on Profile
      const repoCheck = await fetch(`https://api.github.com/repos/${config.username}/${config.repoName}`, {
        headers: {
          Authorization: `token ${token}`,
          Accept: 'application/vnd.github.v3+json',
        },
      });

      if (repoCheck.status === 404) {
        // Create Repository
        const repoCreate = await fetch('https://api.github.com/user/repos', {
          method: 'POST',
          headers: {
            Authorization: `token ${token}`,
            'Content-Type': 'application/json',
            Accept: 'application/vnd.github.v3+json',
          },
          body: JSON.stringify({
            name: config.repoName,
            description: 'Компиляции и сборки автономных веб-приложений для интерактивного робота Robat',
            private: false,
            auto_init: true, // Creates initial README.md, resolving empty branch error triggers
          }),
        });

        if (!repoCreate.ok) {
          const createErr = await repoCreate.json();
          throw new Error(`Инициализация репозитория не удалась: ${createErr.message}`);
        }
        
        // Wait briefly for GitHub indexing
        await new Promise((resolve) => setTimeout(resolve, 2000));
      } else if (!repoCheck.ok) {
        const checkErr = await repoCheck.ok ? {} : await repoCheck.json();
        throw new Error(`Repository authentication failed: ${checkErr.message || 'Error occurred'}`);
      }

      updateStepStatus(0, 'success');
      updateStepStatus(1, 'loading');

      // Step 2: Commit raw source code
      const pathRobat = `builds/v${version}/robot.catrobat`;
      // Convert plain text UTF-8 to safe base64
      const b64Robat = btoa(unescape(encodeURIComponent(rawContent)));
      await commitToGitHub(
        pathRobat,
        b64Robat,
        `compile(v${version}): commit raw .catrobat compiler source`,
        token
      );

      updateStepStatus(1, 'success');
      updateStepStatus(2, 'loading');

      // Step 3: Write Avatar file if available
      const pathAvatar = `builds/v${version}/avatar.png`;
      if (avatarBase64) {
        // base64 contains standard schema headers: "data:image/png;base64,xxxxxxxx"
        const dataPrefixIdx = avatarBase64.indexOf(';base64,');
        const cleanB64Image = dataPrefixIdx !== -1 
          ? avatarBase64.substring(dataPrefixIdx + 8) 
          : avatarBase64;

        await commitToGitHub(
          pathAvatar,
          cleanB64Image,
          `compile(v${version}): save dedicated robot avatar resource`,
          token
        );
        updateStepStatus(2, 'success');
      } else {
        // Skip avatar step
        updateStepStatus(2, 'success');
      }

      updateStepStatus(3, 'loading');

      // Step 4: Emit standalone HTML file player
      const htmlOutput = compileStandaloneHTML(fileName, avatarBase64, bytecode, rawContent);
      const b64Html = btoa(unescape(encodeURIComponent(htmlOutput)));
      const pathHtml = `builds/v${version}/index.html`;

      await commitToGitHub(
        pathHtml,
        b64Html,
        `compile(v${version}): bundle full-featured single-screen HTML player`,
        token
      );

      updateStepStatus(3, 'success');

      // Build overall release dashboard links
      setSuccessLink(`https://github.com/${config.username}/${config.repoName}/tree/main/builds/v${version}`);
    } catch (err: any) {
      // Find the currently loading index and tag as error
      setSteps((prev) =>
        prev.map((step) => (step.status === 'loading' ? { ...step, status: 'error' } : step))
      );
      setErrorMessage(err.message || 'Фатальная ошибка публикации файлов на GitHub. Проверьте ваш токен доступа.');
    } finally {
      setDeploying(false);
    }
  };  return (
    <div id="github-deployer-panel" className="glass rounded-2xl p-6 shadow-xl flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-slate-800/80 border border-white/10 text-indigo-400 rounded-xl">
          <CloudLightning className="w-5 h-5 animate-pulse" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-white">Центр релизов</h2>
          <p className="text-xs text-slate-400">Публикация пакетов скомпилированных версий на GitHub</p>
        </div>
      </div>

      {!config.token ? (
        <div className="p-5 border-2 border-dashed border-slate-800 bg-slate-900/10 rounded-xl text-center">
          <Github className="w-10 h-10 mx-auto text-slate-600 mb-2" />
          <span className="text-sm font-semibold text-slate-400 block">Ожидание авторизации</span>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-2 leading-relaxed">
            Настройте параметры авторизации на верхней панели, чтобы активировать функции публикации.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <button
            id="trigger-compile-github-btn"
            onClick={executeDeployment}
            disabled={deploying || !compileSuccess}
            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-indigo-600/20 active:scale-95 text-xs uppercase tracking-widest flex items-center justify-center gap-2 cursor-pointer"
          >
            {deploying ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-white" />
                Компиляция и публикация v{version} на GitHub...
              </>
            ) : (
              <>
                <CloudLightning className="w-4 h-4 fill-white" />
                ЗАПУСТИТЬ ПУБЛИКАЦИЮ
              </>
            )}
          </button>

          {/* Stepper Pipeline logs */}
          {(deploying || steps.some((s) => s.status !== 'idle')) && (
            <div className="p-4 bg-slate-950 border border-slate-900 rounded-xl space-y-3 font-mono text-xs">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest block border-b border-white/5 pb-1.5 select-none">
                ДВИЖОК СБОРКИ РАЗВЕРТЫВАНИЯ
              </span>
              <div className="space-y-2">
                {steps.map((step, idx) => (
                  <div key={idx} className="flex items-center gap-2.5">
                    {step.status === 'idle' && (
                      <span className="w-4 h-4 rounded-full bg-slate-900 border border-white/10 flex items-center justify-center text-[8px] text-slate-600 select-none font-sans font-bold">
                        {idx + 1}
                      </span>
                    )}
                    {step.status === 'loading' && (
                      <div className="w-4 h-4 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                    )}
                    {step.status === 'success' && (
                      <div className="w-4 h-4 rounded-full bg-emerald-950 border border-emerald-900 flex items-center justify-center text-[#10b981]">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </div>
                    )}
                    {step.status === 'error' && (
                      <div className="w-4 h-4 rounded-full bg-rose-955 border border-rose-900 flex items-center justify-center text-rose-400">
                        <AlertCircle className="w-3 h-3" />
                      </div>
                    )}
                    <span
                      className={`font-sans text-[11px] font-medium ${
                        step.status === 'loading'
                          ? 'text-indigo-400 font-semibold'
                          : step.status === 'success'
                          ? 'text-slate-300'
                          : step.status === 'error'
                          ? 'text-rose-400 font-semibold'
                          : 'text-slate-500'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Compilation error box */}
          {errorMessage && (
            <div className="p-3.5 bg-rose-955/35 border border-rose-900/40 text-[11px] text-rose-300 font-semibold rounded-lg flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
              <div className="flex-1">
                <span className="block font-bold mb-0.5">Ошибка публикации</span>
                <span className="opacity-80 font-mono leading-relaxed">{errorMessage}</span>
              </div>
            </div>
          )}

          {/* SUCCESS CARDS BUILD */}
          {successLink && (
            <div className="bg-slate-900/50 border border-white/5 rounded-xl p-4 flex flex-col gap-3.5 shadow-xl glow">
              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-emerald-950 border border-emerald-900 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
                  <Check className="w-3 h-3" />
                </div>
                <div>
                  <span className="text-sm font-semibold text-emerald-300">Пакет опубликован</span>
                  <p className="text-xs text-slate-400 mt-1 leading-normal">
                    Файлы были успешно и безопасно опубликованы на GitHub. Скрипт .catrobat и автономная HTML-страница веб-симуляции полностью работоспособны.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2 bg-slate-950 p-3 rounded-lg border border-slate-905 font-mono text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 select-none flex items-center gap-1">
                    <FolderClosed className="w-3.5 h-3.5" /> Папка со сборками
                  </span>
                  <a
                    id="published-builds-folder-link"
                    href={successLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-400 hover:underline font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    Посмотреть файлы <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <div className="mt-2 text-[10px] text-slate-500 select-all leading-relaxed border-t border-white/5 pt-2 break-all font-mono">
                  Ссылка на симулятор: <a href={`https://github.com/${config.username}/${config.repoName}/blob/main/builds/v${version}/index.html`} target="_blank" rel="noreferrer" className="text-indigo-400 font-semibold underline">{config.username}/{config.repoName}/builds/v{version}/index.html</a>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
