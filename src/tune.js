// How every gun does in practice, measured by letting each one fight a crowd and a boss.
// [level it turns up at, damage times this, real strength next to its paper numbers, how good it is against bosses next to crowds]
// The better a gun is, the later it turns up, and its strength follows that level.
export const TUNE = {
  stub: [1, 1.07, 1.23, 1.12], vanguard: [1, 1.01, 1.19, 1.09], twinjack: [9, 0.62, 1.13, 1.45], mule: [6, 0.78, 1.35, 0.81], thumper: [15, 0.83, 1.44, 0.88], nailer: [12, 0.85, 1.26, 0.75],
  mortal: [56, 0.69, 1.53, 0.88], mosquito: [9, 1.05, 1.2, 1.06], locust: [45, 0.78, 1.36, 1.47], sparrow: [5, 0.92, 1.21, 1.06], cloudburst: [30, 1.07, 0.75, 1.08], meridian: [61, 0.9, 1.08, 0.76],
  hayloft: [11, 0.75, 1.21, 1.31], frostbite: [43, 1.13, 1.03, 1.34], whisper: [36, 0.64, 1.4, 0.8], overpass: [64, 0.53, 1.12, 1.09], choker: [17, 0.92, 1.27, 0.82], warhorse: [51, 0.88, 1.19, 0.98],
  hailstone: [21, 1.04, 1.14, 0.9], doorbell: [60, 1.34, 0.96, 0.94], ripper: [48, 0.9, 1.53, 0.67], buzzsaw: [60, 0.81, 1.48, 0.7], kestrel: [9, 0.66, 1.58, 0.99], marrow: [8, 1.13, 1.06, 1.06],
  stormgate: [19, 0.95, 1.03, 1.3], gravedigger: [35, 0.81, 1.38, 0.9], sunspike: [45, 1.28, 0.96, 0.85], twinstub: [21, 0.99, 1.18, 1.11], sparkpin: [61, 0.79, 1.65, 0.77], tallow: [13, 1.06, 1.1, 1.08],
  razorback: [50, 0.87, 1.28, 0.76], corsair: [11, 0.91, 1.14, 1.1], coldsnap: [38, 1.12, 0.92, 1.16], coach: [5, 0.7, 1.47, 1.33], furnace: [17, 0.83, 1.03, 1.41], quadjack: [50, 0.9, 1.04, 1.77],
  needle: [50, 0.66, 1.38, 0.68], lance: [59, 0.68, 1.04, 1.05], haymaker: [39, 0.75, 1.29, 0.88], undertaker: [63, 0.84, 1.16, 0.85], swarmer: [33, 1.11, 1.1, 0.79], prism: [40, 1.01, 1.43, 0.76],
  coilgun: [50, 0.96, 1.44, 0.74], inferno: [62, 1.69, 0.92, 0.97], wasp: [1, 1.34, 1.14, 1.06], halberd: [16, 0.88, 1.21, 0.92], longlight: [17, 0.6, 1.24, 0.81], cinder: [36, 1.55, 0.92, 0.91],
  sidewinder: [3, 1.18, 1.14, 1.09], verdict: [36, 0.79, 1.34, 1.23], ember: [53, 1.36, 1.03, 0.85], buzzcut: [20, 0.94, 1.05, 1.14], cicada: [58, 0.95, 1.01, 1.07], longmarch: [30, 0.81, 1.36, 0.79],
  palisade: [45, 0.9, 1.2, 0.88], sawtooth: [6, 0.83, 1.21, 1.2], slugger: [29, 0.8, 1.11, 1.01], thunderhead: [63, 1.03, 1.03, 1.22], broadside: [47, 0.62, 0.92, 1.23], lastword: [73, 0.32, 1.16, 0.83],
  anvil: [39, 0.78, 1.21, 0.82], landslide: [72, 0.9, 1.23, 0.89], sledge: [43, 0.89, 1.06, 1.09], permafrost: [44, 2.08, 0.93, 0.79], stormcaller: [56, 1.01, 1.81, 0.59], starfall: [67, 1.29, 1.01, 0.79],
  rattler: [6, 1.01, 1.17, 1.08], breacher: [2, 0.87, 1.23, 1.12], ironrail: [35, 0.62, 0.84, 1.44], arc: [39, 1.2, 1.67, 0.72], hushpin: [9, 0.97, 1.35, 1.1], flaregun: [49, 0.59, 1.43, 1.79],
  hornet: [4, 1.02, 1.16, 1.01], switchblade: [27, 1.01, 0.81, 1.09], patrolman: [3, 0.93, 1.2, 1.08], tusk: [26, 0.93, 1.09, 1.19], redoubt: [52, 1.07, 0.86, 1.23], livewire: [42, 0.7, 1.27, 1.1],
  mauler: [33, 0.98, 0.97, 1.31], deerfield: [13, 0.61, 1.66, 0.71], vigil: [60, 0.66, 1.12, 0.84], ploughman: [10, 0.81, 1.39, 0.8], tempest: [53, 0.84, 1.32, 0.95], backhand: [12, 0.82, 1.25, 1.07],
  popcorn: [50, 1.21, 1.02, 0.89], bilegun: [46, 1.46, 1.67, 1.01], heatray: [57, 0.99, 1.18, 0.65], undertow: [68, 1.38, 0.83, 1.07],
};
