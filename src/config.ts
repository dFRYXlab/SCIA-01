/**
 * SCIA-01: Configuration Manager
 */

import dotenv from 'dotenv';
import type { AgentConfig, AgentExecutionMode } from './types.js';

// Load .env if present
dotenv.config();

export class ConfigError extends Error {
  constructor(message: string) {
    super(`[SCIA-01 Config Error] ${message}`);
    this.name = 'ConfigError';
  }
}

export function loadAgentConfig(overrides?: Partial<AgentConfig>): AgentConfig {
  const modeRaw = overrides?.mode ?? process.env.SCIA_AGENT_MODE ?? 'deterministic';
  const allowedModes: AgentExecutionMode[] = ['deterministic', 'mock', 'vertex-gemini', 'gemma'];

  if (!allowedModes.includes(modeRaw as AgentExecutionMode)) {
    throw new ConfigError(
      `Invalid SCIA_AGENT_MODE '${modeRaw}'. Allowed modes: ${allowedModes.join(', ')}`,
    );
  }

  const mode = modeRaw as AgentExecutionMode;
  const geminiApiKey = overrides?.geminiApiKey ?? process.env.GEMINI_API_KEY;
  const vertexProjectId = overrides?.vertexProjectId ?? process.env.VERTEX_PROJECT_ID;
  const vertexLocation = overrides?.vertexLocation ?? process.env.VERTEX_LOCATION ?? 'us-central1';
  const geminiModel = overrides?.geminiModel ?? process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';
  const gemmaEndpoint = overrides?.gemmaEndpoint ?? process.env.GEMMA_ENDPOINT;

  const rawPort = overrides?.port ?? process.env.PORT ?? 3001;
  const port = Number(rawPort);
  if (isNaN(port) || port < 1 || port > 65535) {
    throw new ConfigError(`Invalid PORT '${rawPort}'. Must be a number between 1 and 65535.`);
  }

  const rawLogLevel = overrides?.logLevel ?? process.env.LOG_LEVEL ?? 'info';
  const allowedLogLevels = ['debug', 'info', 'warn', 'error'] as const;
  if (!allowedLogLevels.includes(rawLogLevel as any)) {
    throw new ConfigError(`Invalid LOG_LEVEL '${rawLogLevel}'. Must be one of: ${allowedLogLevels.join(', ')}`);
  }
  const logLevel = rawLogLevel as 'debug' | 'info' | 'warn' | 'error';

  // Validation: If an external cloud provider mode is explicitly configured, verify required credentials
  if (mode === 'vertex-gemini' && !vertexProjectId && !geminiApiKey) {
    throw new ConfigError(
      'Mode is set to "vertex-gemini", but neither VERTEX_PROJECT_ID nor GEMINI_API_KEY was supplied.',
    );
  }

  if (mode === 'gemma' && !gemmaEndpoint) {
    throw new ConfigError('Mode is set to "gemma", but GEMMA_ENDPOINT was not supplied.');
  }

  return {
    mode,
    geminiApiKey,
    vertexProjectId,
    vertexLocation,
    geminiModel,
    gemmaEndpoint,
    port,
    logLevel,
  };
}
