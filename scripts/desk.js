import { setDesktopState } from "./window/window-state-manager.js";
import { loadDeskImages } from "./desk-layer-loader.js";
import { waitForAnimation } from "./desk-animation.js";
import { createAudioChannel } from "./audio-manager.js";
import {resourceUrl} from "./resources-url.js";
import {onSettingsValueChanged} from "./settings.js";

let pc_is_on = true; // The state when the page loads

const desk_image_divs = Array.from(document.querySelectorAll(".div-site-backgrounds-parent > img"));
let initialDeskImages = [];
let remainingLayerLoadPromise;
let deskLayersLoaded = false;
let deskTransitionInProgress = false;

const pcAudio = createAudioChannel('pc-audio');
pcAudio.volume = .25;

function pcClearLayerStates() {
    desk_image_divs.forEach(element => {
        element.classList.remove('desk-is-running-off-animation', 'desk-is-running-on-animation', 'desk-init-off', 'desk-init-on');
        void element.offsetWidth;
    });
}

function pcGetStoredState() {
    pc_is_on = document.documentElement.dataset.pcIsOn !== 'false';
}

export async function initDeskLayers() {
    document.getElementById('desk-pc-on-button').addEventListener('pointerdown', togglePcOn);
    pcGetStoredState();
    pcClearLayerStates();
    desk_image_divs.forEach(element => {
        element.classList.add(pc_is_on ? 'desk-init-on' : 'desk-init-off');
    });

    const initialPcState = pc_is_on ? 'on' : 'off';
    initialDeskImages = desk_image_divs.filter(image => image.dataset.initialPc === initialPcState);
    const primaryImage = initialDeskImages[0];
    
    if (primaryImage) 
        await loadDeskImages([primaryImage], primaryImage.id);
    
    // load in PC audio
    await pcAudio.preload('startup', [
        resourceUrl('audio/pc/startup/pc-sound-startup.m4a').href, 
        resourceUrl('audio/pc/startup/pc-sound-startup.opus').href, 
    ]);
    await pcAudio.preload('shutdown', [
        resourceUrl('audio/pc/shutdown/pc-sound-shutdown.m4a').href, 
        resourceUrl('audio/pc/shutdown/pc-sound-shutdown.opus').href, 
    ]);
    await pcAudio.preload('running', [
        resourceUrl('audio/pc/running-loop/pc-sound-loop.m4a').href, 
        resourceUrl('audio/pc/running-loop/pc-sound-loop.opus').href, 
    ]);
    
    onSettingsValueChanged('data-settings-range-pc-volume', ()=> {
        const value = parseFloat(document.body.dataset.settingsRangePcVolume)
        if (Number.isFinite(value)) pcAudio.volume = value / 100;
    })
    
    if (pc_is_on)
        pcAudio.play('running', true, 0.5);
}

export function loadRemainingDeskLayers() {
    if (!remainingLayerLoadPromise) {
        remainingLayerLoadPromise = loadDeskImages(desk_image_divs).then(() => {
            deskLayersLoaded = true;
        });
    }
    return remainingLayerLoadPromise;
}

async function togglePcOn() {
    if (deskTransitionInProgress) return;

    const button = document.getElementById('desk-pc-on-button');
    const loadingStatus = document.getElementById('desk-loading-status');
    deskTransitionInProgress = true;
    button.disabled = true;

    try {
        if (!deskLayersLoaded) {
            loadingStatus.hidden = false;
            await loadRemainingDeskLayers();
        }

        pc_is_on = !pc_is_on;

        pcClearLayerStates();
        
        localStorage.setItem("pc_is_on", pc_is_on);

        const animationName = pc_is_on ? 'desk-pc-turn-on' : 'desk-pc-turn-off';
        const animationImageId = pc_is_on ? 'img-90s-desk-pc-on' : 'img-90s-desk-pc-off';
        const animationFinished = waitForAnimation(document.getElementById(animationImageId), animationName);
        
        desk_image_divs.forEach(element => {
            element.classList.add(pc_is_on ? 'desk-is-running-on-animation' : 'desk-is-running-off-animation');
        });

        const audioName = pc_is_on ? 'startup' : 'shutdown';
        
        const onAudioEnd = pc_is_on ? 
            () => pcAudio.play('running', true) 
            : null;
        
        pcAudio.play(audioName, false, 0, onAudioEnd);

        if (await animationFinished && !pc_is_on) {
            setDesktopState({ }, false);
        }
    } finally {
        button.disabled = false;
        deskTransitionInProgress = false;
    }
}