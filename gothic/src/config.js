// All tweakable values of the Cathedral scene. Sizes are in scene units; y is up.
// The building stands around a vertical axis (x = 0, z = 0). The front (rose window, data inputs) looks towards +z.
export const CONFIG = {
  dataUrl: './data/tracery.json',
  background: '#0f1216',
  ink: '#ffffff',
  opacity: { skeleton: 0.34, supports: 0.6, main: 0.9, dimmed: 0.14 }, // lines
  line: { main: 1.8, thin: 1.1, link: 2 },             // line widths in pixels
  glass: { normal: 0.8, dimmed: 0.14, active: 1 },     // windows of the rose
  // Glass colours, one per part, in the order of "parts" in the data
  partColors: ['#f2b632', '#ee7f45', '#ea5166', '#b268d6', '#5f86f2', '#3fb0e0', '#38b98f', '#a3c644'],
  nave: {
    half: 4.2,             // half of the width between the columns
    bay: 3,                // distance between two rows of columns
    column: 0.16,          // column radius
    spring: 6.4,           // height where the vault starts
    arcade: [2.6, 4.4],    // side arches: where they start, their tip
    gallery: 5,            // horizontal line above the side arches
  },
  rose: {
    centerY: 8.7,
    core: 0.62,            // radius of the centre circle
    inner: [0.8, 2.0],     // ring of parts: from radius, to radius
    outer: [2.12, 3.3],    // ring of components
    rim: [3.42, 3.56],     // two circles that close the window
    gap: 0.045,            // half of the bar between two windows
    archStart: 0.55,       // where the pointed arch starts (0 = bottom of the window, 1 = tip)
  },
  inputs: { width: 1.5, bottom: 0.7, top: 4.5, spread: 2.5 }, // windows for the data sources, below the rose
  filter: { half: 3.75, bottom: 0.3, spring: 3.4, top: 5.6, opacity: 0.13, active: 0.34 }, // planes across the building
  light: {
    y: 2.6,                // height of the beams
    particles: 320,        // per data source
    speed: 0.055,          // share of the way per second
    messy: 0.62, clean: 0.1, // how far the light scatters before the first and after the last filter
    size: 0.36,
    loopY: 0.55,           // height of the way back to the first filter
  },
  supports: {              // flying buttresses = third-party services
    distance: 3.8,         // from the columns to the piers
    joint: 7.6, height: 6.2, // where the arch meets the column; height of the pier
    width: 0.5, pinnacle: 1.2,
  },
  foundation: { height: 0.6, margin: 1.1 },
  camera: { direction: [0.95, 0.3, 1], targetY: 5.6, fov: 34, tall: 1.5, aimShift: 0.3, min: 9 },
};
