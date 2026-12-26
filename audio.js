/* anime.radio Web Audio Hybrid Engine: Expressive ACG Synth + Local File Player + Live Streams */
window.MoeAudioEngine = (function () {
  function midiToFreq(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  class MoeAudioEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.compressor = null;
      this.eqLow = null;
      this.eqMid = null;
      this.eqHigh = null;
      this.eqValues = { low: 0, mid: 0, high: 0 };
      this.analyser = null;
      this.reverbSend = null;
      this.reverbNode = null;
      this.noiseBuffer = null;

      this.htmlAudio = new Audio();
      this.htmlAudio.preload = "metadata";
      this.htmlAudio.crossOrigin = "anonymous";
      this.htmlAudio.playsInline = true;
      this.htmlAudio.setAttribute("playsinline", "");
      this.htmlAudio.setAttribute("webkit-playsinline", "");
      this.mediaSource = null;

      // Dedicated CORS-free Audio element for live internet radio streams
      // (Icecast/Shoutcast servers often omit Access-Control-Allow-Origin headers)
      this.streamAudio = new Audio();
      this.streamAudio.preload = "none";
      this.streamAudio.playsInline = true;
      this.streamAudio.setAttribute("playsinline", "");
      this.streamAudio.setAttribute("webkit-playsinline", "");
      this.streamCandidates = [];
      this.streamCandidateIdx = 0;

      this.currentTrack = null;
      this.mode = "synth"; // 'synth' | 'file' | 'stream'
      this.isPlaying = false;
      this.volume = 0.72;
      this.muted = false;

      // Synth clock state
      this.elapsed = 0;
      this.lastTickPerf = 0;
      this.stepIndex = 0;
      this.nextNoteTime = 0;
      this.schedulerTimer = null;
      this.rafTimer = null;

      this.onTimeUpdate = null;
      this.onEnded = null;
      this.onStreamStatus = null;

      this.streamAudio.addEventListener("waiting", () => {
        if (this.mode === "stream" && this.onStreamStatus) this.onStreamStatus("buffering");
      });
      this.streamAudio.addEventListener("playing", () => {
        if (this.mode === "stream") {
          this.isPlaying = true;
          if (this.onStreamStatus) this.onStreamStatus("playing");
        }
      });
      this.streamAudio.addEventListener("pause", () => {
        if (this.mode === "stream") {
          this.isPlaying = false;
          if (this.onStreamStatus) this.onStreamStatus("paused");
        }
      });
      this.streamAudio.addEventListener("error", () => {
        if (this.mode !== "stream") return;
        // Automatically step down to the next highest-quality compatible stream URL
        if (this.streamCandidateIdx + 1 < this.streamCandidates.length) {
          this.streamCandidateIdx++;
          this.streamAudio.src = this.streamCandidates[this.streamCandidateIdx];
          this.streamAudio.volume = this.muted ? 0 : this.volume;
          this.streamAudio.play().catch((err) => {
            if (err && err.name === "NotAllowedError" && this.onStreamStatus) {
              this.isPlaying = false;
              this.onStreamStatus("autoplay-blocked");
            }
          });
          return;
        }
        this.isPlaying = false;
        if (this.onStreamStatus) this.onStreamStatus("error");
      });
      this.streamAudio.addEventListener("timeupdate", () => {
        if (this.mode === "stream" && this.onTimeUpdate) {
          this.onTimeUpdate(this.streamAudio.currentTime || 0, this.getDuration());
        }
      });

      this.htmlAudio.addEventListener("timeupdate", () => {
        if (this.mode === "file" && this.onTimeUpdate) {
          this.onTimeUpdate(this.htmlAudio.currentTime || 0, this.getDuration());
        }
      });
      this.htmlAudio.addEventListener("loadedmetadata", () => {
        if (this.mode === "file" && this.onTimeUpdate) {
          this.onTimeUpdate(this.htmlAudio.currentTime || 0, this.getDuration());
        }
      });
      this.htmlAudio.addEventListener("ended", () => {
        if (this.mode === "file") {
          this.isPlaying = false;
          if (this.onEnded) this.onEnded();
        }
      });
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -16;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 3.5;
        this.compressor.attack.value = 0.006;
        this.compressor.release.value = 0.16;

        this.eqLow = this.ctx.createBiquadFilter();
        this.eqLow.type = "lowshelf";
        this.eqLow.frequency.value = 120;
        this.eqLow.gain.value = this.eqValues.low;

        this.eqMid = this.ctx.createBiquadFilter();
        this.eqMid.type = "peaking";
        this.eqMid.frequency.value = 1000;
        this.eqMid.Q.value = 1.0;
        this.eqMid.gain.value = this.eqValues.mid;

        this.eqHigh = this.ctx.createBiquadFilter();
        this.eqHigh.type = "highshelf";
        this.eqHigh.frequency.value = 7500;
        this.eqHigh.gain.value = this.eqValues.high;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume;

        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 64;
        this.analyser.smoothingTimeConstant = 0.82;

        // Warm procedural studio reverb impulse response
        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = this.createImpulse(2.1, 2.6);
        this.reverbSend = this.ctx.createGain();
        this.reverbSend.gain.value = 0.38;

        this.reverbSend.connect(this.reverbNode);
        this.reverbNode.connect(this.compressor);

        this.compressor.connect(this.eqLow);
        this.eqLow.connect(this.eqMid);
        this.eqMid.connect(this.eqHigh);
        this.eqHigh.connect(this.masterGain);
        this.masterGain.connect(this.analyser);
        this.analyser.connect(this.ctx.destination);

        // White noise buffer for soft percussion
        const len = Math.floor(this.ctx.sampleRate * 0.5);
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    createImpulse(duration, decay) {
      const rate = this.ctx.sampleRate;
      const length = Math.floor(rate * duration);
      const impulse = this.ctx.createBuffer(2, length, rate);
      for (let ch = 0; ch < 2; ch++) {
        const channel = impulse.getChannelData(ch);
        for (let i = 0; i < length; i++) {
          const env = Math.pow(1 - i / length, decay);
          channel[i] = (Math.random() * 2 - 1) * env * 0.55;
        }
      }
      return impulse;
    }

    connectHtmlAudioToAnalyser() {
      if (this.mediaSource || !this.ctx) return;
      try {
        this.mediaSource = this.ctx.createMediaElementSource(this.htmlAudio);
        this.mediaSource.connect(this.masterGain);
      } catch (_) {
        // Fallback if already bound
      }
    }

    getDuration() {
      if (this.mode === "stream") {
        const d = this.streamAudio.duration;
        return Number.isFinite(d) && d > 0 ? d : Infinity;
      }
      if (this.mode === "file") {
        const d = this.htmlAudio.duration;
        return Number.isFinite(d) && d > 0 ? d : this.currentTrack?.duration || 0;
      }
      return this.currentTrack?.duration || 120;
    }

    getCurrentTime() {
      if (this.mode === "stream") return this.streamAudio.currentTime || 0;
      if (this.mode === "file") {
        return this.htmlAudio.currentTime || 0;
      }
      return this.elapsed;
    }

    loadTrack(track, autoPlay = false) {
      this.stopTimers();
      this.htmlAudio.pause();
      this.streamAudio.pause();
      this.streamAudio.removeAttribute("src");
      this.streamAudio.load();

      this.currentTrack = track;
      this.elapsed = 0;
      this.stepIndex = 0;

      if (track && (track.streamUrl || (Array.isArray(track.streamUrls) && track.streamUrls.length))) {
        this.mode = "stream";
        const rawList = Array.isArray(track.streamUrls) && track.streamUrls.length
          ? track.streamUrls
          : [track.streamUrl];
        // Skip Opus/Ogg URLs upfront when browser canPlayType reports unsupported (e.g. iPadOS/Safari)
        const canOpus = Boolean(this.streamAudio.canPlayType('audio/ogg; codecs="opus"'));
        const canOgg = Boolean(this.streamAudio.canPlayType('audio/ogg; codecs="vorbis"'));
        const compatible = rawList.filter((u) => {
          const low = String(u || "").toLowerCase();
          if (low.includes("opus") && !canOpus) return false;
          if (/\.ogg(\?|$)|\/ogg(\?|$)/.test(low) && !canOgg) return false;
          if (/listen\.moe\/(kpop\/)?stream(\?|$)/.test(low) && !canOgg) return false;
          return true;
        });
        this.streamCandidates = compatible.length ? compatible : rawList;
        this.streamCandidateIdx = 0;
        this.streamAudio.src = this.streamCandidates[0];
        this.streamAudio.volume = this.muted ? 0 : this.volume;
      } else if (track && track.fileUrl) {
        this.mode = "file";
        this.htmlAudio.src = track.fileUrl;
        this.htmlAudio.currentTime = 0;
        this.htmlAudio.volume = this.muted ? 0 : this.volume;
      } else {
        this.mode = "synth";
        if (this.reverbSend && track?.score?.reverb !== undefined && this.ctx) {
          this.reverbSend.gain.setTargetAtTime(track.score.reverb, this.ctx.currentTime, 0.08);
        }
      }

      if (this.onTimeUpdate) {
        this.onTimeUpdate(0, this.getDuration());
      }

      if (autoPlay) {
        return this.play();
      } else {
        this.isPlaying = false;
        return Promise.resolve();
      }
    }

    play() {
      if (!this.currentTrack) return Promise.resolve();

      if (this.mode === "stream") {
        this.isPlaying = true;
        this.streamAudio.volume = this.muted ? 0 : this.volume;
        if (this.onStreamStatus) this.onStreamStatus("buffering");
        return this.streamAudio.play().catch((err) => {
          this.isPlaying = false;
          if (this.onStreamStatus) {
            this.onStreamStatus(
              err && err.name === "NotAllowedError" ? "autoplay-blocked" : "error"
            );
          }
        });
      }

      const ctx = this.ensureContext();
      this.isPlaying = true;

      if (this.mode === "file") {
        this.connectHtmlAudioToAnalyser();
        this.htmlAudio.volume = this.mediaSource ? 1 : this.muted ? 0 : this.volume;
        return this.htmlAudio.play().catch(() => {
          this.isPlaying = false;
        });
      }

      if (ctx) {
        if (this.reverbSend && this.currentTrack?.score?.reverb !== undefined) {
          this.reverbSend.gain.setTargetAtTime(
            this.currentTrack.score.reverb,
            ctx.currentTime,
            0.05
          );
        }
        const bpm = this.currentTrack?.score?.bpm || 96;
        const stepDur = 60 / bpm / 2; // eighth note
        this.stepIndex = Math.floor(this.elapsed / stepDur);
        this.nextNoteTime = ctx.currentTime + 0.05;
      }

      this.lastTickPerf = performance.now();
      this.startTimers();
      return Promise.resolve();
    }

    pause() {
      this.isPlaying = false;
      this.stopTimers();
      if (this.mode === "file") {
        this.htmlAudio.pause();
      } else if (this.mode === "stream") {
        this.streamAudio.pause();
      }
    }

    toggle() {
      if (this.isPlaying) {
        this.pause();
        return false;
      } else {
        this.play();
        return true;
      }
    }

    seek(seconds) {
      if (this.mode === "stream") return;
      const dur = this.getDuration();
      const clamped = Math.max(0, Math.min(dur, seconds));
      if (this.mode === "file") {
        this.htmlAudio.currentTime = clamped;
      } else {
        this.elapsed = clamped;
        const bpm = this.currentTrack?.score?.bpm || 96;
        const stepDur = 60 / bpm / 2;
        this.stepIndex = Math.floor(clamped / stepDur);
        if (this.ctx) {
          this.nextNoteTime = this.ctx.currentTime + 0.04;
        }
      }
      if (this.onTimeUpdate) {
        this.onTimeUpdate(clamped, dur);
      }
    }

    setVolume(vol) {
      this.volume = Math.max(0, Math.min(1, vol));
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(
          this.muted ? 0 : this.volume,
          this.ctx.currentTime,
          0.03
        );
      }
      this.htmlAudio.volume = this.mediaSource ? 1 : this.muted ? 0 : this.volume;
      this.streamAudio.volume = this.muted ? 0 : this.volume;
    }

    setMuted(flag) {
      this.muted = Boolean(flag);
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(
          this.muted ? 0 : this.volume,
          this.ctx.currentTime,
          0.03
        );
      }
      this.htmlAudio.volume = this.mediaSource ? 1 : this.muted ? 0 : this.volume;
      this.streamAudio.volume = this.muted ? 0 : this.volume;
    }

    setEQ(lowDb, midDb, highDb) {
      this.eqValues = {
        low: Math.max(-12, Math.min(12, Number(lowDb) || 0)),
        mid: Math.max(-12, Math.min(12, Number(midDb) || 0)),
        high: Math.max(-12, Math.min(12, Number(highDb) || 0)),
      };
      if (this.ctx && this.eqLow && this.eqMid && this.eqHigh) {
        const now = this.ctx.currentTime;
        this.eqLow.gain.setTargetAtTime(this.eqValues.low, now, 0.04);
        this.eqMid.gain.setTargetAtTime(this.eqValues.mid, now, 0.04);
        this.eqHigh.gain.setTargetAtTime(this.eqValues.high, now, 0.04);
      }
    }

    getFrequencyData(targetArray) {
      if (!this.analyser || !this.isPlaying) {
        targetArray.fill(0);
        return targetArray;
      }
      this.analyser.getByteFrequencyData(targetArray);
      return targetArray;
    }

    startTimers() {
      this.stopTimers();
      this.schedulerTimer = window.setInterval(() => this.schedule(), 40);
      const tick = () => {
        if (!this.isPlaying || this.mode !== "synth") return;
        const now = performance.now();
        const dt = Math.min(0.25, (now - this.lastTickPerf) / 1000);
        this.lastTickPerf = now;
        this.elapsed += dt;
        const dur = this.getDuration();
        if (this.elapsed >= dur) {
          this.elapsed = dur;
          this.isPlaying = false;
          this.stopTimers();
          if (this.onTimeUpdate) this.onTimeUpdate(dur, dur);
          if (this.onEnded) this.onEnded();
          return;
        }
        if (this.onTimeUpdate) this.onTimeUpdate(this.elapsed, dur);
        this.rafTimer = requestAnimationFrame(tick);
      };
      this.rafTimer = requestAnimationFrame(tick);
    }

    stopTimers() {
      if (this.schedulerTimer) {
        clearInterval(this.schedulerTimer);
        this.schedulerTimer = null;
      }
      if (this.rafTimer) {
        cancelAnimationFrame(this.rafTimer);
        this.rafTimer = null;
      }
    }

    schedule() {
      if (!this.isPlaying || this.mode !== "synth" || !this.ctx || !this.currentTrack?.score) {
        return;
      }
      const score = this.currentTrack.score;
      const stepDur = 60 / score.bpm / 2; // 8th note
      const lookahead = 0.16;

      while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
        const isOdd = this.stepIndex % 2 === 1;
        const swingOffset = isOdd ? stepDur * (score.swing || 0) : 0;
        this.playStep(this.stepIndex, this.nextNoteTime + swingOffset, stepDur, score);
        this.nextNoteTime += stepDur;
        this.stepIndex++;
      }
    }

    playStep(step, t, stepDur, score) {
      const chords = score.chords;
      const melody = score.melody;
      const arp = score.arp || [0, 1, 2, 3, 2, 1, 3, 2];

      const barIdx = Math.floor(step / 8) % chords.length;
      const stepInBar = step % 8;
      const chord = chords[barIdx];
      const melStep = step % melody.length;

      // Form variation every 8 bars: A-section, B-section (+octave/harmony), bridge shimmer
      const phrase = Math.floor(step / 32) % 3;

      // Soft sustained pad chord at start of each bar
      if (stepInBar === 0) {
        const padNotes = phrase === 2 ? chord.slice(1) : chord;
        this.playPadChord(padNotes, t, stepDur * 8.1, phrase === 1 ? 0.068 : 0.052);
        // Bass note
        this.playBass(chord[0] - 12, t, stepDur * 3.8, score.bassInstrument);
      }
      if (stepInBar === 4) {
        const root = score.bassInstrument === "punch" ? chord[0] - 12 : chord[2] - 12;
        this.playBass(root, t, stepDur * 3.6, score.bassInstrument);
      }

      // Gentle rhythmic arpeggio from chord tones
      if (phrase !== 0 || stepInBar % 2 === 0 || score.instrument === "jpopSynth") {
        const toneIdx = arp[stepInBar % arp.length] % chord.length;
        const arpNote = chord[toneIdx] + (phrase === 2 ? 12 : 0);
        const arpGain = score.instrument === "musicbox" ? 0.055 : 0.042;
        this.playArp(arpNote, t, stepDur * 2.2, arpGain, score.instrument);
      }

      // Main melody voice
      const note = melody[melStep];
      if (note !== null && note !== undefined) {
        // Count sustain until next non-null
        let holdSteps = 1;
        while (holdSteps < 4 && melody[(melStep + holdSteps) % melody.length] === null) {
          holdSteps++;
        }
        const octaveShift = phrase === 2 && score.instrument === "piano" ? 12 : 0;
        this.playLead(note + octaveShift, t, stepDur * holdSteps * 0.94, score.instrument);
        // Subtle 3rd/6th sparkle harmony in B section
        if (phrase === 1 && stepInBar % 2 === 0) {
          this.playLead(note - 5, t + 0.015, stepDur * holdSteps * 0.85, "musicbox", 0.045);
        }
      }

      // Percussion matched to genre
      const drums = score.drums || "none";
      if (drums === "pop") {
        if (stepInBar === 0 || stepInBar === 4) this.playKick(t, 0.28);
        if (stepInBar === 2 || stepInBar === 6) this.playSnare(t, 0.12);
        this.playHat(t, stepInBar % 2 === 1 ? 0.055 : 0.025);
      } else if (drums === "drive") {
        if (stepInBar === 0 || stepInBar === 3 || stepInBar === 4) this.playKick(t, 0.24);
        if (stepInBar === 2 || stepInBar === 6) this.playSnare(t, 0.11);
        this.playHat(t, 0.036);
      } else if (drums === "soft" && phrase !== 2) {
        if (stepInBar === 0) this.playKick(t, 0.12);
        if (stepInBar === 4) this.playSnare(t, 0.04);
        if (stepInBar % 2 === 1) this.playHat(t, 0.018);
      } else if (drums === "light") {
        if (stepInBar === 0) this.playKick(t, 0.15);
        if (stepInBar === 4) this.playHat(t, 0.03);
      }
    }

    route(node, dryLevel = 0.85, wetLevel = 0.45) {
      const dry = this.ctx.createGain();
      dry.gain.value = dryLevel;
      node.connect(dry);
      dry.connect(this.compressor);

      if (wetLevel > 0) {
        const wet = this.ctx.createGain();
        wet.gain.value = wetLevel;
        node.connect(wet);
        wet.connect(this.reverbSend);
      }
    }

    playLead(midi, t, dur, inst, customGain) {
      const freq = midiToFreq(midi);
      const env = this.ctx.createGain();

      if (inst === "musicbox") {
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        osc1.type = "sine";
        osc2.type = "triangle";
        osc1.frequency.setValueAtTime(freq, t);
        osc2.frequency.setValueAtTime(freq * 3, t);
        const o2g = this.ctx.createGain();
        o2g.gain.value = 0.16;
        osc1.connect(env);
        osc2.connect(o2g);
        o2g.connect(env);
        const peak = customGain || 0.15;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(peak, t + 0.008);
        env.gain.exponentialRampToValueAtTime(0.0008, t + Math.max(0.45, dur * 1.4));
        this.route(env, 0.72, 0.65);
        osc1.start(t);
        osc2.start(t);
        osc1.stop(t + Math.max(0.5, dur * 1.5));
        osc2.stop(t + Math.max(0.5, dur * 1.5));
        return;
      }

      if (inst === "guitar") {
        const osc = this.ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, t);
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(freq * 4.5, t);
        filter.frequency.exponentialRampToValueAtTime(freq * 1.3, t + 0.45);
        osc.connect(filter);
        filter.connect(env);
        const peak = customGain || 0.18;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(peak, t + 0.009);
        env.gain.exponentialRampToValueAtTime(0.0008, t + Math.max(0.38, dur * 1.35));
        this.route(env, 0.88, 0.45);
        osc.start(t);
        osc.stop(t + Math.max(0.42, dur * 1.4));
        return;
      }

      if (inst === "jpopSynth") {
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        osc1.type = "sawtooth";
        osc2.type = "triangle";
        osc1.frequency.setValueAtTime(freq * 1.003, t);
        osc2.frequency.setValueAtTime(freq * 0.997, t);
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(3200, t);
        filter.frequency.exponentialRampToValueAtTime(1150, t + dur);
        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(env);
        const peak = customGain || 0.1;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(peak, t + 0.012);
        env.gain.exponentialRampToValueAtTime(0.0008, t + dur + 0.16);
        this.route(env, 0.85, 0.35);
        osc1.start(t);
        osc2.start(t);
        osc1.stop(t + dur + 0.2);
        osc2.stop(t + dur + 0.2);
        return;
      }

      if (inst === "orchestral") {
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        osc1.type = "sawtooth";
        osc2.type = "sawtooth";
        osc1.frequency.setValueAtTime(freq * 1.004, t);
        osc2.frequency.setValueAtTime(freq * 0.996, t);
        const filter = this.ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.setValueAtTime(1800, t);
        filter.frequency.linearRampToValueAtTime(2400, t + dur * 0.45);
        filter.frequency.exponentialRampToValueAtTime(900, t + dur + 0.22);
        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(env);
        const peak = customGain || 0.095;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(peak, t + 0.05);
        env.gain.setValueAtTime(peak * 0.82, t + dur * 0.72);
        env.gain.exponentialRampToValueAtTime(0.0008, t + dur + 0.26);
        this.route(env, 0.75, 0.55);
        osc1.start(t);
        osc2.start(t);
        osc1.stop(t + dur + 0.3);
        osc2.stop(t + dur + 0.3);
        return;
      }

      // Default: warm piano / electric piano
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      osc1.type = "triangle";
      osc2.type = "sine";
      osc1.frequency.setValueAtTime(freq, t);
      osc2.frequency.setValueAtTime(freq * 2, t);
      const o2g = this.ctx.createGain();
      o2g.gain.value = inst === "piano" ? 0.22 : 0.14;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(inst === "piano" ? 2600 : 1900, t);
      filter.frequency.exponentialRampToValueAtTime(680, t + dur + 0.35);
      osc1.connect(filter);
      osc2.connect(o2g);
      o2g.connect(filter);
      filter.connect(env);
      const peak = customGain || 0.16;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0008, t + Math.max(0.55, dur * 1.35));
      this.route(env, 0.82, 0.52);
      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + Math.max(0.6, dur * 1.45));
      osc2.stop(t + Math.max(0.6, dur * 1.45));
    }

    playArp(midi, t, dur, gainPeak, inst) {
      const freq = midiToFreq(midi);
      const osc = this.ctx.createOscillator();
      osc.type = inst === "jpopSynth" ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, t);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(gainPeak, t + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0006, t + dur);
      osc.connect(env);
      this.route(env, 0.55, 0.58);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    }

    playPadChord(notes, t, dur, gainPeak) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(920, t);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(gainPeak, t + 0.35);
      env.gain.setValueAtTime(gainPeak * 0.8, t + dur * 0.72);
      env.gain.exponentialRampToValueAtTime(0.0006, t + dur + 0.25);
      filter.connect(env);
      this.route(env, 0.55, 0.65);

      notes.forEach((m, idx) => {
        const osc = this.ctx.createOscillator();
        osc.type = idx % 2 === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(midiToFreq(m), t);
        osc.connect(filter);
        osc.start(t);
        osc.stop(t + dur + 0.3);
      });
    }

    playBass(midi, t, dur, style) {
      const osc = this.ctx.createOscillator();
      osc.type = style === "punch" ? "triangle" : "sine";
      osc.frequency.setValueAtTime(midiToFreq(midi), t);
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(style === "punch" ? 420 : 280, t);
      const env = this.ctx.createGain();
      const peak = style === "punch" ? 0.2 : 0.14;
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0008, t + dur);
      osc.connect(filter);
      filter.connect(env);
      this.route(env, 0.92, 0.08);
      osc.start(t);
      osc.stop(t + dur + 0.06);
    }

    playKick(t, peak) {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(128, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      env.gain.setValueAtTime(peak, t);
      env.gain.exponentialRampToValueAtTime(0.0008, t + 0.16);
      osc.connect(env);
      env.connect(this.compressor);
      osc.start(t);
      osc.stop(t + 0.18);
    }

    playSnare(t, peak) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1850, t);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(peak, t);
      env.gain.exponentialRampToValueAtTime(0.0008, t + 0.11);
      src.connect(filter);
      filter.connect(env);
      env.connect(this.compressor);
      src.start(t);
      src.stop(t + 0.12);
    }

    playHat(t, peak) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(6800, t);
      const env = this.ctx.createGain();
      env.gain.setValueAtTime(peak, t);
      env.gain.exponentialRampToValueAtTime(0.0008, t + 0.045);
      src.connect(filter);
      filter.connect(env);
      env.connect(this.compressor);
      src.start(t);
      src.stop(t + 0.055);
    }
  }

  return MoeAudioEngine;
})();
