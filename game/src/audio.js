let audio;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function unlockAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  audio ??= new Audio();
  if (audio.state === 'suspended') audio.resume().catch(() => {});
}

const sounds = {
  start: [196, 294, 392],
  key: [440, 587, 880],
  hurt: [145, 92],
  open: [262, 330, 392, 523, 784],
  end: [220, 165, 110],
};

export function playSound(name) {
  if (muted || audio?.state !== 'running') return;
  sounds[name].forEach((frequency, index) => {
    const time = audio.currentTime + index * 0.082;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = name === 'hurt' ? 'triangle' : 'sine';
    oscillator.frequency.setValueAtTime(frequency, time);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.exponentialRampToValueAtTime(0.14, time + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(time);
    oscillator.stop(time + 0.25);
  });
}
