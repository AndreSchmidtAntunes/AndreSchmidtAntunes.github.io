import { setDesktopState } from "./window/window-data-manager.js";
import { loadDeskImages } from "./desk-layer-loader.js";
import { waitForAnimation } from "./desk-animation.js";

let pc_is_on = true; // The state when the page loads

const desk_image_divs = Array.from(document.querySelectorAll(".div-site-backgrounds-parent > img"));
let initialDeskImages = [];
let remainingLayerLoadPromise;
let deskLayersLoaded = false;
let deskTransitionInProgress = false;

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
    if (primaryImage) await loadDeskImages([primaryImage], primaryImage.id);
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
        try {
            localStorage.setItem("pc_is_on", pc_is_on);
        } catch {}

        const animationName = pc_is_on ? 'desk-pc-turn-on' : 'desk-pc-turn-off';
        const animationImageId = pc_is_on ? 'img-90s-desk-pc-on' : 'img-90s-desk-pc-off';
        const animationFinished = waitForAnimation(document.getElementById(animationImageId), animationName);
        desk_image_divs.forEach(element => {
            element.classList.add(pc_is_on ? 'desk-is-running-on-animation' : 'desk-is-running-off-animation');
        });

        if (await animationFinished && pc_is_on) {
            setDesktopState({ }, false);
        }
    } finally {
        loadingStatus.hidden = true;
        button.disabled = false;
        deskTransitionInProgress = false;
    }
}