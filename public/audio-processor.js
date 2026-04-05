/**
 * AudioWorkletProcessor that captures raw PCM Float32 samples
 * from the microphone and posts them to the main thread.
 * Runs at 16kHz (set on the AudioContext).
 */
class PCMProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._active = true;
    this.port.onmessage = (e) => {
      if (e.data === 'stop') this._active = false;
    };
  }

  process(inputs) {
    if (!this._active) return false;
    const input = inputs[0];
    if (input && input[0] && input[0].length > 0) {
      // Clone the buffer and transfer it to the main thread
      const samples = input[0].slice();
      this.port.postMessage(samples, [samples.buffer]);
    }
    return true;
  }
}

registerProcessor('pcm-processor', PCMProcessor);
