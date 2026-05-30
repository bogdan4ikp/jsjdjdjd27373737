/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Terminal, ShieldAlert, Cpu, Search, Trash2, ShieldAlert as AlertIcon, RefreshCw, Layers } from 'lucide-react';
import { CompilerLog } from '../types';

interface CompilerConsoleProps {
  logs: CompilerLog[];
  bytecode: string;
  onClearLogs: () => void;
}

export default function CompilerConsole({ logs, bytecode, onClearLogs }: CompilerConsoleProps) {
  const [filter, setFilter] = useState<'all' | 'error' | 'warn' | 'success'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'terminal' | 'bytecode'>('terminal');
  const consoleBottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of logs on new inputs
  useEffect(() => {
    consoleBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const filteredLogs = logs.filter((log) => {
    // Stage 1: Level matches filter
    if (filter !== 'all' && log.type !== filter) return false;

    // Stage 2: Query matches message or type
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return (
        log.message.toLowerCase().includes(query) ||
        (log.line && log.line.toString().includes(query)) ||
        log.type.toLowerCase().includes(query)
      );
    }

    return true;
  });

  return (
    <div id="compiler-console-panel" className="bg-[#121212] border border-gray-800 rounded-xl overflow-hidden shadow-2xl flex flex-col min-h-[380px] h-full">
      {/* Console Top Header Bar */}
      <div className="bg-[#1a1a1a] border-b border-gray-800 px-4 py-3 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5 mr-2">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 block"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 block"></span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 block"></span>
          </div>
          <button
            id="tab-terminal-btn"
            onClick={() => setActiveTab('terminal')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition ${
              activeTab === 'terminal'
                ? 'bg-slate-800 text-[#00E5FF]'
                : 'text-gray-400 hover:bg-slate-900/50 hover:text-gray-200'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            Терминал сборки
          </button>
          <button
            id="tab-bytecode-btn"
            onClick={() => setActiveTab('bytecode')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition ${
              activeTab === 'bytecode'
                ? 'bg-slate-800 text-[#00E5FF]'
                : 'text-gray-400 hover:bg-slate-900/50 hover:text-gray-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            Коды операций ассемблера
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            id="clear-console-btn"
            onClick={onClearLogs}
            className="p-1 px-2.5 bg-slate-900 hover:bg-slate-800 border border-gray-800 hover:border-gray-700 text-gray-400 hover:text-white rounded-lg text-xs font-semibold flex items-center gap-1 transition cursor-pointer"
            title="Очистить терминал"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
            Очистить
          </button>
        </div>
      </div>

      {activeTab === 'terminal' ? (
        <>
          {/* Filtering and Query Bar */}
          <div className="bg-[#171717] border-b border-gray-800 px-4 py-2 flex flex-col sm:flex-row items-center justify-between gap-3">
            {/* Filter buttons */}
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-gray-800 w-full sm:w-auto">
              {(['all', 'success', 'warn', 'error'] as const).map((lvl) => (
                <button
                  id={`filter-log-${lvl}-btn`}
                  key={lvl}
                  onClick={() => setFilter(lvl)}
                  className={`flex-1 sm:flex-initial px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider rounded transition cursor-pointer ${
                    filter === lvl
                      ? lvl === 'all'
                        ? 'bg-slate-800 text-white'
                        : lvl === 'success'
                        ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-900/60'
                        : lvl === 'warn'
                        ? 'bg-amber-950/80 text-amber-400 border border-amber-900/60'
                        : 'bg-[#FF0055]/15 text-[#FF0055] border border-[#FF0055]/30'
                      : 'text-gray-500 hover:text-gray-300'
                  }`}
                >
                  {lvl === 'all' ? 'все' : lvl === 'success' ? 'успех' : lvl === 'warn' ? 'предупр.' : 'ошибки'}
                </button>
              ))}
            </div>

            {/* Keyword Search Input */}
            <div className="relative w-full sm:w-48">
              <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-gray-600">
                <Search className="w-3.5 h-3.5" />
              </span>
              <input
                id="console-search-input"
                type="text"
                placeholder="Фильтровать логи..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1 bg-slate-950 border border-gray-800 focus:border-slate-700 placeholder-gray-600 rounded-lg text-xs text-gray-200 focus:outline-none focus:ring-1 focus:ring-gray-700"
              />
            </div>
          </div>

          {/* Interactive Shell Screen */}
          <div className="p-4 flex-1 overflow-y-auto font-mono text-xs leading-relaxed space-y-2 bg-[#0c0c0c] min-h-[220px]">
            {filteredLogs.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-600 py-12">
                <Terminal className="w-8 h-8 opacity-40 mb-2 animate-pulse" />
                <span>Буфер консоли пуст (нет соответствующих логов)</span>
              </div>
            ) : (
              filteredLogs.map((log) => {
                let statusColors = 'text-gray-400';
                let indicator = '🔵';

                if (log.type === 'success') {
                  statusColors = 'text-emerald-400';
                  indicator = '✅';
                } else if (log.type === 'warn') {
                  statusColors = 'text-amber-400';
                  indicator = '⚠️';
                } else if (log.type === 'error') {
                  statusColors = 'text-[#FF0055]';
                  indicator = '❌';
                }

                return (
                  <div
                    key={log.id}
                    className="flex items-start gap-2.5 border-b border-gray-900/30 pb-1 hover:bg-slate-900/30 px-1 rounded transition"
                  >
                    <span className="text-[9px] text-[#444] select-none shrink-0 pt-0.5" title="Execution timestamp">
                      [{log.timestamp}]
                    </span>
                    <span className="shrink-0 select-none text-[10px]">{indicator}</span>
                    <div className="flex-1">
                      {log.line && (
                        <span className="text-gray-500 font-semibold mr-1.5 select-none" title={`Occurred on line ${log.line}`}>
                          [L{log.line}]
                        </span>
                      )}
                      <span className={`${statusColors} break-words`}>{log.message}</span>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={consoleBottomRef} />
          </div>
        </>
      ) : (
        /* Bytecode Assembly tab */
        <div className="p-5 flex-1 flex flex-col gap-3 bg-[#0d0d0d] font-mono">
          <div className="flex items-center gap-2 justify-between">
            <span className="text-xs text-gray-400 flex items-center gap-1.5 select-none md:mr-1">
              <Layers className="w-3.5 h-3.5 text-[#00E5FF]" /> 16-ричная карта памяти скомпилированного ПЗУ:
            </span>
            {bytecode ? (
              <span className="px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-900 text-[10px] uppercase font-bold animate-pulse">
                Сборка: Успех
              </span>
            ) : (
              <span className="px-1.5 py-0.5 rounded bg-rose-955 text-rose-400 border border-rose-900 text-[10px] uppercase font-bold">
                Исходный код не скомпилирован
              </span>
            )}
          </div>

          <div className="bg-slate-955 border border-gray-800 rounded-lg p-4 flex-1 min-h-[180px] overflow-y-auto">
            {bytecode ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <div className="text-[10px] text-gray-500 uppercase font-bold tracking-wider mb-2 select-none border-b border-gray-900 pb-1">
                    Поток 16-ричных байтов полезной нагрузки
                  </div>
                  <div className="text-sm font-semibold text-[#00E5FF] word-break break-all font-mono tracking-wider leading-relaxed">
                    {bytecode}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-gray-500 uppercase font-bold tracking-wider mb-2 select-none border-b border-gray-900 pb-1">
                    Информация о скомпилированных заголовках
                  </div>
                  <table className="w-full text-[10px] text-gray-400 font-mono">
                    <tbody>
                      <tr className="border-b border-gray-900">
                        <td className="py-1 text-gray-600">Магическое число</td>
                        <td className="py-1 font-semibold text-white">0x52 0x4F 0x42 0x41 0x54 ("ROBAT")</td>
                      </tr>
                      <tr className="border-b border-gray-900">
                        <td className="py-1 text-gray-600">Архитектура</td>
                        <td className="py-1">Виртуальный контроллер встроенного процессора Robat</td>
                      </tr>
                      <tr className="border-b border-gray-900">
                        <td className="py-1 text-gray-600">Коды операций</td>
                        <td className="py-1">SAY:10h, MOVE:20h, COLOR:30h, BEEP:440, SPIN:50h, DANCE:60h, GLOW:70h, SPEED:80h, DELAY:90h</td>
                      </tr>
                      <tr>
                        <td className="py-1 text-gray-600">Размер полезной нагрузки</td>
                        <td className="py-1 text-[#00E5FF] font-semibold">{bytecode.split(' ').length} Байт</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-gray-600 text-center py-8">
                <Cpu className="w-8 h-8 opacity-40 mb-2" />
                <span>Консоль байткода пуста. Загрузите корректный файл .catrobat и запустите компиляцию.</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
