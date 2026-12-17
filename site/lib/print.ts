// Shared control surface for the Alter Ego → Moonwalk print layer (no React, no three.js).
// halftone: 0 → 1 the ink screen grows until it covers the page;
// stars: 0 → 1 a few dots become stars while the rest of the ink lifts;
// fade: 0 → 1 those stars hand over to Moonwalk's own starfield.
export const print = { halftone: 0, stars: 0, fade: 0 };

export const printVisible = () => print.halftone > 0.002 && print.fade < 0.998;
