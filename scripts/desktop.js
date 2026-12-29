import {IsPortrait, onOrientationChanged } from './utils.js'
import { initWindowManager, spawnOrFocusWindow } from './window/window-manager.js'

import { resourceUrl } from './resources-url.js'

import { desktopData } from './desktop/desktop-data.js'

const iconsContainer = document.getElementById('desktop-icons-container');

export async function initDesktopFeatures() {
    initDesktopIcons();
    initDesktopClock();

    await Promise.all([
        initWindowManager(),
        ...Array.from(document.querySelectorAll('#wallpaper, #desktop-icons-container img, img[data-startup-src]'), waitForImage)
    ]);
}

function waitForImage(image) {
    if (image.complete) return decodeImage(image);

    return new Promise(resolve => {
        let finished = false;
        const finishLoading = () => {
            if (finished) return;
            finished = true;
            decodeImage(image).then(resolve);
        };

        image.addEventListener('load', finishLoading, { once: true });
        image.addEventListener('error', finishLoading, { once: true });
        if (image.complete) finishLoading();
    });
}

function decodeImage(image) {
    return typeof image.decode === 'function'
        ? image.decode().catch(() => {})
        : Promise.resolve();
}

onOrientationChanged(() => {
    updateDesktopClock();
    updateDesktopIcons();
});

function initDesktopClock() {
    updateDesktopClock();
    const remaining = 1000 - new Date().getMilliseconds();

    // wait until the next exact second to start a 1-second update loop of the current time
    setTimeout(() => {
        setInterval(() => updateDesktopClock(), 1000);
    }, remaining);
}

function updateDesktopClock() {
    let date = new Date();

    function resolveTimeText(value) {
        return (value <= 9 ? "0" : "") + value.toString();
    }

    let h = resolveTimeText(date.getHours())
    let m = resolveTimeText(date.getMinutes())
    let s = resolveTimeText(date.getSeconds())

    let timeStr = h + ':' + m;

    if (!IsPortrait())
        timeStr += ':' + s;

    document.getElementById('taskbar-clock-p').innerHTML = timeStr;
}

export function initDesktopIcons() {

    // Arrow key inputs for keyboard icon selection
    iconsContainer.addEventListener('keydown', (event) => {
        const directions = {
            ArrowUp: { x: 0, y: -1 },
            ArrowRight: { x: 1, y: 0 },
            ArrowDown: { x: 0, y: 1 },
            ArrowLeft: { x: -1, y: 0 }
        };
        const direction = directions[event.key];
        const currentIcon = event.target.closest('.desktop-icon');

        if (!direction || !currentIcon)
            return;

        event.preventDefault();

        const currentRect = currentIcon.getBoundingClientRect();
        const currentCenterX = currentRect.left + currentRect.width / 2;
        const currentCenterY = currentRect.top + currentRect.height / 2;
        const candidates = Array.from(iconsContainer.querySelectorAll('.desktop-icon'))
            .filter(icon => icon !== currentIcon)
            .map(icon => {
                const rect = icon.getBoundingClientRect();
                const deltaX = rect.left + rect.width / 2 - currentCenterX;
                const deltaY = rect.top + rect.height / 2 - currentCenterY;
                const primaryDistance = direction.x ? direction.x * deltaX : direction.y * deltaY;

                if (primaryDistance <= 0)
                    return null;

                const overlapsPerpendicularAxis = direction.x
                    ? currentRect.bottom > rect.top && currentRect.top < rect.bottom
                    : currentRect.right > rect.left && currentRect.left < rect.right;

                return {
                    icon,
                    primaryDistance,
                    secondaryDistance: direction.x ? Math.abs(deltaY) : Math.abs(deltaX),
                    overlapsPerpendicularAxis
                };
            })
            .filter(Boolean);

        const alignedCandidates = candidates.filter(candidate => candidate.overlapsPerpendicularAxis);
        const nearestCandidates = alignedCandidates.length ? alignedCandidates : candidates;
        nearestCandidates.sort((a, b) => a.primaryDistance - b.primaryDistance || a.secondaryDistance - b.secondaryDistance);
        nearestCandidates[0]?.icon.focus();
    });
    
    // Icons that open windows
    for (const name of desktopData.windowNameList()) {
        
        let iconSrc = desktopData.windowIconPath(name);
        let iconDesktopName = desktopData.windowDesktopName(name);
        let iconPosition = desktopData.windowGridPosition(name);

        let newIconE = document.createElement("button");
        newIconE.type = "button";
        newIconE.tabIndex = 0;
        newIconE.dataset.name = name;
        newIconE.dataset.type = 'windows';
        iconsContainer.appendChild(newIconE);

        newIconE.style.gridArea = iconPosition;

        newIconE.id = name + '-desktop-icon';
        newIconE.classList.add('desktop-icon');
        newIconE.title = iconDesktopName;

        let iconImgContainerE = document.createElement("div");
        newIconE.appendChild(iconImgContainerE);

        iconImgContainerE.classList.add('desktop-icon-img');

        let iconImgE = document.createElement("img");
        iconImgContainerE.appendChild(iconImgE);
        iconImgE.src = resourceUrl(iconSrc).href;
        iconImgE.alt = "Desktop " + name + " icon";
        
        let iconNameE = document.createElement("p");
        newIconE.appendChild(iconNameE);
        iconNameE.innerHTML = iconDesktopName;

        newIconE.addEventListener('click', () => spawnOrFocusWindow(name));
    }

    // Icons that link to external sites
    for (const name of desktopData.linkNameList()) {
        
        let url = desktopData.linkUrl(name);
        let iconSrc = desktopData.linkIconPath(name);
        let iconDesktopName = desktopData.linkDesktopName(name);
        let iconPosition = desktopData.linkGridPosition(name);

        let newIconE = document.createElement("a");
        iconsContainer.appendChild(newIconE);
        newIconE.classList.add('desktop-icon');
        newIconE.classList.add('desktop-link-icon');


        newIconE.href = url;
        newIconE.target = "_blank";
        newIconE.rel = "noopener noreferrer";
        newIconE.title = iconDesktopName;
        newIconE.dataset.name = name;
        newIconE.dataset.type = 'links';
        
        newIconE.style.gridArea = iconPosition;
        newIconE.id = name + '-desktop-icon';
        
        let iconImgContainerE = document.createElement("div");
        newIconE.appendChild(iconImgContainerE);

        iconImgContainerE.classList.add('desktop-icon-img');
        
        let iconImgE = document.createElement("img");
        iconImgContainerE.appendChild(iconImgE);
        iconImgE.src = resourceUrl(iconSrc).href;
        iconImgE.alt = "Desktop " + name + " icon";


        let iconNameE = document.createElement("p");
        newIconE.appendChild(iconNameE);
        iconNameE.innerHTML = iconDesktopName;
    }
    
    updateDesktopIcons();
}

function updateDesktopIcons() {
    const icons = Array.from(iconsContainer.querySelectorAll('.desktop-icon'));
    const isPortrait = IsPortrait();

    for (const icon of icons) {
        const name = icon.dataset.name;
        const type = icon.dataset.type;
        
        if (type === 'windows') {
            icon.style.gridArea = desktopData.windowGridPosition(name, isPortrait);
        }
        else { // 'links'
            icon.style.gridArea = desktopData.linkGridPosition(name, isPortrait);
        }
    }

    // Sorts desktop icons in the DOM from left to right, top to bottom.
    icons.sort((a, b) => {
        const aRect = a.getBoundingClientRect();
        const bRect = b.getBoundingClientRect();
        return aRect.top - bRect.top || aRect.left - bRect.left;
    });
    icons.forEach(icon => iconsContainer.appendChild(icon));
}