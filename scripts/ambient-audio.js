import { createAudioChannel } from "./audio-manager.js";
import { resourceUrl } from "./resources-url.js";
import { onSettingsValueChanged } from "./settings.js";

const ambientAudio = createAudioChannel('ambient-audio');
ambientAudio.volume = .55;

export async function initAmbientAudio() {
    await ambientAudio.preload('ambient', [
        resourceUrl('audio/ambient/ambient-sound.m4a').href,
        resourceUrl('audio/ambient/ambient-sound.opus').href,
    ]);
    
    onSettingsValueChanged('data-settings-range-ambient-volume', ()=> {
        const value = parseFloat(document.body.dataset.settingsRangeAmbientVolume)
        if (Number.isFinite(value)) ambientAudio.volume = value / 100;
    })

    ambientAudio.play('ambient');
}

export function getAmbientAudioVolume() {
    return ambientAudio.volume;
}

export function setAmbientAudioVolume(value) {
    return ambientAudio.volume = value;
}