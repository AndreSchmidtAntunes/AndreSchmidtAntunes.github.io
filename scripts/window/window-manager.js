import {generateHash, prependToPaths, waitForResources} from "../utils.js";
import { desktopData } from "../desktop/desktop-data.js";
import { resourceUrl } from "../resources-url.js";
import { createWindowActions } from "./window-actions.js";
import { initWindowEnvironment } from "./window-environment.js";
import { initWindowInteractions } from "./window-interactions.js";
import { initWindowTaskbar } from "./window-taskbar.js";
import { setupContent } from "./content/content.js";
import { setupWindowDataManager } from "./window-data-manager.js";

const windowsContainerE = document.getElementById('windows-container');
const windowActions = createWindowActions(windowsContainerE);

export function initWindowManager() {
    initWindowEnvironment();
    setupContent(windowsContainerE);
    initWindowTaskbar(windowsContainerE, windowActions.toggleMinimized, windowActions.focusWindow);
    setupWindowDataManager(windowsContainerE, { spawnOrFocusWindow, clearAllWindows });

    return Promise.all(Array.from(windowsContainerE.children, windowE => {
        if (windowE.dataset.loaded === 'true') return Promise.resolve();
        return new Promise(resolve => windowE.addEventListener('window-loaded', resolve, { once: true }));
    }));
}

export function spawnOrFocusWindow(name, savedState, animate = true) {
    let windowE = document.getElementById(generateHash(name).toString());
    
    if (windowE) {
        windowActions.cancelCloseWindow(windowE);
        windowActions.focusWindow(windowE, animate);
    }
    else {
        windowE = spawnWindow(name, savedState);
        if (!windowE) return null;

        onLoadListener(windowE).then(onWindowLoaded);
        if (animate) windowActions.playAnimation(windowE, "open-animation");
    }
    return windowE;
}

export function clearAllWindows() {
    windowActions.clearAllWindows();
}

function spawnWindow(name, savedState) {

    const contentUrl = desktopData.windowContentPath(name);
    
    if (!contentUrl) {
        console.error(`spawnWindow: "${name}": invalid "content" property in desktop-list.json`);
        return null;
    }
    
    let windowE = document.createElement('div');
    let windowContent;
    
    windowE.className = 'window';
    windowE.id = generateHash(name).toString();
    windowE.dataset.name = name;

    windowsContainerE.appendChild(windowE);

    if (savedState) {
        const { top, left, width, height, zIndex, isMaximised } = savedState;
        Object.assign(windowE.style, { top, left, width, height });
        windowE.classList.toggle('window-maximized', isMaximised);
        windowActions.registerRestoredWindow(windowE);
    }
    
    // Load base window div
    $(windowE).load(resourceUrl('html/core/window-base.html').href, function () {
        windowContent = windowE.querySelector(".window-content");
        const contentSrc = resourceUrl(contentUrl).href;
        const contentDirSrc = new URL('.', contentSrc).href;
        
        // Load inner content into the base div
        $(windowContent).load(contentSrc,
            function () { // On Content Finished Loading
            
                // Fix directories in content block
                prependToPaths(windowContent, contentDirSrc);
                
                // Set window Icon
                windowE.querySelector(".window-icon").src = 
                    resourceUrl(desktopData.windowIconPath(name)).href;
                
                // Set window Title
                windowE.querySelector(".window-title").textContent =
                    windowContent.querySelector("meta[data-name='window-title']")?.content;
            
                // Set content box style
                windowContent.style.cssText =
                    windowContent.querySelector("meta[data-name='window-content-style']")?.content;
                
                // Hide all content while loading
                windowContent.style.contentVisibility = "hidden";

                // Set default position ([top left X] [top left Y] [bottom right X] [bottom right Y])
                let defaultStateStr =
                    windowContent.querySelector("meta[data-name='window-default-state']")?.content;

                if (defaultStateStr && !savedState) {
                    let defaultState = defaultStateStr.split(" ");

                    windowE.style.left = defaultState[0] + 'cqw';
                    windowE.style.top = defaultState[1] + 'cqh';
                    windowE.style.width = "" + (Number(defaultState[2]) - Number(defaultState[0])) + 'cqw';
                    windowE.style.height = "" + (Number(defaultState[3]) - Number(defaultState[1])) + 'cqh';
                }

                windowE.classList.add("draggable");

                if (windowE === windowsContainerE.firstElementChild) {
                    windowActions.putOnTop(windowE, 0);
                }

                const handlers = {
                    '.minimize': () =>
                        windowActions.toggleMinimized(windowE, true),
                    '.maximise': (button) =>
                        windowActions.toggleMaximized(button, windowE),
                    '.close'   : () =>
                        windowActions.closeWindow(windowE),
                };

                for (const [selector, handler] of Object.entries(handlers)) {
                    const button = windowE.querySelector(selector);
                    if (button)
                        button.addEventListener('pointerdown',()=>handler(button));
                    else
                        console.warn(`button ${selector} is null while loading window: ${windowE}`);
                }

                const maxButton = windowE.querySelector('.maximise');
                if (savedState?.isMaximised && maxButton) maxButton.textContent = '󰖲';
                
                initWindowInteractions(windowE, windowsContainerE, windowActions.setActiveWindow);

                windowActions.setActiveWindow(windowE);

                const pending = [];
                windowContent.waitUntil = promise => pending.push(promise);

                const loadDelay = Number(windowContent.querySelector("meta[data-name='window-load-delay']")?.content);
                if (Number.isFinite(loadDelay) && loadDelay > 0)
                    pending.push(new Promise(resolve => setTimeout(resolve, loadDelay)));

                windowsContainerE.dispatchEvent(
                    new CustomEvent('window-spawned', { detail: windowE })
                );
                
                pending.push(waitForResources(windowContent).then(results => {
                    for (const { el, status } of results) {
                        if (status !== 'loaded') console.warn(`${name}: ${status}`, el);
                    }
                }));

                // allSettled: one broken image or failed task won't block the window forever
                Promise.allSettled(pending).then(() => {
                    windowContent.style.contentVisibility = "visible";
                    windowContent.scrollTop = savedState?.scrollTop ?? 0;
                    windowE.dataset.loaded = 'true';
                    windowE.dispatchEvent(new Event('window-loaded'));
                });
                
                let scrollTimer;
                windowContent.addEventListener('scroll', () => {
                    clearTimeout(scrollTimer);
                    scrollTimer = setTimeout(() => {
                        if (windowE.dataset.closing) return;
                        windowsContainerE.dispatchEvent(
                            new CustomEvent('window-state-changed', { detail: windowE })
                        );
                    }, 200);
                });
            }
        );
    });
    return windowE;
}

function onLoadListener(windowE) {
    if (windowE.dataset.loaded === 'true') return Promise.resolve(windowE);
    return new Promise(resolve =>
        windowE.addEventListener('window-loaded', () => resolve(windowE), { once: true }));
}

function onWindowLoaded(windowE) {
    
    // do stuff when loaded?
    
    let content = windowE.querySelector('.window-content');
    if (!content) throw new Error('Window spawned failed.');

    windowE.querySelector(".window-content-loading-wheel")?.remove();
}