import { IsPortrait, openInNewTab } from './utils.js'
import { spawnOrFocusWindow } from './window/window.js'

const desktopIconData = JSON.parse(await (await fetch('resources/json/window-list.json')).text());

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

    const iconsContainer = document.getElementById('desktop-icons-container');

    for (const windowData of Object.entries(desktopIconData.windows)) {

        let name = windowData[0];
        
        let contentDir = windowData[1]["content"];
        
        let iconSrc = windowData[1]["desktop-icon"];
        let iconDesktopName = windowData[1]["desktop-name"];
        let iconPosition = windowData[1]["desktop-position"];

        let newIconE = document.createElement("div");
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
}

function setDpr() { // Gives CSS access to device pixel ratio
    document.documentElement.style.setProperty("--devicePixelRatio", devicePixelRatio);
}
addEventListener("resize", setDpr);
setDpr();