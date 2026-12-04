import { describe, expect, test } from 'bun:test'
import { budgeted, frozen, withWords } from './testing.ts'

describe('workflow/testing budgeted', () => {
  test('returns original answer untouched when stdout and stderr fit within budget', () => {
    const answer = { structuredContent: { stdout: 'hello', stderr: 'warn' } }
    expect(budgeted(answer, 1000)).toBe(answer)
  })

  test('omits stdout and reports exact omitted character counts when stderr fits in half budget', () => {
    const stdout = 'a'.repeat(1200)
    const stderr = 'e'.repeat(100)
    const out = budgeted({ structuredContent: { stdout, stderr } }, 1000)
    expect(out.structuredContent.stdout).toBeNull()
    expect(out.structuredContent.stderr).toBe(stderr)
    expect((out.structuredContent as Record<string, unknown>).stdout_omitted).toBe(1200)
    expect((out.structuredContent as Record<string, unknown>).stderr_omitted).toBe(0)
    expect((out.structuredContent as Record<string, unknown>).omitted_chars).toBe(1200)
    expect((out.structuredContent as Record<string, unknown>).output_complete).toBe(true)
  })

  test('omits stderr and reports exact omitted counts when stdout fits in half budget', () => {
    const stdout = 'a'.repeat(200)
    const stderr = 'e'.repeat(900)
    const out = budgeted({ structuredContent: { stdout, stderr } }, 1000)
    expect(out.structuredContent.stdout).toBe(stdout)
    expect(out.structuredContent.stderr).toBeNull()
    expect((out.structuredContent as Record<string, unknown>).stdout_omitted).toBe(0)
    expect((out.structuredContent as Record<string, unknown>).stderr_omitted).toBe(900)
    expect((out.structuredContent as Record<string, unknown>).omitted_chars).toBe(900)
  })

  test('omits both streams and sums omitted_chars when both exceed half budget', () => {
    const stdout = 'a'.repeat(600)
    const stderr = 'e'.repeat(700)
    const out = budgeted({ structuredContent: { stdout, stderr } }, 1000)
    expect(out.structuredContent.stdout).toBeNull()
    expect(out.structuredContent.stderr).toBeNull()
    expect((out.structuredContent as Record<string, unknown>).stdout_omitted).toBe(600)
    expect((out.structuredContent as Record<string, unknown>).stderr_omitted).toBe(700)
    expect((out.structuredContent as Record<string, unknown>).omitted_chars).toBe(1300)
  })

  test('withWords restores globals and rejects stray keys, frozen deep-freezes clone', async () => {
    await expect(withWords({ strayKey: 1 }, () => 42)).rejects.toThrow(/takes only the words/)
    const value = await withWords({ text: 'ok' }, () => (globalThis as Record<string, unknown>).text)
    expect(value).toBe('ok')
    expect((globalThis as Record<string, unknown>).text).toBeUndefined()
    const orig = { nested: { n: 1 } }
    const f = frozen(orig)
    expect(Object.isFrozen(f)).toBe(true)
    expect(Object.isFrozen(f.nested)).toBe(true)
  })
})
