/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Cpu, Terminal, Sparkles, BookOpen, Layers, Bot, Code, Info } from 'lucide-react';
import { motion } from 'framer-motion';

import { parseRobatFile, generateDefaultRobatFile } from './lib/compiler';
import { GitHubConfig, CompileResult, CompilerLog } from './types';

import CompilerGuide from './components/CompilerGuide';
import FileUploader from './components/FileUploader';
import AvatarUploader from './components/AvatarUploader';
import VersionSelector from './components/VersionSelector';
import CompilerConsole from './components/CompilerConsole';
import RobatSimulator from './components/RobatSimulator';
import GitHubDeployer from './components/GitHubDeployer';

export default function App() {
  // 1. Core Source Input States
  const [fileName, setFileName] = useState<string>('demo_systems.catrobat');
  const [fileContent, setFileContent] = useState<string>(generateDefaultRobatFile());
  const [avatarBase64, setAvatarBase64] = useState<string | null>(null);
  const [avatarName, setAvatarName] = useState<string>('');
  const [version, setVersion] = useState<string>('1.0.0');

  // 2. Integration Credentials State
  const [gitHubConfig, setGitHubConfig] = useState<GitHubConfig>({
    token: '',
    repoName: 'robat-deployments',
    username: '',
    isSaving: false,
  });

  // 3. Compiler Output Core State
  const [compileResult, setCompileResult] = useState<CompileResult>({
    success: true,
    instructions: [],
    logs: [],
    bytecode: '',
  });

  // Pull connected GitHub state on mount
  useEffect(() => {
    const storedToken = localStorage.getItem('robat_github_token') || '';
    const storedRepo = localStorage.getItem('robat_github_repo') || 'robat-deployments';
    const storedUsername = localStorage.getItem('robat_github_username') || '';

    if (storedToken && storedUsername) {
      setGitHubConfig({
        token: storedToken,
        repoName: storedRepo,
        username: storedUsername,
        isSaving: true,
      });
    }
  }, []);

  // Reactive parsing loop
  useEffect(() => {
    const compileTimer = setTimeout(() => {
      const result = parseRobatFile(fileContent, fileName);
      setCompileResult(result);
    }, 150);

    return () => clearTimeout(compileTimer);
  }, [fileContent, fileName]);

  const handleClearLogs = () => {
    setCompileResult((prev) => ({
      ...prev,
      logs: [
        {
          id: Math.random().toString(36).substr(2, 9),
          type: 'info',
          message: 'Буфер вывода очищен оператором.',
          timestamp: new Date().toLocaleTimeString(),
        },
      ],
    }));
  };

  const handleFileChange = (name: string, content: string) => {
    setFileName(name);
    setFileContent(content);
  };

  const handleAvatarChange = (base64: string, name: string) => {
    setAvatarBase64(base64);
    setAvatarName(name);
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 font-sans flex flex-col antialiased">
      {/* Header Deck */}
      <nav id="app-navigation-bar" className="h-16 border-b border-white/10 flex items-center justify-between px-6 sm:px-8 bg-slate-900/50 backdrop-blur sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded flex items-center justify-center font-bold text-white shadow-lg shadow-indigo-600/30">
            R
          </div>
          <span className="text-lg font-semibold tracking-tight text-white select-none">
            ROBAT <span className="text-indigo-400">КОМПИЛЯТОР</span>
          </span>
          <span className="hidden sm:inline-block px-2 py-0.5 roundedbg-slate-800 border border-white/10 text-xs font-mono text-indigo-300">
            v{version}
          </span>
        </div>

        <div className="flex items-center gap-4 sm:gap-6">
          <div className="hidden md:flex items-center gap-2 text-sm text-slate-400">
            <span className={`status-dot w-2 h-2 rounded-full inline-block ${compileResult.success ? 'bg-[#10b981] shadow-[0_0_8px_#10b981]' : 'bg-rose-500 shadow-[0_0_8px_rgb(244,63,94)]'}`} />
            <span className="text-xs font-medium">
              {compileResult.success ? 'Система активна' : 'Ожидание исправления ошибок'}
            </span>
          </div>
          
          <div className="hidden sm:block h-4 w-[1px] bg-white/10"></div>
          
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-xs font-medium text-slate-200">
                {gitHubConfig.username ? gitHubConfig.username : 'Гостевой сеанс'}
              </p>
              <p className="text-[10px] text-slate-500 font-semibold tracking-wide">
                {gitHubConfig.username ? 'Подключено к GitHub' : 'Офлайн-компилятор'}
              </p>
            </div>
            <div className="w-8 h-8 rounded-full bg-slate-700 border border-white/20 overflow-hidden flex items-center justify-center text-xs text-white uppercase font-bold">
              {gitHubConfig.username ? (
                <img
                  src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${gitHubConfig.username}`}
                  alt="avatar"
                  className="w-full h-full"
                />
              ) : (
                <Bot className="w-4 h-4 text-slate-400" />
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Core Layout Bento Grid */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Controls, Credentials & Configuration (Grid span: 4) */}
        <div className="col-span-1 lg:col-span-4 flex flex-col gap-6">
          {/* GitHub Setup panel */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <CompilerGuide config={gitHubConfig} onConfigChange={setGitHubConfig} />
          </motion.div>

          {/* Avatar Upload and identity selection panel */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.05 }}
          >
            <AvatarUploader
              avatarBase64={avatarBase64}
              avatarName={avatarName}
              onAvatarChange={handleAvatarChange}
            />
          </motion.div>

          {/* Compilation Version setup panel */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
          >
            <VersionSelector version={version} onVersionChange={setVersion} />
          </motion.div>

          {/* GitHub deployment workflow triggers */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.15 }}
          >
            <GitHubDeployer
              config={gitHubConfig}
              instructions={compileResult.instructions}
              rawContent={fileContent}
              avatarBase64={avatarBase64}
              version={version}
              bytecode={compileResult.bytecode}
              fileName={fileName}
              compileSuccess={compileResult.success}
            />
          </motion.div>
        </div>

        {/* RIGHT COLUMN: Code IDE Workspace, Console & Simulator Simulator Stage (Grid span: 8) */}
        <div className="col-span-1 lg:col-span-8 flex flex-col gap-6">
          
          {/* Main Visual Instructions Manual/Cheat Sheet Drawer */}
          <motion.div
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="glass rounded-2xl p-6 shadow-xl relative overflow-hidden"
          >
            <div className="flex items-center gap-2 mb-4">
              <BookOpen className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Справочное руководство по скриптам Robat
              </span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-[11px] sm:text-xs">
              <div className="bg-slate-900/40 p-3 rounded-xl border border-white/5">
                <strong className="text-indigo-300 block font-mono text-sm">SAY "msg"</strong>
                <span className="text-slate-400 block mt-1 leading-normal">Выводит настраиваемые текстовые сообщения робота.</span>
              </div>
              <div className="bg-slate-900/40 p-3 rounded-xl border border-white/5">
                <strong className="text-indigo-300 block font-mono text-sm">MOVE dir N</strong>
                <span className="text-slate-400 block mt-1 leading-normal">Перемещает робота (UP|DOWN|LEFT|RIGHT) на 1–10 шагов.</span>
              </div>
              <div className="bg-slate-900/40 p-3 rounded-xl border border-white/5">
                <strong className="text-indigo-300 block font-mono text-sm">COLOR code</strong>
                <span className="text-slate-400 block mt-1 leading-normal">Изменяет цвет свечения ауры вокруг робота.</span>
              </div>
              <div className="bg-slate-900/40 p-3 rounded-xl border border-white/5">
                <strong className="text-indigo-300 block font-mono text-sm">BEEP hz ms</strong>
                <span className="text-slate-400 block mt-1 leading-normal">Запускает ретро-сигналы прямоугольной волны в Гц/мс.</span>
              </div>
              <div className="bg-slate-900/40 p-3 rounded-xl border border-white/5">
                <strong className="text-indigo-300 block font-mono text-sm">SPIN</strong>
                <span className="text-slate-400 block mt-1 leading-normal">Выполняет полный оборот вращения на 360 градусов.</span>
              </div>
              <div className="bg-slate-900/40 p-3 rounded-xl border border-white/5">
                <strong className="text-indigo-300 block font-mono text-sm">DANCE style</strong>
                <span className="text-slate-400 block mt-1 leading-normal">Выполняет анимацию танца (WIGGLE|BOUNCE|SHAKE|WAVE).</span>
              </div>
              <div className="bg-slate-900/40 p-3 rounded-xl border border-white/5">
                <strong className="text-indigo-300 block font-mono text-sm">GLOW ON/OFF</strong>
                <span className="text-slate-400 block mt-1 leading-normal">Включает/выключает динамическую радиальную пульсацию.</span>
              </div>
              <div className="bg-slate-900/40 p-3 rounded-xl border border-white/5">
                <strong className="text-indigo-355 block font-mono text-sm">SPEED i / DELAY</strong>
                <span className="text-slate-400 block mt-1 leading-normal">Задает темп симуляции и настраиваемые паузы.</span>
              </div>
            </div>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Source upload and text workspace */}
            <motion.div
              initial={{ opacity: 0, x: -15 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col h-full"
            >
              <FileUploader
                fileName={fileName}
                fileContent={fileContent}
                onFileChange={handleFileChange}
                compileSuccess={compileResult.success}
                totalCommands={compileResult.instructions.length}
              />
            </motion.div>

            {/* Simulated Live Grid Playback Runner */}
            <motion.div
              initial={{ opacity: 0, x: 15 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col h-full"
            >
              <RobatSimulator
                instructions={compileResult.instructions}
                avatarBase64={avatarBase64}
                compileSuccess={compileResult.success}
              />
            </motion.div>
          </div>

          {/* Bottom Build console with logs and bytecode payloads */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.2 }}
          >
            <CompilerConsole
              logs={compileResult.logs}
              bytecode={compileResult.bytecode}
              onClearLogs={handleClearLogs}
            />
          </motion.div>
        </div>
      </main>

      {/* Footer Credentials */}
      <footer className="border-t border-white/10 bg-slate-950/40 py-6 mt-12 select-none">
        <div className="max-w-7xl mx-auto px-6 sm:px-8 text-center flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>Виртуальный процессорный компилятор встроенного контроллера Robat</span>
          <span className="flex items-center gap-1.5 font-mono">
            <Cpu className="w-3.5 h-3.5 text-indigo-400 animate-pulse" /> Цель компиляции: ASM-EMBEDDED-V1
          </span>
        </div>
      </footer>
    </div>
  );
}
