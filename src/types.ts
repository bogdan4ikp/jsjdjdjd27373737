/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum RobatCommand {
  SAY = 'SAY',
  MOVE = 'MOVE',
  COLOR = 'COLOR',
  BEEP = 'BEEP',
  SPIN = 'SPIN',
  DANCE = 'DANCE',
  GLOW = 'GLOW',
  SPEED = 'SPEED',
  DELAY = 'DELAY',
}

export type RobatDirection = 'up' | 'down' | 'left' | 'right' | 'forward' | 'backward';
export type RobatDanceStyle = 'wiggle' | 'bounce' | 'shake' | 'wave';

export interface RobatInstruction {
  id: string;
  type: RobatCommand;
  line: number;
  params: {
    text?: string;
    direction?: RobatDirection;
    steps?: number;
    color?: string;
    pitch?: number;
    duration?: number;
    danceStyle?: RobatDanceStyle;
    glowState?: boolean;
    speedIntensity?: number;
    delayMs?: number;
  };
  raw: string;
}

export interface CompilerLog {
  id: string;
  type: 'info' | 'success' | 'warn' | 'error';
  message: string;
  line?: number;
  timestamp: string;
}

export interface UploadState {
  fileName: string;
  fileContent: string;
  avatarBase64: string | null;
  avatarName: string;
  version: string;
}

export interface GitHubConfig {
  token: string;
  repoName: string;
  username: string;
  isSaving: boolean;
}

export interface CompileResult {
  success: boolean;
  instructions: RobatInstruction[];
  logs: CompilerLog[];
  bytecode: string;
}
