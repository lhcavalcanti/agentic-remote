import { afterAll } from 'vitest'
import { installFastTmuxGuard } from './fast-tmux-guard.js'

const directory = process.env.AGENTIC_REMOTE_FAST_WORKER_DIR
if (!directory) throw new Error('The fast project must use its isolated worker pool')
afterAll(installFastTmuxGuard({ directory, lifetimeFd: 4 }))
