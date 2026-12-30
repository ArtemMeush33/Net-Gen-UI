// All tweakable values of the Cathedral scene. Sizes are in scene units; y is up.
// The building stands around a vertical axis (x = 0, z = 0). The front (rose window, data inputs) looks towards +z.
export const CONFIG = {
  dataUrl: './data/tracery.json',
  background: '#0f1216',
  ink: '#ffffff',
  opacity: { skeleton: 0.24, supports: 0.6, main: 0.9, dimmed: 0.14 }, // lines
  line: { main: 1.8, thin: 1.1, link: 2 },             // line widths in pixels
  glass: { normal: 0.07, dimmed: 0.02, active: 0.45 }, // windows of the rose: faint white, brighter when active
  nave: {
    half: 4.2,             // half of the width between the columns
    bay: 3,                // distance between two rows of columns
    column: 0.16,          // column radius
    open: 8.4,             // from here up the columns stand free: no arches, no vault, no roof
    top: 90,               // the columns go up to here and fade out on the way, so they seem to have no end
    fade: 1.6,             // 1 = fades evenly, more = disappears sooner
    arcade: [3.4, 5.5],    // side arches: where they start, their tip
  },
  gallery: { y: 6, width: 1.3 }, // triforium: the level where people stand, above the processes
  end: {                   // round end = the project
    choirBays: 2,          // length of the choir, in bays
    ambulatory: 7,         // distance from the core to the outer edge of the path around it
    outerColumn: 3.4,      // height of the columns between the chapels
    chapel: 1.5, chapelWall: 3, chapelTop: 4.6, // chapel: radius, wall height, tip of the roof
    core: 1.3,             // radius of the project core
  },
  rose: {
    centerY: 10.6,
    core: 0.62,            // radius of the centre circle
    ring: [0.95, 3.3],     // one ring of windows, one per part: from radius, to radius
    rim: 3.5,              // circle that closes the window
    gap: 0.06,            // half of the bar between two windows
    archStart: 0.55,       // where the pointed arch starts (0 = bottom of the window, 1 = tip)
  },
  inputs: { width: 1.5, bottom: 3, top: 6.2, spread: 2.5 }, // windows for the data sources, between the door and the rose
  door: { width: 2, top: 2.6 }, // entrance: starts the Overview
  filter: { half: 3.75, bottom: 0.3, spring: 4.3, top: 5.7, opacity: 0.08, active: 0.34 }, // planes across the building
  light: {
    y: 4.2,                // height of the beams
    particles: 320,        // per data source
    speed: 0.055,          // share of the way per second
    messy: 0.62, clean: 0.1, // how far the light scatters before the first and after the last filter
    size: 0.36,
    loopY: 0.55,           // height of the way back to the first filter
  },
  supports: {              // flying buttresses = third-party services
    distance: 2.4,         // from the chapel wall to the pier
    height: 4,             // height of the pier; the arch goes from here to the tip of the chapel
    width: 0.5, pinnacle: 1,
  },
  foundation: { height: 0.6, margin: 1.1 },
  camera: { direction: [1.35, 0.55, 0.8], targetY: 4.6, fov: 34, tall: 1.5, aimShift: 0.3, size: 15.7, min: 9, back: 17, walkSeconds: 1.8 },
};
