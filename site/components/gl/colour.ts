// Every GL layer works in display (sRGB) values so it matches the CSS around it exactly:
// no linearisation of hex colours, no output conversion (the Canvas is "linear" + "flat").
// Imported first by every GL module, so it runs before any THREE.Color is created.
// R3F re-applies its own setting per root, so the <Canvas> also carries `legacy`.
import * as THREE from "three";

THREE.ColorManagement.enabled = false;
