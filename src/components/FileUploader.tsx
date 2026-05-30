/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { Upload, FileCode, CheckCircle2, AlertTriangle, FileUp, Sparkles, Code } from 'lucide-react';
import { generateDefaultRobatFile } from '../lib/compiler';

interface FileUploaderProps {
  fileName: string;
  fileContent: string;
  onFileChange: (name: string, content: string) => void;
  compileSuccess: boolean;
  totalCommands: number;
}

export default function FileUploader({
  fileName,
  fileContent,
  onFileChange,
  compileSuccess,
  totalCommands,
}: FileUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [errorText, setErrorText] = useState('');

  const processFile = (file: File) => {
    setErrorText('');

    // Strictly enforce the .catrobat extension
    if (!file.name.endsWith('.catrobat')) {
      setErrorText('Доступ отклонен: поддерживаются только файлы с расширением .catrobat.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const content = e.target?.result as string;
      onFileChange(file.name, content);
    };
    reader.onerror = () => {
      setErrorText('Ошибка анализа содержимого файла. Пожалуйста, попробуйте другой файл.');
    };
    reader.readAsText(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleEditorChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onFileChange(fileName || 'custom.catrobat', e.target.value);
  };

  const loadDefaultTemplate = () => {
    onFileChange('demo_systems.catrobat', generateDefaultRobatFile());
    setErrorText('');
  };

  return (
    <div id="file-uploader-panel" className="glass rounded-2xl p-6 shadow-xl flex flex-col gap-5 h-full">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-slate-800/80 border border-white/10 text-indigo-400 rounded-xl">
            <Code className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">Исходный файл скрипта</h2>
            <p className="text-xs text-slate-400">Загрузите свой скрипт с расширением .catrobat</p>
          </div>
        </div>
        <button
          id="load-template-btn"
          onClick={loadDefaultTemplate}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/80 hover:bg-slate-700/80 border border-white/5 hover:border-white/10 rounded-xl text-xs text-indigo-300 hover:text-indigo-200 font-semibold transition cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
          Демо-шаблон
        </button>
      </div>

      {/* Drag & Drop Box */}
      <input
        id="robat-file-input"
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        accept=".catrobat"
        className="hidden"
      />

      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition flex flex-col items-center justify-center gap-2 min-h-[110px] ${
          dragOver
            ? 'border-indigo-500 bg-indigo-500/10'
            : fileName
            ? 'border-slate-800 bg-slate-900/30 hover:border-indigo-500/50'
            : 'border-slate-850 bg-slate-900/40 hover:border-indigo-500/50'
        }`}
      >
        {fileName ? (
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-slate-800/60 border border-white/5 rounded-xl text-indigo-400">
              <FileCode className="w-6 h-6" />
            </div>
            <div className="text-left">
              <span className="text-xs font-semibold text-slate-200 block truncate max-w-[150px]">
                {fileName}
              </span>
              <span className="text-[10px] text-slate-500 block mt-0.5">
                Готов к компиляции • Нажмите для замены
              </span>
            </div>
          </div>
        ) : (
          <>
            <div className="p-2 bg-slate-800/60 border border-white/5 rounded-xl text-indigo-400">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-300">
                Перетащите ваш <span className="text-white">.catrobat</span> файл
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">
                или нажмите для выбора в проводнике
              </p>
            </div>
          </>
        )}
      </div>

      {errorText && (
        <div className="p-3 bg-rose-955/20 border border-rose-900/40 text-xs text-rose-300 font-semibold rounded-lg flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{errorText}</span>
        </div>
      )}

      {fileName && (
        <div className="flex flex-col gap-2 flex-1">
          <div className="flex items-center justify-between text-xs px-1 text-slate-400 select-none">
            <span className="font-bold text-slate-500 uppercase tracking-widest text-[10px]">Интерактивная среда IDE</span>
            {compileSuccess ? (
              <span className="text-[#10b981] font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Анализ выполнен ({totalCommands} ком.)
              </span>
            ) : (
              <span className="text-rose-400 font-semibold flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 animate-bounce" /> Обнаружена синтаксическая ошибка
              </span>
            )}
          </div>
          <div className="relative font-mono text-xs leading-relaxed border border-slate-800 rounded-xl overflow-hidden bg-slate-950/80 flex-1 min-h-[220px]">
            {/* Visual Line Numbers gutter */}
            <div className="absolute left-0 top-0 bottom-0 w-8 bg-slate-900/70 border-r border-slate-850 flex flex-col items-center py-3 select-none text-[9px] text-slate-600 font-mono">
              {fileContent.split('\n').map((_, index) => (
                <div key={index} className="h-5 flex items-center justify-center font-bold">
                  {index + 1}
                </div>
              ))}
            </div>
            <textarea
              id="robat-source-editor"
              value={fileContent}
              onChange={handleEditorChange}
              placeholder="# Напишите здесь команды скрипта .catrobat..."
              spellCheck="false"
              className="w-full h-full min-h-[220px] pl-11 pr-4 py-3 bg-transparent text-indigo-300 placeholder-slate-600 focus:outline-none resize-none font-mono text-[11px] leading-5 overflow-y-auto"
            />
          </div>
        </div>
      )}
    </div>
  );
}
