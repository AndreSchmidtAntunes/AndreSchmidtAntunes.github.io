import { initDesktopFeatures } from './desktop.js'
import { initDeskLayers, loadRemainingDeskLayers } from './desk.js'
import { initSiteScale } from './site-scale.js';
import { initSettings } from './settings.js'
import { initAmbientAudio } from "./ambient-audio.js";
import {audioContext, isAudioContextSuspended} from "./audio-manager.js";
import {waitForAnyClick, waitForClick} from "./utils.js";

initSettings();
initSiteScale(document.getElementById('screen'));

async function initializeDesktop() {

    try { await initAmbientAudio(); }
    catch (error) { console.error('Could not start ambient audio:', error); }
    
    try { await initDeskLayers(); } 
    catch (error) { console.error('Could not load the initial desk image:', error); }

    const enableBtnE = document.querySelector('button#button-enable-site-audio');
    const rejectBtnE = document.querySelector('button#button-reject-site-audio');
    if (isAudioContextSuspended()) {
        
        if (enableBtnE) enableBtnE.style.display = 'block';
        if (rejectBtnE) rejectBtnE.style.display = 'block';
        
        if (!rejectBtnE) {
            await waitForClick(enableBtnE);
            await audioContext.resume();
        }
        else {
            const e = await waitForAnyClick([enableBtnE, rejectBtnE]);
            if (e.currentTarget.id === 'button-enable-site-audio') {
                await audioContext.resume();
            }  
        }

    }
    else {
        enableBtnE?.remove();
        rejectBtnE?.remove();
    }
    
    try { await initDesktopFeatures(); } 
    catch (error) { console.error('Could not fully initialize the desktop:', error); }
    
    const startupScreenE = document.getElementById('startup-screen');
    if (startupScreenE) {
        const removeStartupScreen = () => {
            document.getElementById('top-div')?.removeAttribute('inert');
            startupScreenE.remove();
        };
        startupScreenE.addEventListener('transitionend', (event) => {
                removeStartupScreen();
        }, { once: true });
        void startupScreenE.offsetWidth;
        startupScreenE.classList.add('is-fading');
        window.setTimeout(removeStartupScreen, 1000);
    }

    void loadRemainingDeskLayers();
}

void initializeDesktop();