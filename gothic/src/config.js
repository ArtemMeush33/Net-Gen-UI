// All tweakable values of the Cathedral scene. Sizes are in scene units; y is up.
export const CONFIG = {
  dataUrl: './data/tracery.json',
  background: '#f4f3ef',
  ink: '#22242a',          // tracery and supports
  faint: '#b9b8b1',        // helper lines and dimmed supports
  line: { main: 2.6, thin: 1.4, link: 2 }, // line widths in pixels
  glass: { normal: 0.72, dimmed: 0.12, active: 0.95 }, // opacity of the windows
  floorLight: 0.2,         // strength of the coloured light on the foundation, as a share of the glass opacity
  // Glass colours, one per part, in the order of "parts" in the data
  partColors: ['#e0a21b', '#d2622a', '#b3263a', '#8a3a8f', '#2b4ea8', '#1f86b5', '#1f8a6d', '#7a9a2e'],
  rose: {
    centerY: 6.4,
    core: 0.62,            // radius of the centre circle
    inner: [0.8, 2.0],     // ring of parts: from radius, to radius
    outer: [2.12, 3.3],    // ring of components
    rim: [3.42, 3.58],     // two circles that close the window
    gap: 0.045,            // half of the stone bar between two windows
    archStart: 0.55,       // where the pointed arch starts (0 = bottom of the window, 1 = tip)
  },
  supports: {              // flying buttresses = third-party services
    firstX: 5.4, stepX: 1.9, // distance of the piers from the centre
    stepZ: 1.7,            // how far the piers spread in depth
    width: 0.5, drop: 0.7, // pier width; how much lower the pier is than the point it supports
    pinnacle: 1.1,         // height of the spire on a pier
  },
  foundation: { height: 0.6, margin: 1, front: 6.6, back: -3 },
  light: 0.62,             // how far forward the light falls per unit of height
  camera: { direction: [0.38, 0.2, 1], target: [0, 4.6, 0.6], fov: 32, fit: 1.3 },
};
