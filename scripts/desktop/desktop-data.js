import { resourceUrl } from "../resources-url.js";

const response = await fetch(resourceUrl('json/desktop-list.json'));

if (!response.ok) throw new Error(`Could not load desktop data: ${response.status}`);

export const desktopIconData = await response.json();

export function getWindowContentDir(name) {
    return desktopIconData.windows[name]?.content ?? '';
}