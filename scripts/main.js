import { initDesktopFeatures } from './desktop.js'
import { initDeskLayers } from './desk.js'

import { windowsContainerE } from './window/window.js'
import { initContent } from './window/content/content.js'
import {initWindowDataManager} from "./window/window-data-manager.js";
import { initSiteScale } from './site-scale.js';

initSiteScale(document.getElementById('screen'));
initDeskLayers();
initDesktopFeatures();
initContent(windowsContainerE);
initWindowDataManager(windowsContainerE);