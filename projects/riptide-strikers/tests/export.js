import { browserRun, save } from './harness.js'
import { execFileSync } from 'node:child_process'
import { stat, readFile, mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'

const dir = process.env.RIPTIDE_EXPORT_DIR || (await mkdtemp(join(tmpdir(), 'tide-goals-')))
try {
  await browserRun(async (p, info) => {
    const report = { ...info, tasks: [], files: [] }
    const pass = (label) => {
      report.tasks.push(label)
      console.log('PASS', label)
    }
    const press = (key) => p.keyboard.press(key)
    const saveClip = async (name, mode) => {
      const wait = p.waitForEvent('download', { timeout: 15000 })
      await press('v')
      const dl = await wait
      const path = join(dir, name)
      await dl.saveAs(path)
      const bytes = (await stat(path)).size
      const result = { mode, bytes }
      assert.ok(bytes > 8000)
      if (mode === 'still') {
        const header = await readFile(path)
        assert.equal(header.readUInt32BE(0), 0x89504e47)
        assert.equal(header.readUInt32BE(16), 1280)
        assert.equal(header.readUInt32BE(20), 720)
      } else {
        const probe = JSON.parse(
          execFileSync('ffprobe', [
            '-v',
            'error',
            '-count_frames',
            '-show_entries',
            'stream=codec_name,codec_type,width,height,nb_read_frames:format=duration',
            '-of',
            'json',
            path
          ])
        )
        result.streams = probe.streams
        result.duration = Number(probe.format.duration)
        const video = probe.streams.find((s) => s.codec_type === 'video')
        assert.ok(result.duration > 1.9 && result.duration < 7)
        assert.equal(video.width, 1280)
        assert.equal(video.height, 720)
        assert.ok(+video.nb_read_frames > 40)
        const hasAudio = probe.streams.some((s) => s.codec_type === 'audio')
        assert.equal(hasAudio, mode === 'sound')
        if (hasAudio) {
          const pcm = execFileSync('ffmpeg', [
            '-v',
            'error',
            '-i',
            path,
            '-vn',
            '-ac',
            '1',
            '-ar',
            '24000',
            '-f',
            's16le',
            '-'
          ])
          let peak = 0,
            sum = 0
          for (let i = 0; i < pcm.length; i += 2) {
            const sample = pcm.readInt16LE(i) / 32768
            peak = Math.max(peak, Math.abs(sample))
            sum += sample * sample
          }
          result.peak = peak
          result.rms = Math.sqrt((2 * sum) / pcm.length)
          assert.ok(result.rms > 0.003 && peak < 1)
        }
      }
      report.files.push(result)
    }
    await p.evaluate(() => gameTest.freeze(true))
    await press('Enter')
    await p.waitForFunction(() => gameTest.game)
    await p.evaluate(() => {
      const h = gameTest
      h.reset(7, 1)
      h.advance(
        211,
        (g, i) => ({ x: 0, y: 0, lob: true, aim: -1, shoot: i < 87, release: i === 87 }),
        2
      )
    })
    const state = () =>
      p.evaluate(() => {
        const g = gameTest.game
        return [g.score, g.time, g.wait, g.ball.x, g.ball.y, g.phase]
      })
    const before = await state()
    assert.equal(before.at(-1), 'goal')
    await press('r')
    await press('v')
    await p.waitForTimeout(300)
    assert.ok(await p.locator('#review.exporting').count())
    await press('v')
    assert.equal(await p.locator('#review.exporting').count(), 0)
    pass('Recording cancels without closing the replay')
    await saveClip('Sunset-Goal.webm', 'sound')
    pass('Exported goal decodes at 1280 by 720 with non-silent, unclipped audio')
    await press('m')
    await press('c')
    await press('s')
    await press('s')
    await saveClip('Silent-Chase.webm', 'muted')
    pass('Chase camera at 1x, muted export has only a video track')
    await press('Escape')
    assert.deepEqual(await state(), before)
    await p.evaluate(() =>
      Object.defineProperty(window, 'MediaRecorder', { value: undefined, configurable: true })
    )
    await press('r')
    await p.evaluate(() => gameTest.film.seek(1.32))
    assert.equal(await p.locator('[data-review=save]').textContent(), 'Save frame')
    await saveClip('Still.png', 'still')
    await press('Escape')
    assert.deepEqual(await state(), before)
    pass('PNG fallback without MediaRecorder and unchanged live match state')
    await save('export', report)
  })
} finally {
  if (!process.env.RIPTIDE_EXPORT_DIR) await rm(dir, { recursive: true, force: true })
}
