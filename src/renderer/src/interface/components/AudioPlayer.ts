/**
 * Collects MP3 chunks from the WebSocket and plays them
 * using the Web Audio API after the full response is received.
 */
export default class AudioPlayer {
  private readonly audioContext: AudioContext

  constructor() {
    this.audioContext = new AudioContext()
  }

  async play(chunks: ArrayBuffer[]): Promise<void> {
    if (!chunks.length) return
    try {
      const totalLength = chunks.reduce((sum, c) => sum + c.byteLength, 0)
      const combined = new Uint8Array(totalLength)
      let offset = 0
      for (const chunk of chunks) {
        combined.set(new Uint8Array(chunk), offset)
        offset += chunk.byteLength
      }

      const audioBuffer = await this.audioContext.decodeAudioData(combined.buffer)
      const source = this.audioContext.createBufferSource()
      source.buffer = audioBuffer
      source.connect(this.audioContext.destination)
      source.start()
    } catch (err) {
      console.error('Audio playback failed:', err)
    }
  }

  destroy(): void {
    this.audioContext.close()
  }
}
