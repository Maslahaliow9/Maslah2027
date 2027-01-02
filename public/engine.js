// Loads the 3D engine (three.js, MIT licence), then the game.
import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';
window.THREE = THREE;
window.mergeGeometries = mergeGeometries;
// A phone that has not installed the game only sees the install screen, so nothing else is loaded.
if (!document.body.classList.contains('gate')) for (const src of ['/bodies.js', '/shops.js', '/world.js', '/game.js', '/places.js', '/lands.js', '/tunes.js', '/life.js', '/app.js']) { const s = document.createElement('script'); s.src = src; s.async = false; document.body.append(s); }
