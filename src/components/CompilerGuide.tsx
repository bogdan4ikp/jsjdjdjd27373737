/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Key, Github, CheckCircle2, ShieldCheck, ArrowRight, Eye, EyeOff, ExternalLink } from 'lucide-react';
import { GitHubConfig } from '../types';

interface CompilerGuideProps {
  config: GitHubConfig;
  onConfigChange: (config: GitHubConfig) => void;
}

export default function CompilerGuide({ config, onConfigChange }: CompilerGuideProps) {
  const [tokenInput, setTokenInput] = useState(config.token);
  const [repoNameInput, setRepoNameInput] = useState(config.repoName);
  const [usernameInput, setUsernameInput] = useState(config.username);
  const [showToken, setShowToken] = useState(false);
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    setTokenInput(config.token);
    setRepoNameInput(config.repoName || 'robat-deployments');
    setUsernameInput(config.username);
  }, [config]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput) {
      setErrorMessage('Требуется персональный токен доступа GitHub.');
      setTestStatus('error');
      return;
    }

    setTestStatus('testing');
    setErrorMessage('');

    try {
      // Validate Token by fetching user profile
      const response = await fetch('https://api.github.com/user', {
        headers: {
          Authorization: `token ${tokenInput}`,
          Accept: 'application/vnd.github.v3+json',
        },
      });

      if (!response.ok) {
        throw new Error('Неверный токен GitHub. Пожалуйста, проверьте разрешения или срок действия токена.');
      }

      const userData = await response.json();
      const detectedUsername = userData.login;

      const newConfig: GitHubConfig = {
        token: tokenInput,
        repoName: repoNameInput || 'robat-deployments',
        username: detectedUsername,
        isSaving: true,
      };

      onConfigChange(newConfig);
      setUsernameInput(detectedUsername);
      setTestStatus('success');

      // Persist in localStorage
      localStorage.setItem('robat_github_token', tokenInput);
      localStorage.setItem('robat_github_repo', repoNameInput || 'robat-deployments');
      localStorage.setItem('robat_github_username', detectedUsername);
    } catch (err: any) {
      setTestStatus('error');
      setErrorMessage(err.message || 'Ошибка подключения к GitHub. Проверьте интернет-соединение или статус ключа.');
    }
  };

  const handleClear = () => {
    setTokenInput('');
    setRepoNameInput('robat-deployments');
    setUsernameInput('');
    setTestStatus('idle');
    setErrorMessage('');
    
    onConfigChange({
      token: '',
      repoName: 'robat-deployments',
      username: '',
      isSaving: false,
    });

    localStorage.removeItem('robat_github_token');
    localStorage.removeItem('robat_github_repo');
    localStorage.removeItem('robat_github_username');
  };

  return (
    <div id="github-credentials-panel" className="glass rounded-2xl p-6 shadow-xl relative overflow-hidden">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2.5 bg-slate-800/80 border border-white/10 text-indigo-400 rounded-xl">
          <Github className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-white">Аутентификация GitHub</h2>
          <p className="text-xs text-slate-400">Развертывание скомпилированных сборок в вашем репозитории</p>
        </div>
      </div>

      {config.username ? (
        <div className="bg-slate-900/50 p-4 rounded-xl border border-white/5 mb-2">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <span className="text-sm font-medium text-slate-200">Подключение к GitHub активно</span>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Выполнен вход как <strong className="text-indigo-300 hover:underline"><a href={`https://github.com/${config.username}`} target="_blank" rel="noopener noreferrer">{config.username}</a></strong>. Сборки будут опубликованы в: <span className="font-mono text-slate-300 bg-slate-950 px-1 py-0.5 rounded border border-white/5">github.com/{config.username}/{config.repoName}</span>
              </p>
              <div className="mt-3 flex items-center justify-between text-[10px] text-slate-500">
                <span className="text-emerald-400 font-medium">● Проверено</span>
                <button
                  id="disconnect-github-btn"
                  onClick={handleClear}
                  className="text-xs text-rose-400 hover:text-rose-300 font-medium transition cursor-pointer"
                >
                  Отключить
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-slate-900/50 p-4 rounded-xl border border-white/5 text-xs text-slate-300 leading-relaxed">
            <div className="flex gap-2 items-center mb-1.5 font-semibold text-slate-200 text-[13px]">
              <ShieldCheck className="w-4.5 h-4.5 text-indigo-400" />
              Авторизация развертывания:
            </div>
            <ol className="list-decimal list-inside space-y-1.5 mt-2 text-slate-400">
              <li>
                Создайте{' '}
                <a
                  href="https://github.com/settings/tokens/new?description=Robat%20Compiler&scopes=repo"
                  target="_blank"
                  rel="noreferrer"
                  className="text-indigo-400 font-medium hover:underline inline-flex items-center gap-0.5"
                >
                  персональный токен доступа GitHub (PAT) <ExternalLink className="w-3 h-3 inline" />
                </a>
              </li>
              <li>Отметьте область видимости (scope) <strong className="text-slate-200 font-medium">repo</strong>.</li>
              <li>Скопируйте и вставьте сгенерированный токен <code className="bg-slate-950 px-1 py-0.5 rounded text-indigo-300 text-[10px] font-mono border border-white/5">ghp_</code> в поле ниже.</li>
            </ol>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label htmlFor="token" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Персональный токен доступа GitHub (PAT)
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Key className="h-4 w-4" />
                </div>
                <input
                   id="token"
                  type={showToken ? 'text' : 'password'}
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="Вставьте ключ сюда..."
                  className="block w-full pl-10 pr-10 py-2.5 bg-slate-950 border border-slate-800 text-slate-200 placeholder-slate-600 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-xs font-mono"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowToken(!showToken)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300"
                >
                  {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="repoName" className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Имя целевого репозитория
              </label>
              <input
                id="repoName"
                type="text"
                value={repoNameInput}
                onChange={(e) => setRepoNameInput(e.target.value)}
                placeholder="robat-deployments"
                className="block w-full px-3 py-2.5 bg-slate-950 border border-slate-800 text-slate-200 placeholder-slate-600 rounded-lg focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-xs font-mono"
              />
            </div>

            {errorMessage && (
              <div className="p-2.5 bg-rose-955/40 border border-rose-900/50 text-xs text-rose-300 rounded-lg font-mono">
                {errorMessage}
              </div>
            )}

            <button
              id="connect-github-submit-btn"
              type="submit"
              disabled={testStatus === 'testing' || !tokenInput}
              className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold py-3 px-4 rounded-xl transition-all shadow-lg shadow-indigo-600/10 active:scale-95 text-xs tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer"
            >
              {testStatus === 'testing' ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Проверка подключения...
                </>
              ) : (
                <>
                  Подключить аккаунт GitHub
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
