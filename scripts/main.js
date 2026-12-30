import { initDesktopFeatures } from './desktop.js'
import { initDeskLayers, loadRemainingDeskLayers } from './desk.js'
import { initSiteScale } from './site-scale.js';
import { initSettings } from './settings.js'

initSettings();
initSiteScale(document.getElementById('screen'));

async function initializeDesktop() {
    try {
        await initDeskLayers();
    } catch (error) {
        console.error('Could not load the initial desk image:', error);
    }

    document.querySelectorAll('[data-startup-src]').forEach(image => {
        image.src = image.dataset.startupSrc;
    });

    try {
        await initDesktopFeatures();
    } catch (error) {
        console.error('Could not fully initialize the desktop:', error);
    }

    const startupScreenE = document.getElementById('startup-screen');
    if (startupScreenE) {
        const removeStartupScreen = () => {
            document.getElementById('top-div')?.removeAttribute('inert');
            startupScreenE.remove();
        };
        startupScreenE.addEventListener('transitionend', (event) => {
            if (event.target === startupScreenE && event.propertyName === 'opacity') {
                removeStartupScreen();
            }
        }, { once: true });
        void startupScreenE.offsetWidth;
        startupScreenE.classList.add('is-fading');
        window.setTimeout(removeStartupScreen, 1000);
    }

    void loadRemainingDeskLayers();
}

initializeDesktop();