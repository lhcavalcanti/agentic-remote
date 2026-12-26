import type { Locator, Page } from '@playwright/test'

/**
 * Waits until no transition or animation on the page is still moving
 * anything, so a size or position read next is the final one.
 *
 * Under reduced motion the app gives every element, and every property of
 * it, a 0.01 ms transition (index.css). A transition only advances when the
 * browser draws a frame, so a box read in the same frame as a zoom or a
 * resize still has its old size: a drawing at 200% measured 175% (#1120).
 */
export async function settledLayout(page: Page) {
  await page.evaluate(async () => {
    // Reading the animations brings the styles up to date first, which starts
    // the transitions a change just made.
    const moving = () => document.getAnimations().filter((animation) =>
      animation.playState === 'running' && animation.effect?.getComputedTiming().endTime !== Infinity)
    for (let running = moving(); running.length; running = moving()) {
      await Promise.allSettled(running.map((animation) => animation.finished))
    }
  })
}

/** An element's box once nothing on the page is moving it any more. */
export async function settledBox(locator: Locator) {
  await settledLayout(locator.page())
  return (await locator.boundingBox())!
}
