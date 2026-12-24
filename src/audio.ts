class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
  private isPlaying = false;
  private smoothEnergy = 0;

  public toggle(): boolean {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.82;
      this.freqData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      // Deep-space harmonic drone with gentle rhythmic LFO filter sweep
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 280;
      filter.Q.value = 2.4;
      filter.connect(this.masterGain);

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 0.42; // slow cinematic breathing pulse
      lfoGain.gain.value = 150;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      const freqs = [55, 82.41, 110.25, 164.81];
      freqs.forEach((f, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        osc.type = idx % 2 === 1 ? 'triangle' : 'sine';
        osc.frequency.value = f;
        osc.connect(filter);
        osc.start();
      });
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    this.isPlaying = !this.isPlaying;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.isPlaying ? 0.1 : 0.0,
        this.ctx.currentTime,
        0.25
      );
    }
    this.playChime(this.isPlaying ? 660 : 420);
    return this.isPlaying;
  }

  /** Returns normalized real-time audio energy (0..1) for WebGL reactivity */
  public getEnergy(): number {
    if (!this.isPlaying || !this.analyser || !this.freqData) {
      this.smoothEnergy *= 0.9;
      return this.smoothEnergy;
    }
    this.analyser.getByteFrequencyData(this.freqData);
    let sum = 0;
    const bins = Math.min(20, this.freqData.length);
    for (let i = 0; i < bins; i++) sum += this.freqData[i];
    const normalized = Math.min(1, (sum / (bins * 255)) * 2.2);
    this.smoothEnergy += (normalized - this.smoothEnergy) * 0.2;
    return this.smoothEnergy;
  }

  public playChime(freq = 540) {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.35, now + 0.09);

    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.analyser ?? this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }
}

export const audioEngine = new AmbientAudioEngine();
