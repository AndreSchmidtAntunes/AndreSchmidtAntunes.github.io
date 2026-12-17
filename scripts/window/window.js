import {generateHash, IsPortrait} from "../utils.js";

const desktopScreenE = document.getElementById('screen');

export const windowListData = JSON.parse(await (await fetch('resources/json/window-list.json')).text());

export const windowsContainer = document.getElementById('windows-container');

let windowOrderList = [];

let desktopScreenRect = desktopScreenE.getBoundingClientRect();

const screenResizeObserver = new ResizeObserver((entries) => {
    for (const entry of entries)
        desktopScreenRect = desktopScreenE.getBoundingClientRect();
});
screenResizeObserver.observe(document.body); // TODO: set to viewport

export function spawnOrFocusWindow(name) {
    let windowElement = document.getElementById(generateHash(name).toString());
    
    if (windowElement) {
        setActiveWindow(windowElement);
        playAnimation(windowElement, "alert-animation");
        // playAlertAnimation(windowElement);
    }
    else {
        windowElement = spawnWindow(name);
        playAnimation(windowElement, "open-animation");
    }
}

export function spawnWindow(name) {
    let windowElement = document.createElement('div');
    
    const windowData = windowListData.windows[name];
    if (!windowData || !windowData.content) return;

    const windowContentPath = windowData.content;
    
    console.log(windowData)
    
    windowElement.className = 'window';
    windowElement.id = generateHash(name).toString();

    windowsContainer.appendChild(windowElement);
    
    // Load base window div
    $(windowElement).load("resources/html/core/window-base.html", function () {
        var windowContent = windowElement.querySelector(".window-content");

        // Load inner content into the base div
        $(windowContent).load(windowContentPath,
            function () { // On Content Finished Loading

                // Set window Title
                windowElement.querySelector(".window-title").textContent =
                    windowContent.querySelector('meta[data-name="window-title"]')?.content;

                // Set content box style
                windowContent.style.cssText =
                    windowContent.querySelector('meta[data-name="window-content-style"]')?.content;

                // Set default position ([top left X] [top left Y] [bottom right X] [bottom right Y])
                let defaultStateStr =
                    windowContent.querySelector('meta[data-name="window-default-state"]')?.content;

                if (defaultStateStr) {
                    let defaultState = defaultStateStr.split(" ");

                    windowElement.style.left = defaultState[0] + 'cqw';
                    windowElement.style.top = defaultState[1] + 'cqh';
                    windowElement.style.width = "" + (Number(defaultState[2]) - Number(defaultState[0])) + 'cqw';
                    windowElement.style.height = "" + (Number(defaultState[3]) - Number(defaultState[1])) + 'cqh';
                }

                windowElement.classList.add("draggable");

                if (windowElement === windowsContainer.firstElementChild) {
                    putOnTop(windowElement, 0);
                }

                const handlers = {
                    '.minimize': (button) =>
                        minimizeWindow(windowElement),
                    '.maximise': (button) =>
                        toggleMaximized(button, windowElement),
                    '.close'   : (button) =>
                        closeWindow(windowElement),
                };

                for (const [selector, handler] of Object.entries(handlers)) {
                    const button = windowElement.querySelector(selector);
                    if (button)
                        button.addEventListener('pointerdown',()=>handler(button));
                    else
                        console.warn(`button ${selector} is null while loading window: ${windowElement}`);
                }

                windowsContainer.dispatchEvent(
                    new CustomEvent("window-spawned", {
                        detail: windowElement
                    })
                );
                initDragElement(windowElement);
                initResizeElement(windowElement);

                setActiveWindow(windowElement);
            }
        );
    });

    return windowElement;
}

function closeWindow(windowElement) {
    windowOrderList.splice(windowOrderList.indexOf(windowElement.id.toString()), 1);
    

    setTimeout(() => {
        windowElement.remove();
    }, 500);
    playAnimation(windowElement, "close-animation");
}

let storedScrollTop = 0;
function toggleMaximized(button, windowElement) {
    const isMaximized = windowElement.classList.toggle('window-maximized');
    button.textContent = isMaximized ? '󰖲' : '󰖯';

    if (IsPortrait()) {
        if (isMaximized) // store the scroll state before maximizing.
            storedScrollTop = windowsContainer.scrollTop;

        windowsContainer.classList.toggle('scroll', !isMaximized);
        windowsContainer.scrollTop = 0;
        putOnTop(isMaximized ? windowElement : windowsContainer.firstElementChild, 200,
            ()=> {
                // set the scroll state every frame of un-maximizing.
                if (!isMaximized)
                    windowsContainer.scrollTop = storedScrollTop;
            });
    }
    else {
        windowElement.classList.add('animating');
        windowElement.addEventListener('transitionend', () => {
            windowElement.classList.remove('animating');
        }, {once: true});
    }
}

function minimizeWindow(windowElement) {
    console.warn("minimize window not implemented");
}


// Source - https://stackoverflow.com/a/77288314
// Posted by CodeNStuff
// Retrieved 2026-10-12, License - CC BY-SA 4.0
function putOnTop(win, animTime, onTick) {
    const items = [...windowsContainer.children];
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
        ?.classList.remove("active-window");

    if (windowIndex > -1) {
        windowOrderList.splice(windowIndex, 1);
    }

    windowOrderList.push(window.id.toString());

    for (let i = 0; i < windowOrderList.length; i++) {
        let iWindowElement = document.getElementById(windowOrderList.at(i));
        if(iWindowElement)
            iWindowElement.style.zIndex = "" + i;
        else return;
    }

    document.getElementById(windowOrderList.at(-1))
        ?.classList.add("active-window");
}

// TODO: Desktop icons
// TODO: Implement taskbar icons
// TODO: Minimise button

function initDragElement(window) {
    if (!window) return;

    let windowToMouseOffsetX = 0, windowToMouseOffsetY = 0;
    var element = null;

    var titlebar = getTitlebarTitle(window);

    window.addEventListener("pointerdown", ()=> {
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

        element.style.top = cqhTop + "cqh";
        element.style.left = cqwLeft + "cqw";
    }

    function closeDragElement() {
        /* stop moving when mouse button is released:*/
        document.onpointerup = null;
        document.ontouchend = null;

        document.onpointermove = null;
        document.ontouchmove = null;
    }
}

function getTitlebarTitle(element) {
    var headerItems = element.getElementsByClassName("window-title");

    if (headerItems.length === 1) {
        return headerItems[0];
    }
    return null;
}

function initResizeElement(windowElement) {
    if (!windowElement) return;

    var element = null;
    var startX, startY, startWidth, startHeight, startLeft, startTop;
    var cqwStartWidth, cqhStartHeight, cqwStartLeft, cqhStartTop;

    var right = document.createElement("div");
    right.className = "resizer-right";
    right.classList.add("draggable");

    windowElement.appendChild(right);
    right.addEventListener("pointerdown", initDrag, false);
    right.parentWindow = windowElement;

    var bottom = document.createElement("div");
    bottom.className = "resizer-bottom";
    bottom.classList.add("draggable");

    windowElement.appendChild(bottom);
    bottom.addEventListener("pointerdown", initDrag, false);
    bottom.parentWindow = windowElement;
    
    var left = document.createElement("div");
    left.className = "resizer-left";
    left.classList.add("draggable");

    windowElement.appendChild(left);
    left.addEventListener("pointerdown", initDragInverse, false);
    left.parentWindow = windowElement;

    var top = document.createElement("div");
    top.className = "resizer-top";
    top.classList.add("draggable");

    windowElement.appendChild(top);
    top.addEventListener("pointerdown", initDragInverse, false);
    top.parentWindow = windowElement;

    var bottomRight = document.createElement("div");
    bottomRight.className = "resizer-bottomRight";
    windowElement.appendChild(bottomRight);
    bottomRight.classList.add("draggable");

    bottomRight.addEventListener("pointerdown", initDrag, false);
    bottomRight.parentWindow = windowElement;

    var topLeft = document.createElement("div");
    topLeft.className = "resizer-topLeft";
    windowElement.appendChild(topLeft);
    topLeft.classList.add("draggable");

    topLeft.addEventListener("pointerdown", initDragInverse, false);
    topLeft.parentWindow = windowElement;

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
    }
}


// Animation

const animationClasses = ["open-animation", "alert-animation", "close-animation"];

function playAnimation(el, animationClassName) {
    el.classList.remove(animationClassName);
    animationClasses.forEach(animationClass => el.classList.remove(animationClass));
    
    void el.offsetWidth; // forces a reflow; without this the remove/add gets batched and nothing restarts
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