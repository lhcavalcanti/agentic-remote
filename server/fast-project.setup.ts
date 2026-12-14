import { afterAll } from 'vitest'
import { installFastTmuxGuard } from './fast-tmux-guard.js'

afterAll(installFastTmuxGuard())
