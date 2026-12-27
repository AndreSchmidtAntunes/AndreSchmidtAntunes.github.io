import { IsPortrait } from "../utils.js";

const desktopScreenE = document.getElementById('screen');

function getDesktopScreenRect() {
    return desktopScreenE.getBoundingClientRect();
}

export function initWindowInteractions(windowE, windowsContainerE, setActiveWindow) {
    initDragElement(windowE, windowsContainerE, setActiveWindow);
    initResizeElement(windowE, windowsContainerE);
}

function initDragElement(windowE, windowsContainerE, setActiveWindow) {
    if (!windowE) return;

    let windowToMouseOffsetX = 0, windowToMouseOffsetY = 0;
    var element = null;

    var titlebar = getTitlebarTitle(windowE);

    windowE.addEventListener('pointerdown', () => {
        setActiveWindow(windowE);
    });

    if (titlebar) {
        titlebar.parentWindow = windowE;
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

        document.ontouchmove = elementDrag;
        document.onpointermove = elementDrag;
    }

    function elementDrag(e) {
        if (!element) {
            return;
        }

        e = e || window.event;
        const desktopScreenRect = getDesktopScreenRect();

        let pxTop = e.clientY - windowToMouseOffsetY - desktopScreenRect.top;
        let pxLeft = e.clientX - windowToMouseOffsetX - desktopScreenRect.left;

        let cqhTop = (pxTop / desktopScreenRect.height) * 100;
        let cqwLeft = (pxLeft / desktopScreenRect.width) * 100;

        let elementHeight = parseFloat(getComputedStyle(element).height);
        let elementWidth = parseFloat(getComputedStyle(element).width);

        let cqhElementHeight = (elementHeight / desktopScreenRect.height) * 100;
        let cqwElementWidth = (elementWidth / desktopScreenRect.width) * 100;

        cqhTop = clamp(cqhTop, 0, 100 - cqhElementHeight);
        cqwLeft = clamp(cqwLeft, 0, 100 - cqwElementWidth);

        element.style.top = cqhTop + 'cqh';
        element.style.left = cqwLeft + 'cqw';
    }

    function closeDragElement() {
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

function initResizeElement(windowE, windowsContainerE) {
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
        const desktopScreenRect = getDesktopScreenRect();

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

        let elementTop = parseFloat(getComputedStyle(element).top);
        let elementLeft = parseFloat(getComputedStyle(element).left);

        let cqhElementTop = (elementTop / desktopScreenRect.height) * 100;
        let cqwElementLeft = (elementLeft / desktopScreenRect.width) * 100;

        cqhHeight = clamp(cqhHeight, 0, 100 - cqhElementTop);
        cqwWidth = clamp(cqwWidth, 0, 100 - cqwElementLeft);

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

        const desktopScreenRect = getDesktopScreenRect();
        cqwStartWidth = (startWidth / desktopScreenRect.width) * 100;
        cqhStartHeight = (startHeight / desktopScreenRect.height) * 100;
        cqwStartLeft = (startLeft / desktopScreenRect.width) * 100;
        cqhStartTop = (startTop / desktopScreenRect.height) * 100;

        document.documentElement.addEventListener("pointermove", doDragInverse, false);
        document.documentElement.addEventListener("pointerup", stopDragInverse, false);
    }

    function doDragInverse(e) {
        const desktopScreenRect = getDesktopScreenRect();

        if (IsPortrait()) {
            let pxHeight = startHeight + e.clientY - startY;
            let cqhHeight = (pxHeight / desktopScreenRect.height) * 100;
            element.style.height = cqhHeight + "cqh";
            return;
        }

        let width = startWidth - e.clientX + startX;
        let height = startHeight - e.clientY + startY;

        const minWidth = parseInt(document.defaultView.getComputedStyle(element).minWidth, 10);
        const minHeight = parseInt(document.defaultView.getComputedStyle(element).minHeight, 10);

        let top = startTop + e.clientY - startY;
        let left = startLeft + e.clientX - startX;

        top = clamp(top, 0, height - minHeight + top);
        left = clamp(left, 0, width - minWidth + left);

        let cqhTop = (top / desktopScreenRect.height) * 100;
        let cqwLeft = (left / desktopScreenRect.width) * 100;

        width = clamp(width, 0, startLeft + startWidth - left);
        height = clamp(height, 0, startTop + startHeight - top);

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

function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}