import {generateHash, IsPortrait} from "../utils.js";
import { getWindowContentDir } from "../desktop.js";

const desktopScreenE = document.getElementById('screen');

export const windowsContainerE = document.getElementById('windows-container');

let windowOrderList = [];

let desktopScreenRect = desktopScreenE.getBoundingClientRect();

const screenResizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries)
        desktopScreenRect = desktopScreenE.getBoundingClientRect();
});
screenResizeObserver.observe(document.body); // TODO: set to viewport

export function spawnOrFocusWindow(name, savedState, animate = true) {
    let windowE = document.getElementById(generateHash(name).toString());
    
    if (windowE) {
        setActiveWindow(windowE);
        if (animate) playAnimation(windowE, "alert-animation");
    }
    else {
        windowE = spawnWindow(name, savedState);
        if (animate) playAnimation(windowE, "open-animation");
    }
    return windowE;
}

export function clearAllWindows() {
    for (const windowId of windowOrderList) {
        document.getElementById(windowId).remove();
    }
}

function spawnWindow(name, savedState) {
    
    let windowE = document.createElement('div');
    
    windowE.className = 'window';
    windowE.id = generateHash(name).toString();
    windowE.dataset.name = name;

    windowsContainerE.appendChild(windowE);

    if (savedState) {
        const { top, left, width, height, zIndex, isMaximised } = savedState;
        Object.assign(windowE.style, { top, left, width, height, zIndex });
        windowE.classList.toggle('window-maximized', isMaximised);
        windowOrderList.push(windowE.id);
    }
    
    // Load base window div
    $(windowE).load("resources/html/core/window-base.html", function () {
        var windowContent = windowE.querySelector(".window-content");

        // Load inner content into the base div
        $(windowContent).load(getWindowContentDir(name),
            function () { // On Content Finished Loading

                // Set window Title
                windowE.querySelector(".window-title").textContent =
                    windowContent.querySelector("meta[data-name='window-title']")?.content;

                // Set content box style
                windowContent.style.cssText =
                    windowContent.querySelector("meta[data-name='window-content-style']")?.content;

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
                    putOnTop(windowE, 0);
                }

                const handlers = {
                    '.minimize': (button) =>
                        minimizeWindow(windowE),
                    '.maximise': (button) =>
                        toggleMaximized(button, windowE),
                    '.close'   : (button) =>
                        closeWindow(windowE),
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
                
                initDragElement(windowE);
                initResizeElement(windowE);

                setActiveWindow(windowE);

                windowsContainerE.dispatchEvent(
                    new CustomEvent('window-spawned', {
                        detail: windowE
                    })
                );
                
                // Retrieve stored scrollTop value after window-spawned callback
                
                windowContent.scrollTop = savedState?.scrollTop ?? 0;
                windowE.dataset.loaded = 'true';
                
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

function closeWindow(windowE) {
    windowOrderList.splice(windowOrderList.indexOf(windowE.id.toString()), 1);

    setTimeout(() => {
        windowsContainerE.dispatchEvent(
            new CustomEvent('window-removed', {
                detail: windowE
            })
        );
        windowE?.remove();
    }, 500);
    playAnimation(windowE, 'close-animation');
}

let storedScrollTop = 0;
function toggleMaximized(button, windowE) {
    const isMaximized = windowE.classList.toggle('window-maximized');
    button.textContent = isMaximized ? '󰖲' : '󰖯';

    if (IsPortrait()) {
        if (isMaximized) // store the scroll state before maximizing.
            storedScrollTop = windowsContainerE.scrollTop;

        windowsContainerE.classList.toggle('scroll', !isMaximized);
        windowsContainerE.scrollTop = 0;
        putOnTop(isMaximized ? windowE : windowsContainerE.firstElementChild, 200,
            ()=> {
                // set the scroll state every frame of un-maximizing.
                if (!isMaximized)
                    windowsContainerE.scrollTop = storedScrollTop;
            });
    }
    else {
        windowE.classList.add('animating');
        windowE.addEventListener('transitionend', () => {
            windowE.classList.remove('animating');
            windowsContainerE.dispatchEvent(
                new CustomEvent('window-state-changed', {
                    detail: windowE
                })
            );
        }, {once: true});
    }
}

function minimizeWindow(windowE) {
    console.warn('minimize window not implemented');
}

// Source - https://stackoverflow.com/a/77288314
// Posted by CodeNStuff
// Retrieved 2026-10-12, License - CC BY-SA 4.0
function putOnTop(win, animTime, onTick) {
    const items = [...windowsContainerE.children];
    const topIdx = items.indexOf(win);
    if (topIdx < 0) return;

    const oldState = items.map(elem => elem.getBoundingClientRect());
    items.forEach((elem, idx) => elem.classList.toggle('top-window', idx === topIdx));
    const newState = items.map(elem => elem.getBoundingClientRect());

    items.map((elem, idx) => {
        const deltaX = oldState[idx].left - newState[idx].left;
        const deltaY = oldState[idx].top - newState[idx].top;

        let anim =  elem.animate(
            [{ transformOrigin: 'top left', transform: `translate(${deltaX}px, ${deltaY}px)` },
                { transformOrigin: 'top left', transform: 'none' }],
            { duration: animTime, easing: 'ease', fill: 'both' }
        );

        // Run the given onTick() function every frame of the put-on-top animation
        function update() {
            onTick?.();

            if (anim.playState === "running") {
                requestAnimationFrame(update);
            }
        }
        requestAnimationFrame(update);
    });
}

function setActiveWindow(window) {
    if (!window) return;
    let windowIndex = windowOrderList.indexOf(window.id.toString());

    if (window.classList.contains('active-window'))
        return;

    document.getElementById(windowOrderList.at(-1))
        ?.classList.remove('active-window');

    if (windowIndex > -1) {
        windowOrderList.splice(windowIndex, 1);
    }

    windowOrderList.push(window.id.toString());
    
    document.getElementById(windowOrderList.at(-1))
        ?.classList.add('active-window');
    
    for (let i = 0; i < windowOrderList.length; i++) {
        let iwindowE = document.getElementById(windowOrderList.at(i));
        if(!iwindowE) return;
        
        iwindowE.style.zIndex = "" + i;
        
        windowsContainerE.dispatchEvent(
            new CustomEvent('window-state-changed', {
                detail: iwindowE
            })
        );
    }
}

// TODO: Desktop icons
// TODO: Implement taskbar icons
// TODO: Minimise button

function initDragElement(window) {
    if (!window) return;

    let windowToMouseOffsetX = 0, windowToMouseOffsetY = 0;
    var element = null;

    var titlebar = getTitlebarTitle(window);

    window.addEventListener('pointerdown', ()=> {
        setActiveWindow(window);
    });

    if (titlebar) {
        titlebar.parentWindow = window;
        titlebar.onpointerdown = dragMouseDown;
    }

    function dragMouseDown(e) {
        if (IsPortrait())
            return;

        element = this.parentWindow;
        setActiveWindow(element);

        e = e || window.event;

        windowToMouseOffsetX = e.clientX - element.getBoundingClientRect().left;
        windowToMouseOffsetY = e.clientY - element.getBoundingClientRect().top;

        document.ontouchend = closeDragElement;
        document.onpointerup = closeDragElement;

        // call a function whenever the cursor moves:
        document.ontouchmove = elementDrag;
        document.onpointermove = elementDrag;
    }

    function elementDrag(e) {
        if (!element) {
            return;
        }

        e = e || window.event;

        // calculate new window position in px:

        let pxTop = e.clientY - windowToMouseOffsetY - desktopScreenRect.top;
        let pxLeft = e.clientX - windowToMouseOffsetX - desktopScreenRect.left;

        // convert px to cqh and cqw:

        let cqhTop = (pxTop / desktopScreenRect.height) * 100;
        let cqwLeft = (pxLeft / desktopScreenRect.width) * 100;

        // restricts the window to only be within the desktop:

        // gets element height and width style values in px
        let elementHeight = parseFloat(getComputedStyle(element).height);
        let elementWidth = parseFloat(getComputedStyle(element).width);

        // converts px to cqh and cqw
        let cqhElementHeight = (elementHeight / desktopScreenRect.height) * 100;
        let cqwElementWidth = (elementWidth / desktopScreenRect.width) * 100;

        // clamps the resizing to be within the desktop screen
        cqhTop = cqhTop.clamp(0, 100 - cqhElementHeight);
        cqwLeft = cqwLeft.clamp(0, 100 - cqwElementWidth);

        element.style.top = cqhTop + 'cqh';
        element.style.left = cqwLeft + 'cqw';
    }

    function closeDragElement() {
        /* stop moving when mouse button is released: */
        document.onpointerup = null;
        document.ontouchend = null;

        document.onpointermove = null;
        document.ontouchmove = null;

        if (element && element.classList.contains('window')) {
            windowsContainerE.dispatchEvent(
                new CustomEvent('window-state-changed', {
                    detail: element
                })
            );
        }
    }
}

function getTitlebarTitle(element) {
    var headerItems = element.getElementsByClassName('window-title');

    if (headerItems.length === 1) {
        return headerItems[0];
    }
    return null;
}

function initResizeElement(windowE) {
    if (!windowE) return;

    var element = null;
    var startX, startY, startWidth, startHeight, startLeft, startTop;
    var cqwStartWidth, cqhStartHeight, cqwStartLeft, cqhStartTop;

    var right = document.createElement('div');
    right.className = 'resizer-right';
    right.classList.add('draggable');

    windowE.appendChild(right);
    right.addEventListener('pointerdown', initDrag, false);
    right.parentWindow = windowE;

    var bottom = document.createElement('div');
    bottom.className = 'resizer-bottom';
    bottom.classList.add('draggable');

    windowE.appendChild(bottom);
    bottom.addEventListener('pointerdown', initDrag, false);
    bottom.parentWindow = windowE;
    
    var left = document.createElement('div');
    left.className = 'resizer-left';
    left.classList.add('draggable');

    windowE.appendChild(left);
    left.addEventListener('pointerdown', initDragInverse, false);
    left.parentWindow = windowE;

    var top = document.createElement('div');
    top.className = 'resizer-top';
    top.classList.add('draggable');

    windowE.appendChild(top);
    top.addEventListener('pointerdown', initDragInverse, false);
    top.parentWindow = windowE;

    var bottomRight = document.createElement('div');
    bottomRight.className = 'resizer-bottomRight';
    windowE.appendChild(bottomRight);
    bottomRight.classList.add('draggable');

    bottomRight.addEventListener('pointerdown', initDrag, false);
    bottomRight.parentWindow = windowE;

    var topLeft = document.createElement("div");
    topLeft.className = "resizer-topLeft";
    windowE.appendChild(topLeft);
    topLeft.classList.add("draggable");

    topLeft.addEventListener("pointerdown", initDragInverse, false);
    topLeft.parentWindow = windowE;

    function initDrag(e) {
        element = this.parentWindow;

        startX = e.clientX;
        startY = e.clientY;
        startWidth = parseInt(
            document.defaultView.getComputedStyle(element).width,
            10
        );
        startHeight = parseInt(
            document.defaultView.getComputedStyle(element).height,
            10
        );
        document.documentElement.addEventListener("pointermove", doDrag, false);
        document.documentElement.addEventListener("pointerup", stopDrag, false);
    }

    function doDrag(e) {
        if (IsPortrait()) {
            let pxHeight = startHeight + e.clientY - startY;
            let cqhHeight = (pxHeight / desktopScreenRect.height) * 100;
            element.style.height = cqhHeight + "cqh";
            return;
        }

        let pxWidth = startWidth + e.clientX - startX;
        let pxHeight = startHeight + e.clientY - startY;

        let cqwWidth = (pxWidth / desktopScreenRect.width) * 100;
        let cqhHeight = (pxHeight / desktopScreenRect.height) * 100;

        // restricts the window to only be within the desktop:

        // gets element top and left style values in px
        let elementTop = parseFloat(getComputedStyle(element).top);
        let elementLeft = parseFloat(getComputedStyle(element).left)

        // converts px to cqh and cqw
        let cqhElementTop = (elementTop / desktopScreenRect.height) * 100;
        let cqwElementLeft = (elementLeft / desktopScreenRect.width) * 100;

        // clamps the resizing to be within the desktop screen
        cqhHeight = cqhHeight.clamp(0, 100 - cqhElementTop);
        cqwWidth = cqwWidth.clamp(0, 100 - cqwElementLeft);

        element.style.width = cqwWidth + "cqw";
        element.style.height = cqhHeight + "cqh";
    }

    function stopDrag() {
        document.documentElement.removeEventListener("pointermove", doDrag, false);
        document.documentElement.removeEventListener("pointerup", stopDrag, false);

        if (element && element.classList.contains('window')) {
            windowsContainerE.dispatchEvent(
                new CustomEvent('window-state-changed', {
                    detail: element
                })
            );
        }
    }

    function initDragInverse(e) {
        element = this.parentWindow;

        startX = e.clientX;
        startY = e.clientY;
        startWidth = parseInt(
            document.defaultView.getComputedStyle(element).width,
            10
        );
        startHeight = parseInt(
            document.defaultView.getComputedStyle(element).height,
            10
        );

        startLeft = parseInt(
            document.defaultView.getComputedStyle(element).left,
            10
        );

        startTop = parseInt(
            document.defaultView.getComputedStyle(element).top,
            10
        );

        cqwStartWidth = (startWidth / desktopScreenRect.width) * 100;
        cqhStartHeight = (startHeight / desktopScreenRect.height) * 100;
        cqwStartLeft = (startLeft / desktopScreenRect.width) * 100;
        cqhStartTop = (startTop / desktopScreenRect.height) * 100;

        document.documentElement.addEventListener("pointermove", doDragInverse, false);
        document.documentElement.addEventListener("pointerup", stopDragInverse, false);
    }

    function doDragInverse(e) {
        if (IsPortrait()) {
            let pxHeight = startHeight + e.clientY - startY;
            let cqhHeight = (pxHeight / desktopScreenRect.height) * 100;
            element.style.height = cqhHeight + "cqh";
            return;
        }

        let width = startWidth - e.clientX + startX;
        let height = startHeight - e.clientY + startY;
        
        // clamps the resizing to be within the desktop screen
        
        const minWidth= parseInt(document.defaultView.getComputedStyle(element).minWidth,10);
        const minHeight= parseInt(document.defaultView.getComputedStyle(element).minHeight,10);

        let top = startTop + e.clientY - startY;
        let left = startLeft + e.clientX - startX;

        top = top.clamp(0, height - minHeight + top);
        left = left.clamp(0, width - minWidth + left);

        let cqhTop = (top / desktopScreenRect.height) * 100;
        let cqwLeft = (left / desktopScreenRect.width) * 100;

        width = width.clamp(0, startLeft + startWidth - left);
        height = height.clamp(0, startTop + startHeight - top);

        let cqwWidth = (width / desktopScreenRect.width) * 100;
        let cqhHeight = (height / desktopScreenRect.height) * 100;
        
        element.style.width = cqwWidth + "cqw";
        element.style.height = cqhHeight + "cqh";
        
        element.style.top = cqhTop + "cqh";
        element.style.left = cqwLeft + "cqw";
    }

    function stopDragInverse() {
        document.documentElement.removeEventListener("pointermove", doDragInverse, false);
        document.documentElement.removeEventListener("pointerup", stopDragInverse, false);

        if (element && element.classList.contains('window')) {
            windowsContainerE.dispatchEvent(
                new CustomEvent('window-state-changed', {
                    detail: element
                })
            );
        }
    }
}

// Animation

const animationClasses = [ "open-animation", "alert-animation", "close-animation" ];

function playAnimation(el, animationClassName) {
    animationClasses.forEach(animationClass => el.classList.remove(animationClass));
    void el.offsetWidth;
    el.classList.add(animationClassName);
}

// Helper

Number.prototype.clamp = function (min, max) {
    return Math.min(Math.max(this, min), max);
};

const desktopQuery = window.matchMedia('(min-width: 640px)');

function updateDesktopClass(e) {
    const classList = document.body.classList;
    classList.toggle('desktop', e.matches);
    classList.toggle('mobile', !e.matches);
}

updateDesktopClass(desktopQuery); // set it on load
desktopQuery.addEventListener('change', updateDesktopClass); // update on resize/rotate