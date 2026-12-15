import { execute, type Job } from './experiment.ts'
self.onmessage = async ({ data }: MessageEvent<Job>) => {
  try {
    self.postMessage({ experiment: await execute(data) })
  } catch (e) {
    self.postMessage({ error: String(e) })
  }
}
