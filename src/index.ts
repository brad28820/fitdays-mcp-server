#!/usr/bin/env node
import type { Region } from 'fitdays-api'

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { FitDaysClient } from 'fitdays-api'

import { FitDaysSession } from './fitdays.js'
import { startHttpServer } from './http.js'
import { buildServer } from './server.js'
import { SessionStore } from './session-store.js'

const main = async (): Promise<void> => {
  const email = process.env.FITDAYS_EMAIL
  const password = process.env.FITDAYS_PASSWORD
  const region = (process.env.FITDAYS_REGION ?? 'us') as Region

  if (!email || !password) {
    console.error('FITDAYS_EMAIL and FITDAYS_PASSWORD must be set in the environment.')
    process.exit(1)
  }

  const store = new SessionStore(process.env.FITDAYS_SESSION_FILE || undefined)
  const createClient = (): FitDaysClient => new FitDaysClient({
    onSessionChange: (nextSession) => {
      void store.save(nextSession)
    },
    region,
  })
  const session = new FitDaysSession(email, password, createClient, store)
  const useHttp = Boolean(process.env.PORT) || process.env.MCP_TRANSPORT === 'http'

  if (useHttp) {
    await startHttpServer(session, password)
    return
  }

  const server = buildServer(session)
  const transport = new StdioServerTransport()
  await server.connect(transport)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
