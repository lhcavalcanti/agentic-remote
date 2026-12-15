import { aroundAll } from 'vitest'
import { installFastTmuxWorker } from './fast-tmux-guard.js'

const reportRefusal = installFastTmuxWorker()
aroundAll(async (runSuite) => {
  try {
    await runSuite()
  } finally {
    reportRefusal()
  }
})
