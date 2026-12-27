import { IsPortrait } from './utils.js'
import { spawnOrFocusWindow } from './window/window.js'

const desktopIconData = JSON.parse(await (await fetch('resources/json/desktop-list.json')).text());

let windowContentDirectoryDictionary = {};

export function getWindowContentDir(name) {
    return Object.hasOwn(windowContentDirectoryDictionary, name) ? windowContentDirectoryDictionary[name] : "";
}

export function initDesktopFeatures() {
    initDesktopIcons();
    initDesktopClock();
}

const mql = window.matchMedia("(orientation: portrait)");

mql.addEventListener("change", (e) => {
    updateDesktopClock();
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
    const iconsContainer = document.getElementById('desktop-icons-container');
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
    for (const windowData of Object.entries(desktopIconData.windows)) {

        let name = windowData[0];
        
        let contentDir = windowData[1]["content"];
        
        let iconSrc = windowData[1]["desktop-icon"];
        let iconDesktopName = windowData[1]["desktop-name"];
        let iconPosition = windowData[1]["desktop-position"];

        let newIconE = document.createElement("button");
        newIconE.type = "button";
        newIconE.tabIndex = 0;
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
        iconImgE.src = iconSrc;
        iconImgE.alt = "Desktop " + name + " icon";


        let iconNameE = document.createElement("p");
        newIconE.appendChild(iconNameE);
        iconNameE.innerHTML = iconDesktopName;

        windowContentDirectoryDictionary[name] = contentDir;

        newIconE.addEventListener('click', () => spawnOrFocusWindow(name));
    }

    // Icons that link to external sites
    for (const linkData of Object.entries(desktopIconData.links)) {
        
        let name = linkData[0];
        let url = linkData[1]["url"];
        let iconSrc = linkData[1]["desktop-icon"];
        let iconDesktopName = linkData[1]["desktop-name"];
        let iconPosition = linkData[1]["desktop-position"];

        let newIconE = document.createElement("a");
        iconsContainer.appendChild(newIconE);
        newIconE.classList.add('desktop-icon');
        newIconE.classList.add('desktop-link-icon');


        newIconE.href = url;
        newIconE.target = "_blank";
        newIconE.rel = "noopener noreferrer";
        newIconE.title = iconDesktopName;
        
        newIconE.style.gridArea = iconPosition;
        newIconE.id = name + '-desktop-icon';
        
        let iconImgContainerE = document.createElement("div");
        newIconE.appendChild(iconImgContainerE);

        iconImgContainerE.classList.add('desktop-icon-img');
        
        let iconImgE = document.createElement("img");
        iconImgContainerE.appendChild(iconImgE);
        iconImgE.src = iconSrc;
        iconImgE.alt = "Desktop " + name + " icon";


        let iconNameE = document.createElement("p");
        newIconE.appendChild(iconNameE);
        iconNameE.innerHTML = iconDesktopName;
    }
    
    // Sorts desktop icons in the DOM from left to right, top to bottom.
    const icons = Array.from(iconsContainer.querySelectorAll('.desktop-icon'));
    icons.sort((a, b) => {
        const aRect = a.getBoundingClientRect();
        const bRect = b.getBoundingClientRect();
        return aRect.top - bRect.top || aRect.left - bRect.left;
    });
    icons.forEach(icon => iconsContainer.appendChild(icon));
}

function setDpr() { // Gives CSS access to device pixel ratio
    document.documentElement.style.setProperty("--devicePixelRatio", devicePixelRatio);
}
addEventListener("resize", setDpr);
setDpr();