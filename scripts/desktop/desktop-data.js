import { resourceUrl } from "../resources-url.js";

const response = await fetch(resourceUrl('json/desktop-list.json'));

if (!response.ok) throw new Error(`Could not load desktop data: ${response.status}`);

const desktopIconData = await response.json();

const isHtml = path => /\.(html?|xhtml|shtml)$/i.test(path);
const isImage = path => /\.(ico|png|webp|jxl|jpe?g|bmp)$/i.test(path);
const noFileExtension = path => !/\.[^./]+$/.test(path);

function windowContentPath(name) {
    const content = getWindowDataItem(name, 'content');

    if (isHtml(content)) return content;
    if (noFileExtension(content)) return `${content.replace(/\/$/, '')}/content.html`;

    return undefined;
}

function windowIconPath(name) {
    const icon = getData(name, 'windows')['desktop-icon'];

    if (icon && isImage(icon)) return icon;
    if (icon) console.error(`window: "${name}" has an invalid "desktop-icon"`);

    return windowContentPath(name).replace(/[^/]*$/, 'icon.webp');
}

function windowNameList() {
    return Object.keys(desktopIconData.windows);
}
function desktopLinkNameList() {
    return Object.keys(desktopIconData.links);
}

function windowDesktopName(name) {
    return getData(name, 'windows')['desktop-name'];
}

function windowDesktopGridPosition(name, mobile = false) {
    return getData(name, 'windows')[mobile ? 'desktop-mobile-position' : 'desktop-position'];
}

function desktopLinkIconPath(name) {
    const icon = getData(name, 'links')['desktop-icon'];

    if (icon && isImage(icon)) return icon;
    if (icon) console.error(`desktop link: "${name}" has an invalid "desktop-icon"`);

    return windowContentPath(name).replace(/[^/]*$/, 'icon.webp');
}

function desktopLinkUrl(name) {
    return getData(name, 'links')['url'];
}

function desktopLinkDesktopName(name) {
    return getData(name, 'links')['desktop-name'];
}

function desktopLinkDesktopGridPosition(name, mobile = false) {
    return getData(name, 'links')[mobile ? 'desktop-mobile-position' : 'desktop-position'];
}

function getWindowDataItem(name, item) {
    const value = getData(name, 'windows')[item];
    if (!value)
        throw new Error(`window: "${name}" does not have a "${item}" property in desktop-list.json`);
    return value;
}

function getData(name, type) {
    const data = desktopIconData[type][name];
    if (!data)
        throw new Error(`${type}: "${name}" was not found in desktop-list.json`);
    return data;
}

export const desktopData = {
    windowContentPath,
    windowIconPath,
    windowNameList,
    linkNameList: desktopLinkNameList,
    windowDesktopName,
    windowGridPosition: windowDesktopGridPosition,
    linkIconPath: desktopLinkIconPath,
    linkUrl: desktopLinkUrl,
    linkDesktopName: desktopLinkDesktopName,
    linkGridPosition: desktopLinkDesktopGridPosition,
};