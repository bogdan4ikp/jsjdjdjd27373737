/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Tag, AlertCircle, ArrowUp } from 'lucide-react';

interface VersionSelectorProps {
  version: string;
  onVersionChange: (version: string) => void;
}

export default function VersionSelector({ version, onVersionChange }: VersionSelectorProps) {
  const [errorText, setErrorText] = useState('');

  const validateSemVer = (val: string) => {
    // Basic SemVer regex: matches v?X.Y.Z
    const semVerRegex = /^v?\d+\.\d+\.\d+(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$/;
    if (!semVerRegex.test(val)) {
      setErrorText('Неверный SemVer. Формат должен быть major.minor.patch (например, 1.2.0 или v1.0.0).');
    } else {
      setErrorText('');
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    onVersionChange(val);
    validateSemVer(val);
  };

  const bumpVersion = (type: 'patch' | 'minor' | 'major') => {
    setErrorText('');
    // Strip leading 'v' if present for parsing
    const hasVPrefix = version.toLowerCase().startsWith('v');
    const cleanVer = hasVPrefix ? version.slice(1) : version;
    
    const parts = cleanVer.split('.');
    let major = parseInt(parts[0] || '0', 10);
    let minor = parseInt(parts[1] || '0', 10);
    let patch = parseInt(parts[2] || '0', 10);

    if (isNaN(major)) major = 0;
    if (isNaN(minor)) minor = 0;
    if (isNaN(patch)) patch = 0;

    switch (type) {
      case 'major':
        major += 1;
        minor = 0;
        patch = 0;
        break;
      case 'minor':
        minor += 1;
        patch = 0;
        break;
      case 'patch':
        patch += 1;
        break;
    }

    const nextVer = `${hasVPrefix ? 'v' : ''}${major}.${minor}.${patch}`;
    onVersionChange(nextVer);
  };

  return (
    <div id="version-selector-panel" className="glass rounded-2xl p-6 shadow-xl flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <div className="p-2.5 bg-slate-800/80 border border-white/10 text-indigo-400 rounded-xl">
          <Tag className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-white">Версия сборки</h2>
          <p className="text-xs text-slate-400">Идентификация релизов по стандартам семантического версионирования</p>
        </div>
      </div>

      <div className="flex flex-col gap-3 mt-1">
        <div>
          <label htmlFor="version-input" className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">
            ВЫБОР ВЕРСИИ СБОРКИ
          </label>
          <div className="relative">
            <input
              id="version-input"
              type="text"
              value={version}
              onChange={handleInputChange}
              placeholder="1.0.0"
              className="block w-full px-3 py-2.5 bg-slate-950 border border-slate-800 text-slate-200 placeholder-slate-600 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-xs font-mono"
            />
          </div>
        </div>

        {errorText && (
          <div className="p-2.5 bg-rose-955/30 border border-rose-900/40 text-[11px] text-rose-300 rounded-lg font-mono flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{errorText}</span>
          </div>
        )}

        <div className="flex flex-col gap-2 mt-1">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
            Быстрое увеличение версии
          </span>
          <div className="grid grid-cols-3 gap-2">
            <button
              id="bump-patch-btn"
              onClick={() => bumpVersion('patch')}
              className="flex items-center justify-center gap-1 px-2.5 py-2 bg-slate-900/40 hover:bg-slate-800/80 border border-white/5 hover:border-white/10 rounded-xl text-[11px] text-slate-300 hover:text-white font-medium transition cursor-pointer"
            >
              <ArrowUp className="w-3 h-3 text-indigo-400" />
              Патч (+1)
            </button>
            <button
              id="bump-minor-btn"
              onClick={() => bumpVersion('minor')}
              className="flex items-center justify-center gap-1 px-2.5 py-2 bg-slate-900/40 hover:bg-slate-800/80 border border-white/5 hover:border-white/10 rounded-xl text-[11px] text-slate-300 hover:text-white font-medium transition cursor-pointer"
            >
              <ArrowUp className="w-3 h-3 text-indigo-400" />
              Минор (+1)
            </button>
            <button
              id="bump-major-btn"
              onClick={() => bumpVersion('major')}
              className="flex items-center justify-center gap-1 px-2.5 py-2 bg-slate-900/40 hover:bg-slate-800/80 border border-white/5 hover:border-white/10 rounded-xl text-[11px] text-slate-300 hover:text-white font-medium transition cursor-pointer"
            >
              <ArrowUp className="w-3 h-3 text-indigo-400" />
              Мажор (+1)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
