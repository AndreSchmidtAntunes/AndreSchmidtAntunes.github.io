import { initDesktopFeatures } from './desktop.js'
import { initDeskLayers } from './desk.js'

import { windowsContainerE, spawnWindow } from './window/window.js'
import { initContent } from './window/content/content.js'

initDeskLayers();
initDesktopFeatures();
initContent(windowsContainerE);

spawnWindow('spout');