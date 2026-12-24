// Presentation hooks on live rigs. The original leg, foot and hand solvers own the pose.
import {tailor} from './tailor.js';
import {finish} from './surfaces.js';
import {yardSurfaces} from './valley.js';

export function fit(rig) {
  if (!rig?.card) return;
  tailor(rig);
  finish(rig.card.material);
}

export function breathe(rig, dt, still, reach = 0) {
  if (!rig || rig.disposed || !(dt > 0)) return;
  const s = rig.state, amount = s.amount;
  const breath = still ? 0 : Math.sin(s.time * 2.23) * (1 - amount);
  rig.torso.rotation.x += .008 * breath;
  rig.torso.rotation.z = .027 * Math.cos(s.phase * 2 * Math.PI) * amount;
  rig.neck.rotation.x = .017 * breath;
  rig.neck.rotation.z = -rig.torso.rotation.z * .85;
  for (let i = 0; i < 2; ++i) {
    rig.elbows[i].rotation.x -= .11 * (1 - amount);
    rig.arms[i].rotation.z += (i ? 1 : -1) * (.038 + .017 * breath);
  }
  // Ease the action back to the current gait without accumulating elbow drift.
  const mix = still ? 1 : 1 - Math.exp(-dt * 22);
  const r = s.fairReach = (s.fairReach || 0) * (1 - mix) + reach * mix;
  if (r > .001) {
    rig.arms[1].rotation.x += (-1.1 - rig.arms[1].rotation.x) * r;
    rig.elbows[1].rotation.x += (-.65 - rig.elbows[1].rotation.x) * r;
  }
}

// Yard materials are shared across the batched meshes. Match the construction
// swatches once at assembly time so the player's later paint choices stay intact.
const colors = {
  wood: [0x805735,0x99754e,0xc7bda4],
  trim: [0xeee3cc,0xf8f4e7,0x493729],
  walls: [0x95683f,0x788b62,0xe4d5ac,0x9a3c30,0xe8e1cf],
  roof: [0x934336,0x353b3a,0x3c5548,0x506e7c,0x79524b,0x667e6e],
  blue: [0x7fabb7], cream: [0xeae0c7], concrete: [0xaaa998], grass: [0x748b49],
  metal: [0x59615b,0x9baaaa], straw: [0xbfa257,0xc8ad65],
  feed: [0xb99743,0xb58d43,0xb39a51], water: [0x497e88,0x507f89,0x578f9a]
};
const paint = new Map(Object.entries(colors).flatMap(([k,swatches]) => swatches.map(c => [c,k])));
const seen = new WeakSet();
export function clad(group) {
  group.traverse(node => {
    const m = node.material;
    if (!m?.isMeshStandardMaterial || seen.has(m)) return;
    seen.add(m);
    const k = paint.get(m.color.getHex());
    if (k) { yardSurfaces({[k]:m}); m.needsUpdate = true; }
  });
}

// The existing delegated quality button handler persists the preference.
// Re-create the extra choice whenever Settings replaces the panel contents.
export function graphicsOptions(G) {
  const root = document.getElementById('panelRoot');
  function refresh() {
    const high = root.querySelector('button[data-act="quality"][data-k="high"]');
    if (!high || root.querySelector('[data-act="quality"][data-k="maximum"]')) return;
    const maximum = high.cloneNode(false);
    maximum.dataset.k = 'maximum';
    maximum.textContent = 'Maximum';
    maximum.classList.toggle('plain', G.PREFS.quality !== 'maximum');
    maximum.setAttribute('aria-pressed', String(G.PREFS.quality === 'maximum'));
    high.textContent = 'High';
    high.after(maximum);
    const caption = high.parentElement.nextElementSibling;
    if (caption?.matches('p.muted')) caption.append(' Maximum uses native resolution, contact shading and detailed shadows.');
  }
  new MutationObserver(refresh).observe(root,{childList:true,subtree:true});
  refresh();
}
