const lowerBellsEl = document.getElementById('lowerBells');
const higherBellsEl = document.getElementById('higherBells');
const rhythmBox = document.getElementById('rhythmBox');
const recordBtn = document.getElementById('recordBtn');
const playBtn = document.getElementById('playBtn');
const stopBtn = document.getElementById('stopBtn');
const clearBtn = document.getElementById('clearBtn');
const saveBtn = document.getElementById('saveBtn');
const tempoInput = document.getElementById('tempoInput');
const tempoDownBtn = document.getElementById('tempoDownBtn');
const tempoUpBtn = document.getElementById('tempoUpBtn');
const instrumentSelect = document.getElementById('instrumentSelect');
const scaleSelect = document.getElementById('scaleSelect');
const volumeInput = document.getElementById('volumeInput');
const volumeValue = document.getElementById('volumeValue');
const freqNoteEl = document.getElementById('freqNote');
const freqHzEl = document.getElementById('freqHz');
const freqCharacterEl = document.getElementById('freqCharacter');
const freqDescriptionEl = document.getElementById('freqDescription');
const savedListEl = document.getElementById('savedList');

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const SCALE_INTERVALS = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  chromatic: [0, 1, 2, 3, 4, 5, 6],
  pentatonic: [0, 2, 4, 7, 9, 12, 14]
};
const BELL_COLORS = [
  'linear-gradient(145deg,#ff7a8d,#ff4f68)',
  'linear-gradient(145deg,#ffc14a,#ffab22)',
  'linear-gradient(145deg,#ffe455,#f4cc16)',
  'linear-gradient(145deg,#67e58f,#49c96f)',
  'linear-gradient(145deg,#53dfd8,#29bcb5)',
  'linear-gradient(145deg,#6f4af2,#4c2abf)',
  'linear-gradient(145deg,#f26797,#df467c)'
];
const NOTE_CHARACTER_LOW = [
  'Warm - Grounded tone',
  'Bright - Energetic lift',
  'Clear - Shimmering body',
  'Soft - Open resonance',
  'Balanced - Bell clarity',
  'Pure - Classic concert pitch',
  'Tense - Leading sparkle'
];
const NOTE_CHARACTER_HIGH = [
  'Bright - Airy octave',
  'Crisp - Forward ring',
  'Shiny - Happy tint',
  'Smooth - Pleasant sustain',
  'Clean - Singing overtone',
  'Brilliant - Focused ring',
  'Ti - Ethereal shine'
];
let allNotes = [];
const savedKey = 'musical-bells-compositions-v1';

let audioCtx = null;
let masterGain = null;
let rhythm = [];
let recordedEvents = [];
let recordingStartAt = 0;
let isRecording = false;
let isLoopPlaying = false;
let loopTimers = [];

function midiToFreq(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

function midiToLabel(midi) {
  const note = NOTE_NAMES[midi % 12];
  const octave = Math.floor(midi / 12) - 1;
  return `${note}${octave}`;
}

function parseLabel(label) {
  const match = /^([A-G]#?)(-?\d+)$/.exec(label);
  if (!match) {
    return { note: label, octave: 4 };
  }
  return { note: match[1], octave: Number(match[2]) };
}

function buildScaleNotes(scaleKey) {
  const intervals = SCALE_INTERVALS[scaleKey] || SCALE_INTERVALS.major;
  const lowerBaseMidi = 60; // C4
  const higherBaseMidi = 72; // C5
  const lower = [];
  const higher = [];

  for (let i = 0; i < 7; i += 1) {
    const offset = intervals[i];
    const lowMidi = lowerBaseMidi + offset;
    const highMidi = higherBaseMidi + offset;
    const lowLabel = midiToLabel(lowMidi);
    const highLabel = midiToLabel(highMidi);
    const lowParsed = parseLabel(lowLabel);
    const highParsed = parseLabel(highLabel);
    const lowFreq = midiToFreq(lowMidi);
    const highFreq = midiToFreq(highMidi);

    lower.push({
      note: lowParsed.note,
      octave: lowParsed.octave,
      hz: Math.round(lowFreq),
      freq: lowFreq,
      color: BELL_COLORS[i],
      char: NOTE_CHARACTER_LOW[i]
    });
    higher.push({
      note: highParsed.note,
      octave: highParsed.octave,
      hz: Math.round(highFreq),
      freq: highFreq,
      color: BELL_COLORS[i],
      char: NOTE_CHARACTER_HIGH[i]
    });
  }

  allNotes = [...lower, ...higher];
}

function setRhythmText(text) {
  rhythmBox.textContent = text;
}

function renderRhythm() {
  if (!rhythm.length) {
    setRhythmText('Click bells to create a rhythm...');
    return;
  }
  setRhythmText(rhythm.map((r) => `${r.note}${r.octave}`).join(' - '));
}

function ensureAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = Number(volumeInput?.value || 70) / 100;
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function instrumentEnvelope(type) {
  if (type === 'chime') {
    return { attack: 0.005, decay: 1.8, sustain: 0.0, release: 0.2, wave: 'sine', shimmer: 0.18 };
  }
  if (type === 'marimba') {
    return { attack: 0.004, decay: 0.9, sustain: 0.0, release: 0.15, wave: 'triangle', shimmer: 0.12 };
  }
  if (type === 'synth') {
    return { attack: 0.01, decay: 0.25, sustain: 0.28, release: 0.2, wave: 'sawtooth', shimmer: 0.1 };
  }
  return { attack: 0.004, decay: 1.4, sustain: 0.0, release: 0.18, wave: 'triangle', shimmer: 0.22 };
}

function bellTone(freq) {
  ensureAudio();

  const instrument = instrumentSelect?.value || 'bell';
  const env = instrumentEnvelope(instrument);
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const osc2 = audioCtx.createOscillator();
  const gainNode = audioCtx.createGain();
  const shimmer = audioCtx.createGain();
  const highpass = audioCtx.createBiquadFilter();

  osc.type = env.wave;
  osc2.type = 'triangle';
  osc.frequency.value = freq;
  osc2.frequency.value = freq * (instrument === 'bell' ? 2.01 : 1.5);

  highpass.type = 'highpass';
  highpass.frequency.value = instrument === 'synth' ? 280 : 420;
  shimmer.gain.value = env.shimmer;

  gainNode.gain.setValueAtTime(0.0001, now);
  gainNode.gain.linearRampToValueAtTime(0.42, now + env.attack);
  gainNode.gain.exponentialRampToValueAtTime(Math.max(0.02, env.sustain), now + env.attack + env.decay);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, now + env.attack + env.decay + env.release);

  osc.connect(gainNode);
  osc2.connect(shimmer);
  shimmer.connect(highpass);
  highpass.connect(gainNode);
  gainNode.connect(masterGain);

  osc.start(now);
  osc2.start(now);
  const end = now + env.attack + env.decay + env.release + 0.02;
  osc.stop(end);
  osc2.stop(end);
}

function updateFrequencyPanel(noteObj) {
  const noteName = `${noteObj.note} (Octave ${noteObj.octave})`;
  freqNoteEl.textContent = noteName;
  freqHzEl.textContent = `${noteObj.freq.toFixed(2)} Hz`;
  freqCharacterEl.textContent = noteObj.char;
  freqDescriptionEl.textContent = `${noteName} - ${noteObj.char}. This bell gives a rich and expressive melodic color.`;
}

function flashBell(btn) {
  btn.classList.add('active');
  window.setTimeout(() => btn.classList.remove('active'), 140);
}

function pushRhythm(noteObj) {
  rhythm.push({ note: noteObj.note, octave: noteObj.octave, freq: noteObj.freq });
  if (rhythm.length > 64) rhythm.shift();
  renderRhythm();
}

function findNote(note, octave) {
  return allNotes.find((n) => n.note === note && n.octave === octave);
}

function clampTempo(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 120;
  return Math.max(60, Math.min(220, Math.round(n)));
}

function stopLoopPlayback() {
  isLoopPlaying = false;
  playBtn.classList.remove('active');
  playBtn.textContent = 'Play Rhythm';
  for (const timer of loopTimers) {
    window.clearTimeout(timer);
  }
  loopTimers = [];
}

function stopAll() {
  stopLoopPlayback();
  if (isRecording) {
    isRecording = false;
    recordBtn.classList.remove('active');
    recordBtn.textContent = 'Record';
    renderRhythm();
  }
}

function updateRecordStatusText() {
  if (isRecording) {
    setRhythmText(`Recording... ${rhythm.map((r) => `${r.note}${r.octave}`).join(' - ')}`);
  } else {
    renderRhythm();
  }
}

function trigger(noteObj, btn, options = {}) {
  const { addToRhythm = true, captureEvent = true } = options;
  bellTone(noteObj.freq);
  flashBell(btn);
  updateFrequencyPanel(noteObj);

  if (addToRhythm) {
    pushRhythm(noteObj);
  }

  if (captureEvent && isRecording) {
    recordedEvents.push({
      note: noteObj.note,
      octave: noteObj.octave,
      at: performance.now() - recordingStartAt
    });
    updateRecordStatusText();
  }
}

function createBell(noteObj) {
  const bell = document.createElement('button');
  bell.type = 'button';
  bell.className = 'bell';
  bell.dataset.note = `${noteObj.note}${noteObj.octave}`;
  bell.innerHTML = `
    <div class="bell-head" style="background:${noteObj.color}">
      <div class="bell-note">${noteObj.note}</div>
      <div class="bell-hz">${noteObj.hz} Hz</div>
    </div>
    <div class="bell-stick"></div>
  `;
  bell.addEventListener('click', () => trigger(noteObj, bell));
  return bell;
}

function renderBells() {
  lowerBellsEl.innerHTML = '';
  higherBellsEl.innerHTML = '';
  for (const note of allNotes) {
    const bell = createBell(note);
    if (note.octave === 4) {
      lowerBellsEl.appendChild(bell);
    } else {
      higherBellsEl.appendChild(bell);
    }
  }
}

function clearRhythm() {
  stopAll();
  rhythm = [];
  recordedEvents = [];
  renderRhythm();
}

function getLoopSource() {
  if (recordedEvents.length > 0) {
    const sorted = [...recordedEvents].sort((a, b) => a.at - b.at);
    const lastAt = sorted[sorted.length - 1].at;
    return {
      events: sorted,
      duration: Math.max(250, lastAt + 260)
    };
  }

  if (!rhythm.length) {
    return null;
  }

  const tempo = clampTempo(tempoInput.value);
  const beatMs = (60 / tempo) * 1000;
  const events = rhythm.map((item, index) => ({ note: item.note, octave: item.octave, at: index * beatMs }));
  return {
    events,
    duration: Math.max(250, events.length * beatMs)
  };
}

function startLoopPlayback() {
  const source = getLoopSource();
  if (!source) {
    setRhythmText('Create or record a rhythm first...');
    return;
  }

  stopLoopPlayback();
  isLoopPlaying = true;
  playBtn.classList.add('active');
  playBtn.textContent = 'Playing Loop';

  const scheduleCycle = () => {
    if (!isLoopPlaying) return;

    for (const event of source.events) {
      const timer = window.setTimeout(() => {
        if (!isLoopPlaying) return;
        const noteObj = findNote(event.note, event.octave);
        if (!noteObj) return;
        const bell = document.querySelector(`.bell[data-note="${noteObj.note}${noteObj.octave}"]`);
        if (!bell) return;
        trigger(noteObj, bell, { addToRhythm: false, captureEvent: false });
      }, event.at);
      loopTimers.push(timer);
    }

    const restartTimer = window.setTimeout(scheduleCycle, source.duration);
    loopTimers.push(restartTimer);
  };

  scheduleCycle();
}

function toggleRecord() {
  if (isRecording) {
    isRecording = false;
    recordBtn.classList.remove('active');
    recordBtn.textContent = 'Record';
    renderRhythm();
    return;
  }

  stopLoopPlayback();
  rhythm = [];
  recordedEvents = [];
  recordingStartAt = performance.now();
  isRecording = true;
  recordBtn.classList.add('active');
  recordBtn.textContent = 'Recording...';
  updateRecordStatusText();
}

function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(savedKey) || '[]');
  } catch {
    return [];
  }
}

function saveSaved(items) {
  localStorage.setItem(savedKey, JSON.stringify(items.slice(0, 8)));
}

function renderSaved() {
  const items = loadSaved();
  savedListEl.innerHTML = '';
  if (!items.length) {
    const li = document.createElement('li');
    li.textContent = 'No saved compositions yet.';
    savedListEl.appendChild(li);
    return;
  }

  items.forEach((item) => {
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = `${item.name} (${item.notes.length} notes)`;
    btn.addEventListener('click', () => {
      stopAll();
      rhythm = Array.isArray(item.notes) ? [...item.notes] : [];
      recordedEvents = Array.isArray(item.events) ? [...item.events] : [];
      renderRhythm();
    });
    li.appendChild(btn);
    savedListEl.appendChild(li);
  });
}

function saveCurrentComposition() {
  if (!rhythm.length) return;
  const items = loadSaved();
  const name = `Composition ${new Date().toLocaleTimeString()}`;
  items.unshift({
    name,
    notes: [...rhythm],
    events: [...recordedEvents]
  });
  saveSaved(items);
  renderSaved();
}

function bindKeyboard() {
  const lowerMap = { c: 0, d: 1, e: 2, f: 3, g: 4, a: 5, b: 6, '1': 0, '2': 1, '3': 2, '4': 3, '5': 4, '6': 5, '7': 6 };
  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (!(key in lowerMap)) return;
    const index = lowerMap[key] + (event.shiftKey ? 7 : 0);
    const noteObj = allNotes[index];
    if (!noteObj) return;
    const bell = document.querySelector(`.bell[data-note="${noteObj.note}${noteObj.octave}"]`);
    if (!bell) return;
    event.preventDefault();
    trigger(noteObj, bell);
  });
}

tempoDownBtn.addEventListener('click', () => {
  tempoInput.value = String(clampTempo(tempoInput.value) - 5);
  tempoInput.value = String(clampTempo(tempoInput.value));
});

tempoUpBtn.addEventListener('click', () => {
  tempoInput.value = String(clampTempo(tempoInput.value) + 5);
  tempoInput.value = String(clampTempo(tempoInput.value));
});

tempoInput.addEventListener('change', () => {
  tempoInput.value = String(clampTempo(tempoInput.value));
});

if (scaleSelect) {
  scaleSelect.addEventListener('change', () => {
    stopAll();
    rhythm = [];
    recordedEvents = [];
    buildScaleNotes(scaleSelect.value);
    renderBells();
    renderRhythm();
    freqNoteEl.textContent = '-';
    freqHzEl.textContent = '-';
    freqCharacterEl.textContent = '-';
    freqDescriptionEl.textContent = 'Select a bell to view its frequency profile.';
  });
}

if (volumeInput && volumeValue) {
  volumeInput.addEventListener('input', () => {
    volumeValue.textContent = `${volumeInput.value}%`;
    if (masterGain) {
      masterGain.gain.value = Number(volumeInput.value) / 100;
    }
  });
}

recordBtn.addEventListener('click', toggleRecord);
playBtn.addEventListener('click', () => {
  if (isLoopPlaying) {
    stopLoopPlayback();
  } else {
    startLoopPlayback();
  }
});
stopBtn.addEventListener('click', stopAll);
clearBtn.addEventListener('click', clearRhythm);
saveBtn.addEventListener('click', saveCurrentComposition);

buildScaleNotes(scaleSelect?.value || 'major');
renderBells();
renderSaved();
bindKeyboard();
renderRhythm();
