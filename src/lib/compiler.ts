/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  RobatCommand,
  RobatInstruction,
  CompilerLog,
  CompileResult,
  RobatDirection,
  RobatDanceStyle
} from '../types';

export function parseRobatFile(content: string, fileName: string): CompileResult {
  const logs: CompilerLog[] = [];
  const instructions: RobatInstruction[] = [];
  const lines = content.split('\n');

  const addLog = (type: CompilerLog['type'], message: string, line?: number) => {
    logs.push({
      id: Math.random().toString(36).substr(2, 9),
      type,
      message,
      line,
      timestamp: new Date().toLocaleTimeString(),
    });
  };

  addLog('info', `Initializing Robat Compiler for file: "${fileName}"`);

  // Verify file extension
  if (!fileName.endsWith('.catrobat')) {
    addLog('error', `Fatal: File extension must be '.catrobat'. Found: "${fileName.substring(fileName.lastIndexOf('.'))}"`);
    return { success: false, instructions: [], logs, bytecode: '' };
  }
  addLog('success', `File signature check passed (Extension: .catrobat).`);

  addLog('info', 'Phase 1: Tokenization starting...');

  let success = true;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();
    const lineNumber = i + 1;

    // Skip empty lines or comment lines
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('//')) {
      continue;
    }

    // Parse SAY - format: SAY "message"
    if (trimmed.startsWith('SAY')) {
      const sayRegex = /^SAY\s+"([^"]*)"\s*$/i;
      const match = trimmed.match(sayRegex);
      if (!match) {
        addLog('error', `Syntax Error: SAY command requires a string parameter wrapped in double quotes. Example: SAY "Hello World"`, lineNumber);
        success = false;
        continue;
      }
      instructions.push({
        id: `inst-${lineNumber}-${Math.random().toString(36).substr(2, 5)}`,
        type: RobatCommand.SAY,
        line: lineNumber,
        params: { text: match[1] },
        raw: trimmed,
      });
      continue;
    }

    // Parse MOVE - format: MOVE DIRECTION STEPS
    if (trimmed.startsWith('MOVE')) {
      const moveRegex = /^MOVE\s+(UP|DOWN|LEFT|RIGHT|FORWARD|BACKWARD)\s+(\d+)\s*$/i;
      const match = trimmed.match(moveRegex);
      if (!match) {
        addLog('error', `Syntax Error: MOVE command require direction (UP|DOWN|LEFT|RIGHT|FORWARD|BACKWARD) and a positive integer steps limit. Example: MOVE UP 5`, lineNumber);
        success = false;
        continue;
      }
      const direction = match[1].toLowerCase() as RobatDirection;
      const steps = parseInt(match[2], 10);
      if (steps <= 0 || steps > 100) {
        addLog('warn', `Semantic Warning: Step count ${steps} is out of typical bounds (1-100). Clamping internally.`, lineNumber);
      }
      instructions.push({
        id: `inst-${lineNumber}-${Math.random().toString(36).substr(2, 5)}`,
        type: RobatCommand.MOVE,
        line: lineNumber,
        params: { direction, steps: Math.max(1, Math.min(steps, 100)) },
        raw: trimmed,
      });
      continue;
    }

    // Parse COLOR - format: COLOR name_or_hex
    if (trimmed.startsWith('COLOR')) {
      const colorRegex = /^COLOR\s+([#a-zA-Z0-9]+)\s*$/i;
      const match = trimmed.match(colorRegex);
      if (!match) {
        addLog('error', `Syntax Error: COLOR command require valid color name or hex code. Example: COLOR red or COLOR #FF5533`, lineNumber);
        success = false;
        continue;
      }
      const color = match[1];
      instructions.push({
        id: `inst-${lineNumber}-${Math.random().toString(36).substr(2, 5)}`,
        type: RobatCommand.COLOR,
        line: lineNumber,
        params: { color },
        raw: trimmed,
      });
      continue;
    }

    // Parse BEEP - format: BEEP pitch duration
    if (trimmed.startsWith('BEEP')) {
      const beepRegex = /^BEEP\s+(\d+)\s+(\d+)\s*$/i;
      const match = trimmed.match(beepRegex);
      if (!match) {
        addLog('error', `Syntax Error: BEEP command requires pitch (Hz frequency) and duration (ms). Example: BEEP 440 200`, lineNumber);
        success = false;
        continue;
      }
      const pitch = parseInt(match[1], 10);
      const duration = parseInt(match[2], 10);
      if (pitch < 100 || pitch > 8000) {
        addLog('warn', `Semantic Warning: Audio frequency ${pitch}Hz is outside recommended safety threshold (100-8000Hz).`, lineNumber);
      }
      if (duration < 10 || duration > 5000) {
        addLog('warn', `Semantic Warning: Sound duration ${duration}ms exceeds limit (Max: 5000ms).`, lineNumber);
      }
      instructions.push({
        id: `inst-${lineNumber}-${Math.random().toString(36).substr(2, 5)}`,
        type: RobatCommand.BEEP,
        line: lineNumber,
        params: { pitch, duration },
        raw: trimmed,
      });
      continue;
    }

    // Parse SPIN - format: SPIN
    if (trimmed === 'SPIN') {
      instructions.push({
        id: `inst-${lineNumber}-${Math.random().toString(36).substr(2, 5)}`,
        type: RobatCommand.SPIN,
        line: lineNumber,
        params: {},
        raw: trimmed,
      });
      continue;
    }

    // Parse DANCE - format: DANCE STYLE
    if (trimmed.startsWith('DANCE')) {
      const danceRegex = /^DANCE\s+(WIGGLE|BOUNCE|SHAKE|WAVE)\s*$/i;
      const match = trimmed.match(danceRegex);
      if (!match) {
        addLog('error', `Syntax Error: DANCE requires a valid style attribute (WIGGLE|BOUNCE|SHAKE|WAVE). Example: DANCE WAVE`, lineNumber);
        success = false;
        continue;
      }
      const style = match[1].toLowerCase() as RobatDanceStyle;
      instructions.push({
        id: `inst-${lineNumber}-${Math.random().toString(36).substr(2, 5)}`,
        type: RobatCommand.DANCE,
        line: lineNumber,
        params: { danceStyle: style },
        raw: trimmed,
      });
      continue;
    }

    // Parse GLOW - format: GLOW ON or GLOW OFF
    if (trimmed.startsWith('GLOW')) {
      const glowRegex = /^GLOW\s+(ON|OFF)\s*$/i;
      const match = trimmed.match(glowRegex);
      if (!match) {
        addLog('error', `Syntax Error: GLOW requires state toggler (ON|OFF). Example: GLOW ON`, lineNumber);
        success = false;
        continue;
      }
      const state = match[1].toUpperCase() === 'ON';
      instructions.push({
        id: `inst-${lineNumber}-${Math.random().toString(36).substr(2, 5)}`,
        type: RobatCommand.GLOW,
        line: lineNumber,
        params: { glowState: state },
        raw: trimmed,
      });
      continue;
    }

    // Parse SPEED - format: SPEED INTENSITY
    if (trimmed.startsWith('SPEED')) {
      const speedRegex = /^SPEED\s+([1-5])\s*$/i;
      const match = trimmed.match(speedRegex);
      if (!match) {
        addLog('error', `Syntax Error: SPEED requires an integer intensity index between 1 and 5. Example: SPEED 3`, lineNumber);
        success = false;
        continue;
      }
      const intensity = parseInt(match[1], 10);
      instructions.push({
        id: `inst-${lineNumber}-${Math.random().toString(36).substr(2, 5)}`,
        type: RobatCommand.SPEED,
        line: lineNumber,
        params: { speedIntensity: intensity },
        raw: trimmed,
      });
      continue;
    }

    // Parse DELAY - format: DELAY quantity
    if (trimmed.startsWith('DELAY')) {
      const delayRegex = /^DELAY\s+(\d+)\s*$/i;
      const match = trimmed.match(delayRegex);
      if (!match) {
        addLog('error', `Syntax Error: DELAY requires period in ms. Example: DELAY 500`, lineNumber);
        success = false;
        continue;
      }
      const delayMs = parseInt(match[1], 10);
      instructions.push({
        id: `inst-${lineNumber}-${Math.random().toString(36).substr(2, 5)}`,
        type: RobatCommand.DELAY,
        line: lineNumber,
        params: { delayMs },
        raw: trimmed,
      });
      continue;
    }

    // Fallback: Code not recognized
    addLog('error', `Syntax Error: Instruction keyword or command not recognized: "${trimmed.split(' ')[0]}"`, lineNumber);
    success = false;
  }

  if (!success) {
    addLog('error', 'Compilation terminated prematurely due to syntax error(s).');
    return { success: false, instructions: [], logs, bytecode: '' };
  }

  if (instructions.length === 0) {
    addLog('warn', 'Compilation warning: Program is empty. No runnable commands found.');
  } else {
    addLog('success', `Parsed ${instructions.length} robot instructions successfully.`);
  }

  addLog('info', 'Phase 2: Code Generation starting...');

  // Generate a custom bytecode:
  // Let the header be `ROBAT` hex signatures
  // Followed by instruction opcodes! Let's invent a standard mock opcode system:
  // SAY => 0x10, MOVE => 0x20, COLOR => 0x30, BEEP => 0x40, SPIN => 0x50, DANCE => 0x60, GLOW => 0x70, SPEED => 0x80, DELAY => 0x90
  const bytecodeArray: string[] = ['52', '4F', '42', '41', '54']; // "ROBAT" signature

  // Make mock opcodes based on the instructions list
  instructions.forEach((ins) => {
    let optcode = '00';
    switch (ins.type) {
      case RobatCommand.SAY: optcode = '10'; break;
      case RobatCommand.MOVE: optcode = '20'; break;
      case RobatCommand.COLOR: optcode = '30'; break;
      case RobatCommand.BEEP: optcode = '40'; break;
      case RobatCommand.SPIN: optcode = '50'; break;
      case RobatCommand.DANCE: optcode = '60'; break;
      case RobatCommand.GLOW: optcode = '70'; break;
      case RobatCommand.SPEED: optcode = '80'; break;
      case RobatCommand.DELAY: optcode = '90'; break;
    }
    bytecodeArray.push(optcode);

    // add mock hex args representation
    if (ins.type === RobatCommand.MOVE && ins.params.steps) {
      const stepHex = ins.params.steps.toString(16).padStart(2, '0').toUpperCase();
      bytecodeArray.push(stepHex);
    } else if (ins.type === RobatCommand.BEEP && ins.params.pitch) {
      const pitchHex = ins.params.pitch.toString(16).padStart(4, '0').slice(-4).toUpperCase();
      bytecodeArray.push(pitchHex.substring(0, 2), pitchHex.substring(2));
    } else if (ins.type === RobatCommand.SPEED && ins.params.speedIntensity) {
      bytecodeArray.push(`0${ins.params.speedIntensity}`);
    } else {
      bytecodeArray.push('01');
    }
  });

  const bytecode = bytecodeArray.join(' ');
  addLog('success', `Generated signature payload: ${bytecode.substring(0, 44)}...`);
  addLog('success', `Compilation completed successfully! Ready for simulation deployment.`);

  return {
    success: true,
    instructions,
    logs,
    bytecode,
  };
}

export function generateDefaultRobatFile(): string {
  return `# Setup robot parameters first
SPEED 3
COLOR cyan
GLOW ON

# Begin robot routine
SAY "Systems operational"
BEEP 440 250
DELAY 300

MOVE RIGHT 5
SPIN
DELAY 500

MOVE DOWN 3
COLOR gold
DANCE SHAKE
BEEP 880 150

SAY "Routine accomplished!"
GLOW OFF
`;
}
