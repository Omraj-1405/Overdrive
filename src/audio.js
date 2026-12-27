// Overdrive audio. The five included MP3s are embedded above. You can replace them in Sound.
// This module has no network requests, audio generators or external libraries.
const raceAudio = (() => {
  const slots = [
    ['engine', 'Engine', 'Steady revs · loops'],
    ['drift', 'Drift', 'Tyre squeal · loops'],
    ['nitro', 'Nitro', 'Boost rush · loops'],
    ['impact', 'Collision', 'Short impact · once'],
    ['music', 'Music', 'Background · loops'],
  ];
  const clipNames = slots.map(([key]) => key);
  // Base gains. The music recording is louder than the car, so give it extra headroom.
  const levels = { engine: 0.43, drift: 0.50, nitro: 0.38, impact: 0.70, music: 0.26 };
  const prefKey = 'overdrive.audio.v1';
  let musicVolume = 0.55, resumeAt = 0;
  function saveMix() {
    try { localStorage.setItem(prefKey, JSON.stringify({ volume, musicVolume, muted })); }
    catch {} // Private browsing may disable storage. Audio still works.
  }
  const clips = new Map(),
    active = new Map(),
    pending = new Set();
  let context,
    master,
    preview,
    page,
    menu,
    message,
    volume = 0.75,
    muted = false;
  let lastImpact = -1,
    running = false;
  const host = document.getElementById('sound-pack');

  function arm() {
    if (!context) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return false;
      try {
        context = new Context();
        master = context.createGain();
        master.gain.value = muted ? 0 : volume;
        // Keep sudden combinations of a boost, a slide and a hit from clipping.
        if (context.createDynamicsCompressor) {
          const limiter = context.createDynamicsCompressor();
          limiter.threshold.value = -3;
          limiter.knee.value = 3;
          limiter.ratio.value = 12;
          limiter.attack.value = 0.002;
          limiter.release.value = 0.12;
          master.connect(limiter);
          limiter.connect(context.destination);
        } else master.connect(context.destination);
      } catch {
        context = null;
        return false;
      }
    }
    if (context.state === 'suspended' || context.state === 'interrupted') {
      context.resume().catch(() => status('Click Test or press M to enable playback.'));
    }
    return true;
  }

  function status(text) {
    if (message) message.textContent = text;
  }
  function refreshVolume(save = true) {
    if (save) saveMix();
    if (master) master.gain.setTargetAtTime(muted ? 0 : volume, context.currentTime, 0.018);
    const btn = document.getElementById('soundMute');
    if (btn) btn.textContent = muted ? 'Unmute' : 'Mute';
    const icon = document.getElementById('audioBtn');
    if (icon) {
      icon.title = muted ? 'Sound · Muted' : 'Sound';
      icon.classList.toggle('quiet', muted);
    }
  }
  function mute() {
    muted = !muted;
    if (!muted && volume === 0) volume = 0.75;
    if (clips.size) arm();
    refreshVolume();
    if (menu) menu.refresh();
    return muted;
  }
  function stopVoice(voice, fast = false) {
    if (!voice) return;
    const now = context.currentTime;
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setTargetAtTime(0, now, fast ? 0.004 : 0.012);
    voice.src.stop(now + (fast ? 0.025 : 0.055));
  }
  function stopPreview() {
    if (preview) {
      stopVoice(preview, true);
      preview = null;
      if (menu) menu.refresh();
    }
  }
  function closePanel() {
    stopPreview();
    menu = null;
    message = null;
  }

  // Each bundled cue is measured in seconds. Join the end to the sound just before
  // the loop point so a held drift, boost or engine note does not click or go silent.
  function prepareLoop(buffer, cue) {
    if (!cue?.blend || !buffer.getChannelData) return;
    const rate = buffer.sampleRate;
    const at = Math.round(rate * cue.loop);
    const end = Math.round(rate * cue.end);
    const n = Math.round(rate * cue.blend);
    if (n < 2 || at < n || end > buffer.length || end - at <= n) return;
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const pcm = buffer.getChannelData(c);
      for (let i = 0; i < n; i++) {
        const w = (1 - Math.cos(Math.PI * i / (n - 1))) * 0.5;
        pcm[end - n + i] = pcm[end - n + i] * (1 - w) + pcm[at - n + i] * w;
      }
    }
  }

  // Reuse decoded buffers. A source node plays once, so each start needs its own node.
  function voice(key, loop, level, demo = false) {
    const clip = clips.get(key);
    if (!clip || !context || !clip.buffer) return;
    const src = context.createBufferSource();
    const gain = context.createGain();
    src.buffer = clip.buffer;
    src.loop = loop;
    src.connect(gain);
    gain.connect(master);
    // Skip the pre-crash squeal. Nitro plays the initial rush just once per boost.
    const cue = clip.cue || {};
    let offset = cue.from < src.buffer.duration ? cue.from : 0;
    if (loop && cue.end <= src.buffer.duration && cue.loop < cue.end) {
      src.loopStart = cue.loop;
      src.loopEnd = cue.end;
    }
    if (key === 'music' && !demo && resumeAt > 0) {
      const start = src.loopStart || 0, end = src.loopEnd || src.buffer.duration;
      offset = resumeAt < end ? resumeAt : start + ((resumeAt - start) % (end - start));
      resumeAt = 0;
    }
    const node = { key, src, gain, offset, started: context.currentTime, level };
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(level, context.currentTime, key === 'impact' ? 0.003 : 0.014);
    src.onended = () => {
      src.disconnect();
      gain.disconnect();
      if (active.get(key) === node) active.delete(key);
      if (preview === node) {
        preview = null;
        if (menu) menu.refresh();
      }
    };
    src.start(0, offset);
    if (demo) {
      preview = node;
      if (src.buffer.duration - offset > 4) {
        gain.gain.setTargetAtTime(0, context.currentTime + 3.85, 0.025);
        src.stop(context.currentTime + 4);
      }
    } else active.set(key, node);
    return node;
  }
  function stopAll() {
    for (const node of active.values()) stopVoice(node, true);
    active.clear();
    running = false;
    lastImpact = -1;
  }
  function onState(next) {
    if (next === 'race' || next === 'count') {
      if (clips.size) arm();
      running = true;
    } else {
      const music = active.get('music');
      resumeAt = next === 'paused' && music
        ? music.offset + context.currentTime - music.started : 0;
      stopAll();
    }
    if (next === 'count') resumeAt = 0;
  }
  function sustain(key, enabled, level, rate) {
    let node = active.get(key);
    if (!enabled) {
      if (node) {
        stopVoice(node);
        active.delete(key);
      }
      return;
    }
    if (!node) node = voice(key, true, level);
    if (!node) return;
    // Only schedule a change when the target actually moves.
    if (node.level !== level) {
      node.gain.gain.setTargetAtTime(level, context.currentTime, 0.045);
      node.level = level;
    }
    if (node.rate === undefined || Math.abs(node.rate - rate) > 0.002) {
      if (node.rate === undefined) node.src.playbackRate.value = rate;
      else node.src.playbackRate.setTargetAtTime(rate, context.currentTime, 0.065);
      node.rate = rate;
    }
  }

  // Called by the animation frame. Speed is measured in metres per second.
  function update(state, car, gas, auto, wrecked = false) {
    if (!running || !context || !clips.size) return;
    const racing = state === 'race';
    const speed = car.v * 3.6;
    const gear = Math.min(6, Math.floor(speed / 48));
    const revs = Math.min(1, (speed - 48 * gear) / 48);
    const throttle = (gas || auto) && !car.braking;
    const pitch = 0.62 + gear * 0.088 + revs * 0.61 + (throttle ? 0.09 : 0) + (car.using ? 0.14 : 0);
    const driving = racing && !wrecked;
    const loudness = driving ? (throttle ? 0.94 : 0.55) : 0.32;
    const underEffect = car.using || car.drift;
    const duck = wrecked ? 0.32 : underEffect ? 0.77 : 1;
    sustain('engine', !wrecked, levels.engine * loudness * (underEffect ? 0.73 : 1), pitch);
    sustain('drift', driving && car.drift, levels.drift, 1);
    sustain('nitro', driving && car.using, levels.nitro, 1);
    sustain('music', racing && musicVolume > 0, levels.music * musicVolume * duck, 1);
  }
  function impact() {
    if (!running || !context || !clips.has('impact') || context.currentTime - lastImpact < 0.23) return;
    lastImpact = context.currentTime;
    stopVoice(active.get('impact'), true);
    voice('impact', false, levels.impact);
  }

  // Keep both the original bytes for export and the decoded samples for playback.
  function base64(buffer) {
    const bytes = new Uint8Array(buffer);
    let bin = '';
    for (let p = 0; p < bytes.length; p += 32768)
      bin += String.fromCharCode(...bytes.subarray(p, p + 32768));
    return btoa(bin);
  }
  function decode(clip) {
    const raw = atob(clip.data);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return context.decodeAudioData(bytes.buffer);
  }
  async function select(key, file) {
    if (!file || pending.has(key)) return;
    stopPreview();
    const limit = key === 'music' ? 16 : 5;
    if (file.size > limit * 1048576 || !file.size) {
      status('Choose a non-empty file up to ' + limit + ' MB.');
      return;
    }
    if (!arm()) {
      status('This browser cannot play audio. Try Chrome or Edge.');
      return;
    }
    pending.add(key);
    if (menu) menu.refresh();
    try {
      const bytes = await file.arrayBuffer();
      const data = base64(bytes);
      const buffer = await context.decodeAudioData(bytes);
      if (!buffer.length) throw Error('Empty recording');
      clips.set(key, { name: file.name, data, buffer });
      stopVoice(active.get(key), true);
      active.delete(key);
      status('Loaded ' + file.name + '. Click Test to hear it.');
    } catch {
      status('Cannot play that file. Try an MP3 or PCM WAV.');
    } finally {
      pending.delete(key);
      if (menu) menu.refresh();
    }
  }

  // A generated standalone build can save a fresh HTML file with the selected audio.
  // Capture the initial page before the menu creates its tabs and paint buttons.
  function capture() {
    if (!host || !document.documentElement) return;
    let pack = {};
    try {
      pack = JSON.parse(host.textContent || '{}');
    } catch {}
    host.textContent = '';
    if (!document.querySelector('script[src]')) {
      page = '<!doctype html>\n' + document.documentElement.outerHTML;
    }
    // Store preferences only. No audio or profile data leaves this browser.
    let settings = {};
    try { settings = JSON.parse(localStorage.getItem(prefKey)) || {}; } catch {}
    const clampGain = (v, fallback) => Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : fallback;
    volume = clampGain(settings.volume, clampGain(pack.volume, volume));
    musicVolume = clampGain(settings.musicVolume, clampGain(pack.musicVolume, musicVolume));
    muted = settings.muted === true;
    refreshVolume(false);
    for (const key of clipNames) {
      const clip = pack.files?.[key];
      if (typeof clip?.data !== 'string' || !clip.data || typeof clip.name !== 'string') continue;
      clips.set(key, { name: clip.name, data: clip.data, cue: clip.cue });
    }
    // Wait for an actual interaction to create and unlock the audio context.
    function unlock() {
      if (!clips.size || !arm()) return;
      for (const [key, entry] of clips) {
        if (entry.buffer || pending.has(key)) continue;
        pending.add(key);
        decode(entry)
          .then((buffer) => {
            prepareLoop(buffer, entry.cue);
            entry.buffer = buffer;
          })
          .catch(() => {
            if (clips.get(key) === entry) clips.delete(key);
            status('Cannot decode ' + entry.name + '. Choose another clip.');
          })
          .finally(() => {
            pending.delete(key);
            if (menu) menu.refresh();
          });
      }
    }
    document.addEventListener('pointerdown', unlock, true);
    document.addEventListener('click', unlock, true);
    document.addEventListener('touchend', unlock, true);
    document.addEventListener('keydown', unlock, true);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopPreview();
    });
  }
  function exportPage() {
    if (!page || pending.size) return;
    stopPreview();
    const files = {};
    for (const [key, clip] of clips) files[key] = { name: clip.name, data: clip.data, cue: clip.cue };
    const pack = JSON.stringify({ volume, musicVolume, files }).replaceAll('<', '\\u003c');
    const anchor = host.outerHTML.slice(0, host.outerHTML.indexOf('>') + 1);
    if (!page.includes(anchor)) {
      status('Could not package sound in this browser.');
      return;
    }
    const data = page.replace(anchor, () => anchor + pack);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([data], { type: 'text/html;charset=utf-8' }));
    link.download = 'Overdrive-Horizon-Custom.html';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    status('Open the downloaded game next time to keep these clips.');
  }

  // Build labels using textContent so file names always stay plain text.
  function panel(parent) {
    closePanel();
    const make = (tag, cls, text = '') => {
      const el = document.createElement(tag);
      el.className = cls;
      el.textContent = text;
      return el;
    };
    const mixer = make('div', 'mixer');
    const bar = make('div', 'mix-volume');
    const slider = make('input', 'level');
    slider.type = 'range';
    slider.min = 0;
    slider.max = 100;
    slider.setAttribute('aria-label', 'Master volume');
    const percentage = make('output', 'volume-text');
    const muteBtn = make('button', 'sound-action');
    muteBtn.id = 'soundMute';
    muteBtn.onclick = mute;
    bar.append(make('strong', '', 'Master'), slider, percentage, muteBtn);
    const musicBar = make('div', 'mix-volume');
    const musicSlider = make('input', 'level');
    musicSlider.type = 'range';
    musicSlider.min = 0;
    musicSlider.max = 100;
    musicSlider.setAttribute('aria-label', 'Music volume');
    const musicPct = make('output', 'volume-text');
    musicBar.append(make('strong', '', 'Music'), musicSlider, musicPct);
    mixer.append(bar, musicBar);
    const rows = [];
    for (const [key, label, info] of slots) {
      const row = make('div', 'mix-row');
      const desc = make('div', 'mix-desc');
      const fileLabel = make('small', '');
      desc.append(make('strong', '', label), fileLabel);
      const input = make('input', '');
      input.type = 'file';
      input.accept = '.mp3,.wav,.ogg,.m4a,audio/*';
      input.hidden = true;
      input.onchange = () => {
        select(key, input.files[0]);
        input.value = '';
      };
      const choose = make('button', 'sound-action pick', 'Add');
      choose.setAttribute('aria-label', 'Choose ' + label + ' file');
      choose.onclick = () => input.click();
      const test = make('button', 'sound-action', 'Test');
      test.setAttribute('aria-label', 'Preview ' + label);
      test.onclick = () => {
        const same = preview?.key === key;
        stopPreview();
        if (!same && arm()) {
          if (muted || !volume) {
            muted = false;
            volume ||= 0.65;
            refreshVolume();
          }
          const previewLevel = key === 'music' ? levels.music * (musicVolume || 0.55) : levels[key];
          voice(key, false, previewLevel, true);
        }
        menu.refresh();
      };
      const remove = make('button', 'sound-remove', '×');
      remove.setAttribute('aria-label', 'Remove ' + label);
      remove.onclick = () => {
        stopPreview();
        clips.delete(key);
        status(label + ' cleared.');
        menu.refresh();
      };
      row.append(desc, choose, test, remove, input);
      rows.push(() => {
        const clip = clips.get(key);
        const labelText = clip?.cue ? {
          engine: 'Throttle · follows revs', drift: 'Tyre squeal', nitro: 'Boost rush',
          impact: 'Crash impact', music: 'Car Driving · gr0za',
        }[key] : clip?.name;
        fileLabel.textContent = pending.has(key) ? 'Loading…' : labelText || info;
        fileLabel.title = clip?.name || info;
        choose.textContent = clip ? 'Change' : 'Add';
        choose.disabled = pending.has(key);
        test.disabled = !clip?.buffer || pending.has(key);
        test.textContent = preview?.key === key ? 'Stop' : 'Test';
        remove.disabled = !clip || pending.has(key);
      });
      mixer.append(row);
    }
    message = make('p', 'mix-status', 'Test a sound or choose a replacement MP3 or WAV.');
    message.setAttribute('role', 'status');
    mixer.append(message);
    let exportBtn;
    if (page) {
      exportBtn = make('button', 'secondary', 'Save game with sound');
      exportBtn.onclick = exportPage;
      mixer.append(exportBtn);
      mixer.append(
        make(
          'small',
          'mix-hint',
          'Volume is saved on this device. Download a copy to keep any replacement clips.'
        )
      );
    } else {
      mixer.append(
        make(
          'small',
          'mix-hint',
          'Clips last for this session. See README.md to bundle them with the game.'
        )
      );
    }
    parent.append(mixer);
    menu = {
      refresh() {
        for (const refresh of rows) refresh();
        slider.value = Math.round(volume * 100);
        percentage.textContent = slider.value + '%';
        musicSlider.value = Math.round(musicVolume * 100);
        musicPct.textContent = musicSlider.value + '%';
        muteBtn.textContent = muted ? 'Unmute' : 'Mute';
        if (exportBtn) exportBtn.disabled = pending.size > 0 || !clips.size;
      },
    };
    musicSlider.oninput = () => {
      musicVolume = Number(musicSlider.value) / 100;
      if (preview?.key === 'music') {
        preview.gain.gain.setTargetAtTime(levels.music * musicVolume, context.currentTime, 0.02);
      }
      saveMix();
      menu.refresh();
    };
    slider.oninput = () => {
      volume = Number(slider.value) / 100;
      muted = false;
      refreshVolume();
      menu.refresh();
    };
    menu.refresh();
  }
  return { capture, update, impact, mute, onState, panel, closePanel, stopPreview };
})();
