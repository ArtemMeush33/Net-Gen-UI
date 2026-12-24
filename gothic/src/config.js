// All tweakable values of the Gothic scene. Sizes are in scene units; y is up.
export const CONFIG = {
  background: '#f4f3ef',
  line: '#22242a',        // main lines
  faint: '#b9b8b1',       // helper lines
  foundation: { width: 10, depth: 5, height: 0.6 }, // base and settings, always at the bottom
  rose: { radius: 2.4, centerY: 6, segments: 128 }, // the whole window is the project core
  axisTop: 11,            // how far up the structure can grow for now
  camera: { position: [11, 9, 22], target: [0, 5, 0], fov: 40, minDistance: 6, maxDistance: 45 },
};
