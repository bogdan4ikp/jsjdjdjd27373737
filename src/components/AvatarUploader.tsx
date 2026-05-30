/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { Image, Upload, User, Bot, Sparkles, Smile, RefreshCw } from 'lucide-react';

interface AvatarUploaderProps {
  avatarBase64: string | null;
  avatarName: string;
  onAvatarChange: (base64: string, name: string) => void;
}

// Preset vector robots as beautiful CSS SVG avatars
const PRESETS = [
  {
    name: 'Cyber Rover',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#00C8FF"/><stop offset="100%" stop-color="#005BFF"/></linearGradient></defs><rect width="100" height="100" fill="#0f172a"/><circle cx="50" cy="50" r="38" fill="url(#g1)" opacity="0.15"/><path d="M30 40h40v30H30z" fill="#1e293b" stroke="#00E5FF" stroke-width="3"/><rect x="42" y="25" width="16" height="15" rx="3" fill="#334155" stroke="#00E5FF" stroke-width="2"/><circle cx="42" cy="52" r="5" fill="#00E5FF" class="animate-pulse"/><circle cx="58" cy="52" r="5" fill="#00E5FF" class="animate-pulse"/><path d="M42 62h16c0 3-4 5-8 5s-8-2-8-5z" fill="#00E5FF"/><circle cx="50" cy="20" r="4" fill="#ff0077"/><path d="M50 20v5" stroke="#ff0077" stroke-width="2"/></svg>`
  },
  {
    name: 'Neo Spark',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g2" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FF0077"/><stop offset="100%" stop-color="#7000FF"/></linearGradient></defs><rect width="100" height="100" fill="#0f172a"/><circle cx="50" cy="50" r="38" fill="url(#g2)" opacity="0.15"/><polygon points="50,22 75,45 65,78 35,78 25,45" fill="#1e293b" stroke="#FF0077" stroke-width="3"/><circle cx="40" cy="50" r="6" fill="#FF0077"/><circle cx="60" cy="50" r="6" fill="#FF0077"/><line x1="42" y1="65" x2="58" y2="65" stroke="#FF0077" stroke-width="3" stroke-linecap="round"/></svg>`
  },
  {
    name: 'Cosmic Iron',
    svg: `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g3" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#00FF87"/><stop offset="100%" stop-color="#60EFFF"/></linearGradient></defs><rect width="100" height="100" fill="#0f172a"/><circle cx="50" cy="50" r="38" fill="url(#g3)" opacity="0.15"/><path d="M26 30h48v38H26zm0 38l8 12h32l8-12z" fill="#1e293b" stroke="#00FF87" stroke-width="3"/><line x1="38" y1="46" x2="62" y2="46" stroke="#00FF87" stroke-width="6" stroke-linecap="round"/><path d="M45 58h10v2H45z" fill="#00FF87"/></svg>`
  }
];

export default function AvatarUploader({
  avatarBase64,
  avatarName,
  onAvatarChange,
}: AvatarUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const processImage = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('В качестве аватара компилятора принимаются только файлы изображений (PNG, JPG, SVG, WebP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      onAvatarChange(base64, file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processImage(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processImage(e.target.files[0]);
    }
  };

  const selectPreset = (preset: typeof PRESETS[0]) => {
    // Generate valid base64 image/svg+xml source
    const base64 = `data:image/svg+xml;base64,${btoa(preset.svg)}`;
    onAvatarChange(base64, `${preset.name}.svg`);
  };

  return (
    <div id="avatar-uploader-panel" className="glass rounded-2xl p-6 shadow-xl flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-slate-800/80 border border-white/10 text-indigo-400 rounded-xl">
          <Bot className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-white">Аватар сборки</h2>
          <p className="text-xs text-slate-400">Добавьте иконку идентификации к вашей аппаратной сборке</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-center mt-2">
        {/* Graphic Canvas Dropzone */}
        <input
          id="avatar-image-input"
          type="file"
          ref={fileInputRef}
          onChange={handleFileSelect}
          accept="image/*"
          className="hidden"
        />

        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`md:col-span-1 border-2 border-dashed rounded-xl cursor-pointer transition flex flex-col items-center justify-center text-center p-4 min-h-[110px] ${
            dragOver
              ? 'border-indigo-500 bg-indigo-500/10'
              : avatarBase64
              ? 'border-slate-700 bg-slate-950/25'
              : 'border-slate-800 bg-slate-900/30 hover:border-indigo-500/50'
          }`}
        >
          {avatarBase64 ? (
            <div className="relative group w-16 h-16 pointer-events-none">
              <img
                src={avatarBase64}
                alt="Robot Avatar Preview"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain rounded-lg bg-slate-950"
              />
              <div className="absolute inset-0 bg-slate-950/70 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition duration-200">
                <RefreshCw className="w-4 h-4 text-white animate-spin" />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center">
              <Upload className="w-6 h-6 text-slate-500 mb-1" />
              <span className="text-xs font-semibold text-slate-300 block">Загрузить файл</span>
              <span className="text-[10px] text-slate-500 block mt-0.5">ресурс .catrobat</span>
            </div>
          )}
        </div>

        {/* Preset Selection Deck */}
        <div className="md:col-span-2 flex flex-col gap-2.5">
          <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block">
            ИЛИ ВЫБЕРИТЕ ГОТОВЫЙ ПРЕСЕТ
          </span>
          <div className="grid grid-cols-3 gap-2.5">
            {PRESETS.map((preset) => (
              <button
                id={`preset-${preset.name.toLowerCase().replace(' ', '-')}`}
                key={preset.name}
                onClick={() => selectPreset(preset)}
                className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border text-center transition cursor-pointer ${
                  avatarName === `${preset.name}.svg`
                    ? 'border-indigo-500 bg-indigo-500/10 text-white shadow-md shadow-indigo-600/15'
                    : 'border-white/5 bg-slate-900/40 hover:border-white/15 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div
                  className="w-8 h-8 rounded bg-slate-950 overflow-hidden border border-white/5 flex items-center justify-center"
                  dangerouslySetInnerHTML={{ __html: preset.svg }}
                />
                <span className="text-[10px] font-semibold tracking-wide truncate max-w-full">
                  {preset.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
