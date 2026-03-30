/**
 * Shared arg parsing + .env loading for examples
 *
 * Reads OPENCLAW_GATEWAY_TOKEN from examples/.env or --token CLI arg.
 * Usage: import { loadArgs } from './common.js'
 */

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function parseArgs(): Record<string, string> {
  const args: Record<string, string> = {}
  const argv = process.argv.slice(2)
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith('--') && i + 1 < argv.length) {
      args[argv[i].slice(2)] = argv[++i]
    }
  }
  return args
}

function loadEnvFile(): Record<string, string> {
  const envPath = path.join(__dirname, '.env')
  const env: Record<string, string> = {}
  try {
    const lines = fs.readFileSync(envPath, 'utf8').split('\n')
    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const eq = trimmed.indexOf('=')
      if (eq > 0) {
        env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim()
      }
    }
  } catch {
    // .env file optional
  }
  return env
}

export function loadArgs(): Record<string, string> {
  const cliArgs = parseArgs()
  const env = loadEnvFile()

  const token = cliArgs.token ?? env.OPENCLAW_GATEWAY_TOKEN ?? process.env.OPENCLAW_GATEWAY_TOKEN
  const url = cliArgs.url ?? env.OPENCLAW_GATEWAY_URL ?? process.env.OPENCLAW_GATEWAY_URL

  if (!token) {
    console.error('Error: --token is required (or set OPENCLAW_GATEWAY_TOKEN in examples/.env)')
    process.exit(1)
  }

  return { token, url: url ?? 'ws://127.0.0.1:18789' }
}
