(() => {
  "use strict";

  function makeAudio(initial, onChange) {
    const settings = { ...initial };
    let context;
    let musicBus;
    let effectsBus;
    let noise;
    let crowd;
    let musicTimer = 0;
    let playing = false;
    let story = false;
    let beat = 0;
    const melody = [110, 0, 130.81, 146.83, 110, 0, 164.81, 146.83, 98, 0, 130.81, 146.83, 98, 0, 164.81, 130.81];

    function tone(hz, offset, duration, volume, bus, type = "sine", endHz = hz) {
      const start = context.currentTime + offset;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(hz, start);
      oscillator.frequency.exponentialRampToValueAtTime(endHz, start + duration);
      gain.gain.setValueAtTime(.001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + .014);
      gain.gain.exponentialRampToValueAtTime(.001, start + duration);
      oscillator.connect(gain).connect(bus);
      oscillator.start(start);
      oscillator.stop(start + duration + .01);
    }

    function noiseVoice(hz, bus, loop = false) {
      const source = context.createBufferSource();
      source.buffer = noise;
      source.loop = loop;
      const filter = context.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = hz;
      filter.Q.value = .55;
      const gain = context.createGain();
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(bus);
      return { source, gain: gain.gain };
    }

    function burst(hz, duration, volume, offset = 0) {
      const { source, gain } = noiseVoice(hz, effectsBus);
      const now = context.currentTime + offset;
      gain.setValueAtTime(.001, now);
      gain.exponentialRampToValueAtTime(volume, now + .024);
      gain.exponentialRampToValueAtTime(.001, now + duration);
      source.start(now, Math.random() * .35);
      source.stop(now + duration);
    }

    function sync() {
      if (!context || !crowd) return;
      const now = context.currentTime;
      effectsBus.gain.setTargetAtTime(settings.sound ? .64 : 0, now, .02);
      const withMusic = settings.music && (playing || story);
      musicBus.gain.setTargetAtTime(withMusic ? (playing ? .27 : .19) : 0, now, .08);
      crowd.gain.setTargetAtTime(playing && settings.sound ? .06 : 0, now, .13);
      if (withMusic && !musicTimer) {
        musicTimer = window.setInterval(() => {
          const note = melody[beat % melody.length];
        if (note && (playing || beat % 3 === 0)) {
            tone(note, 0, .28, .10, musicBus, "triangle");
            tone(note * 3, .035, .18, .023, musicBus);
          }
        if (beat % (playing ? 4 : 12) === 0) tone(61, 0, .22, .12, musicBus, "sine", 36);
          beat += 1;
        }, 240);
      }
      if (musicTimer && !withMusic) {
        clearInterval(musicTimer);
        musicTimer = 0;
      }
    }

    function unlock() {
      if (!settings.sound && !settings.music) return;
      try {
        if (!context) {
          const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
          if (!Audio) return;
          context = new Audio();
          effectsBus = context.createGain();
          musicBus = context.createGain();
          effectsBus.connect(context.destination);
          musicBus.connect(context.destination);
          noise = context.createBuffer(1, context.sampleRate * 4, context.sampleRate);
          const samples = noise.getChannelData(0);
          for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
          crowd = noiseVoice(585, effectsBus, true);
          crowd.source.start();
        }
        if (context.state !== "running") context.resume().catch(() => {});
        sync();
      } catch {
        // A partially initialized audio system must not block the match.
        context?.close?.().catch(() => {});
        context = null;
        crowd = null;
      }
    }

    return {
      unlock,
      set(name, value) {
        settings[name] = value;
        if (value) unlock();
        sync();
        onChange(settings);
      },
      play(value) {
        playing = value;
        sync();
      },
      story(value) {
        story = value;
        sync();
      },
      effect(type, side) {
        if (!context || context.state !== "running" || !settings.sound) return;
        if (type === "lab-door") {
          burst(410, .44, .14);
          [130.81, 196, 293.66].forEach((note, i) => tone(note, i * .12, .55, .11, effectsBus, "triangle"));
        } else if (type === "lab-stadium") {
          burst(680, 2.3, .32);
          [196, 261.63, 392, 523.25].forEach((note, i) => tone(note, i * .16, .6, .13, effectsBus, "triangle"));
        } else if (type === "puzzle-success") {
          [261.63, 392, 523.25].forEach((note, i) => tone(note, i * .12, .43, .10, effectsBus, "triangle"));
        } else if (type === "puzzle-miss") {
          tone(171, 0, .16, .08, effectsBus, "triangle", 94);
        } else if (type === "kick" || type === "save") {
          tone(type === "kick" ? 140 : 190, 0, .10, .22, effectsBus, "triangle", 53);
          burst(300, .12, .17);
        } else if (type === "whistle") {
          tone(1480, 0, .18, .07, effectsBus, "sine", 1710);
        } else if (type === "goal" || type === "champion") {
          const champion = type === "champion";
          const home = side === "home" || champion;
          burst(home ? 750 : 430, champion ? 3.2 : .95, home ? .39 : .17);
          if (home) {
            for (let i = 0; i < (champion ? 20 : 6); i += 1) {
              burst(1200 + i * 18, .105, .13, i * .109 + Math.random() * .1);
            }
            [392, 523.25, 659.25, ...(champion ? [783.99, 1046.5] : [])].forEach((note, i) => {
              tone(note, i * .11, .38, .11, effectsBus, "triangle");
            });
          }
        }
      },
    };
  }

  globalThis.SadoXIII.makeAudio = makeAudio;
})();
