import { IsPortrait } from './utils.js'
import { spawnOrFocusWindow, windowListData } from './window/window.js'

export function initDesktopFeatures() {
    initDesktopIcons()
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
    
    const iconsContainer = document.getElementById('desktop-icons-container');

    for (const windowData of Object.entries(windowListData.windows)) {

        let name = windowData[0];
        let iconSrc = windowData[1]["desktop-icon"];
        let iconName = windowData[1]["desktop-name"];
        let iconPosition = windowData[1]["desktop-position"];

        let newIcon = document.createElement("div");
        iconsContainer.appendChild(newIcon);
        
        newIcon.style.gridColumn = iconPosition[0];
        newIcon.style.gridRow = iconPosition[1];
        
        newIcon.id = name + '-desktop-icon';
        newIcon.classList.add('desktop-icon');

        let iconImgE = document.createElement("img");
        newIcon.appendChild(iconImgE);
        iconImgE.src =  iconSrc;
        iconImgE.alt = "Desktop " + name + " icon";
        
        let iconNameE = document.createElement("p");
        newIcon.appendChild(iconNameE);
        iconNameE.innerHTML = iconName;

        newIcon.addEventListener('click', () => spawnOrFocusWindow(name));
    }
}