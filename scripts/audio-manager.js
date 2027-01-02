import { onSettingsValueChanged } from "./settings.js";

export const audioContext = new AudioContext();
const masterGain = audioContext.createGain();
masterGain.connect(audioContext.destination);

const audioTypes = [
    ['opus', 'audio/ogg; codecs="opus"'],
    ['m4a',  'audio/mp4; codecs="mp4a.40.2"'],
    ['mp3',  'audio/mpeg'],
    ['ogg',  'audio/ogg; codecs="vorbis"'],
    ['flac', 'audio/flac'],
    ['wav',  'audio/wav'],
];

function setMasterVolume(value) {
    masterGain.gain.value = Math.min(1, Math.max(0, value));
}

export function createAudioChannel(name) {
    const gainNode = audioContext.createGain();
    gainNode.connect(masterGain);
    
    return {        
        name: name,
        buffers: {},
        source: null,

        async preload(trackName, sources) {
            const source = pickBestSource(sources);
            
            if (!source) 
                throw new Error(`No valid source for track "${trackName}" in channel "${this.name}".`);
            
            const data = await (await fetch(source)).arrayBuffer();
            this.buffers[trackName] = await audioContext.decodeAudioData(data);
        },

        stop() {
            if (this.source) {
                this.source.stop();
                this.source = null;
            }
        },

        play(trackName, loop = false, fadeIn= 0, onended = null, offset = 0, duration = undefined) {
            if (!this.buffers[trackName]) 
                throw new Error(`Tried to play unknown track "${trackName}" in channel "${this.name}".`);

            this.stop();

            const bufferSource = audioContext.createBufferSource();
            bufferSource.buffer = this.buffers[trackName];

            bufferSource.loop = loop;
            
            bufferSource.connect(gainNode);
            bufferSource.onended = onended;
            
            const now = audioContext.currentTime;

            if (fadeIn > 0) {
                gainNode.gain.cancelScheduledValues(now);
                gainNode.gain.setValueAtTime(0, now);
                gainNode.gain.linearRampToValueAtTime(gainNode.gain.value, now + fadeIn);
            }
            
            if (isLocked()) {
                lockedPlayRequests.push({ channel: this, trackName, loop, onended, offset, duration, time: Date.now() });
            }
            else {
                this.source = bufferSource;
                this.source.start(now, offset, duration);
            }
        },

        get volume() {
            return gainNode.gain.value;
        },

        set volume(value) {
            gainNode.gain.value = Math.min(1, Math.max(0, value));
        },
    };
}

export function isAudioContextSuspended() {
    return audioContext.state === 'suspended';
}

function pickBestSource(sources) {
    if (!Array.isArray(sources)) throw new TypeError("sources must be an array");

    const el = document.createElement("audio");
    const path = s => s.split(/[?#]/)[0].toLowerCase();

    for (const [ext, type] of audioTypes) {
        if (!el.canPlayType(type)) continue;
        const match = sources.find(s => path(s).endsWith(`.${ext}`));
        if (match) return match;
    }
    return null;
}

onSettingsValueChanged('data-settings-range-master-volume', ()=> {
    const value = parseFloat(document.body.dataset.settingsRangeMasterVolume)
    if (Number.isFinite(value)) setMasterVolume (value / 100);
})

let lockedPlayRequests = [];

export function isLocked() {
    return audioContext.state !== "running";
}

function unlockAudio() {
    if (audioContext.state === "running") return;
    if (navigator.userActivation?.isActive) {
        audioContext.resume().then(()=> {
            const dateNow = Date.now();
            for (const { channel, trackName, loop, onended, offset, duration, time } of lockedPlayRequests) {
                const elapsed = (dateNow - time) / 1000;
                const totalOffset = offset + elapsed;
                const remainingDuration = duration > 0 ? Math.max(0, duration - elapsed) : 0;
                channel.play(trackName, loop, onended, totalOffset, remainingDuration);
            }

            lockedPlayRequests = [];
            cleanup();
        });
    }
}

function cleanup() {
    for (const t of ["pointerdown", "mousedown", "touchend", "keydown", "click"])
        window.removeEventListener(t, unlockAudio, true);
}

function awaitAudioUnlock() {
    for (const t of ["pointerdown", "mousedown", "touchend", "keydown", "click"])
        window.addEventListener(t, unlockAudio, { capture: true, passive: true });
}

if (isLocked()) awaitAudioUnlock();