// The drawing area in dog units. The anchor of every pose is placed at the origin.
export const STAGE = { width: 1080, height: 900, originX: 530, originY: 865 };

// The dog's window is a little taller than the drawing area, so that the shadow can fade out.
export const WINDOW_HEIGHT = 960;

// Height of the sitting dog in dog units, the reference for its size in the scene.
export const SIT_HEIGHT = 787;

// ax, gy: anchor and ground line in source pixels (1152x864). s: scale to a common dog size.
// The hind feet of paws-up are a little below its ground line, because the ears would not fit into the drawing area.
// eyes: centre and radii, one or two. ang: tilt of the eyes in degrees. box: opaque bounds in source pixels.
// ears (left to right) and paws that can move, at most two each: base x, y, tip x, y, half width, and the angle in
// radians by which the tip turns around the base at full strength. A paw is left out if bending it bends its neighbour.
// folded: the ears in the pictures that show them halfway down and folded back.
// nose, tail: one such part each. The tail turns by the wagging itself, so its angle is 1.
// nod: the whole head goes down while eating and drinking. Centre x, y, a point x, y on the border between the head and
// the front leg behind it, and the angle in radians at full strength.
// breathes: the heights between which breathing fades out downwards. Without it they follow from the size of the drawing.
// shadow: outline of the shadow, for a body that is not level. Without it the shadow is an ellipse along the ground line.
export const POSES = {
  sit: { ax: 540, gy: 829, top: 41, s: 1, breath: 4, hz: 2.1, eyes: [[432, 190, 13, 12], [516.5, 194.5, 15, 12.5]], ang: 0.5, box: [358, 40, 939, 832],
    ears: [[415, 135, 405, 42, 48, -0.2], [563, 140, 580, 48, 48, 0.2]], paws: [[447, 742, 393, 798, 50, 0.2]],
    folded: [[[403, 135, 352, 95, 42, -0.2], [578, 142, 637, 112, 42, 0.2]], [[399, 143, 343, 167, 28, -0.2], [575, 150, 637, 180, 28, 0.2]]] },
  howl: { ax: 479, gy: 834, top: 59, s: 0.93, breath: 6, hz: 3, eyes: null, ang: 0, box: [292, 58, 955, 836],
    ears: [[535, 180, 612, 140, 45, 0.2]], paws: [] },
  stand: { ax: 527, gy: 837, top: 31, s: 0.93, breath: 4, hz: 2.1, eyes: [[341.3, 236.9, 16, 14], [421.9, 196.6, 16, 14]], ang: -26.6, box: [221, 30, 930, 839],
    ears: [[285, 197, 232, 122, 50, -0.2], [420, 122, 400, 32, 50, 0.2]], paws: [[420, 745, 370, 802, 50, 0.2], [550, 770, 508, 826, 52, 0.2]] },
  'play-bow': { ax: 592, gy: 828, top: 44, s: 0.92, breath: 5, hz: 4, eyes: [[374.1, 410.9, 16, 14], [464.5, 414.8, 16, 14]], ang: 2.5, box: [142, 42, 993, 829],
    ears: [[355, 350, 345, 257, 48, -0.2], [508, 352, 522, 260, 48, 0.2]], paws: [[255, 735, 155, 772, 50, 0.18], [450, 770, 350, 812, 50, 0.18]] },
  'belly-up': { ax: 503, gy: 803, top: 100, s: 0.8, breath: 5, hz: 2.6, eyes: [[278.5, 653, 17, 15], [176.7, 614.3, 17, 15]], ang: -159.2, box: [51, 99, 1111, 805],
    ears: [[120, 672, 62, 740, 50, 0.2], [303, 722, 312, 800, 50, -0.2]], paws: [[325, 276, 412, 246, 42, 0.12]],
    shadow: [[70, 740], [190, 775], [312, 818], [400, 765], [470, 665], [600, 625], [720, 580], [900, 580], [1100, 565], [1120, 520], [900, 480], [600, 480], [300, 600], [90, 680]] },
  lie: { ax: 610, gy: 780, top: 89, s: 0.935, breath: 5, hz: 1.8, eyes: [[362, 259, 16, 14], [453, 263, 16, 14]], ang: 2.5, box: [76, 87, 1072, 783],
    ears: [[357, 185, 347, 90, 48, -0.2], [508, 190, 525, 93, 48, 0.2]], paws: [[195, 688, 88, 735, 52, 0.18], [325, 722, 222, 768, 44, 0.16]] },
  sniff: { ax: 590, gy: 738, top: 215, s: 0.95, breath: 4, hz: 2.1, eyes: [[188.5, 571.5, 13, 11]], ang: -16, box: [100, 215, 1078, 741],
    ears: [[216, 485, 181, 406, 40, -0.14]], paws: [[336, 670, 265, 712, 42, 0.18], [533, 676, 484, 728, 48, 0.18]],
    nose: [291, 515, 136, 668, 84, 0.1], tail: [911, 400, 1068, 556, 75, 1] },
  eat: { ax: 590, gy: 742, top: 188, s: 0.95, breath: 4, hz: 2.1, eyes: [[149.3, 496, 6, 8], [205.3, 487.5, 14, 11]], ang: -10, box: [115, 188, 1070, 745],
    ears: [[162, 388, 120, 340, 40, -0.14], [245, 391, 227, 312, 46, 0.14]], paws: [[366, 671, 295, 702, 42, 0.18], [493, 692, 447, 737, 46, 0.18]],
    tail: [935, 350, 1065, 520, 75, 1], nod: [440, 420, 307, 595, 0.1] },
  drink: { ax: 590, gy: 744, top: 165, s: 0.95, breath: 4, hz: 2.1, eyes: [[153.3, 545, 8, 9], [216.7, 543.3, 14, 11]], ang: -8, box: [122, 165, 1080, 748],
    ears: [[160, 433, 130, 378, 40, -0.14], [268, 452, 253, 368, 46, 0.14]], paws: [[356, 667, 279, 706, 42, 0.18], [502, 690, 450, 738, 46, 0.18]],
    tail: [945, 340, 1072, 515, 75, 1], nod: [440, 440, 302, 631, 0.07] },
  'paws-up': { ax: 450, gy: 756, top: 62, s: 1.23, breath: 4, hz: 2.1, breathes: [300, 505], eyes: [[645.5, 176.5, 10, 9], [700, 175.5, 12, 9]], ang: 0, box: [136, 62, 879, 782],
    ears: [[641, 150, 630, 72, 36, -0.2], [735, 148, 737, 66, 38, 0.2]], paws: [], tail: [325, 570, 145, 568, 62, 1],
    shadow: [[215, 775], [320, 806], [440, 800], [590, 778], [600, 748], [460, 732], [300, 742]] },
  squat: { ax: 600, gy: 775, top: 103, s: 0.95, breath: 4, hz: 2.1, eyes: [[971.5, 256.5, 13, 11]], ang: 8, box: [73, 103, 1076, 787],
    ears: [[906, 195, 919, 108, 44, -0.16], [990, 165, 1011, 115, 30, 0.14]], paws: [], tail: [375, 535, 95, 535, 85, 0.6] },
  sleep: { ax: 661, gy: 703, top: 178, s: 0.7, breath: 12, hz: 1.25, eyes: null, ang: 0, box: [75, 177, 1078, 708],
    ears: [[145, 405, 90, 300, 44, -0.16], [388, 355, 385, 235, 58, 0.14]], paws: [[150, 565, 85, 608, 42, 0.18]] },
  // Fishing. In all three the body lies where the same dog of drink and stand has it. The far front paw of the bent
  // dog stays still, because bending it would bend the fish or the splash.
  fish: { ax: 562, gy: 829, top: 369, s: 1.197, breath: 3, hz: 2.1, eyes: [[213.5, 717, 7, 9], [265.5, 714.5, 13, 10]], ang: -8, box: [169, 369, 957, 834],
    ears: [[212, 632, 189, 588, 32, -0.14], [308, 638, 290, 578, 37, 0.14]], paws: [[492, 786, 451, 824, 36, 0.18]],
    tail: [844, 508, 945, 647, 60, 1], nod: [443, 588, 333, 739, 0.07] },
  catch: { ax: 562, gy: 829, top: 366, s: 1.197, breath: 3, hz: 2.1, eyes: [[213, 671, 7, 9], [263.5, 670.5, 13, 10]], ang: -8, box: [137, 366, 955, 834],
    ears: [[215, 590, 192, 544, 32, -0.14], [308, 595, 292, 537, 37, 0.14]], paws: [[492, 786, 451, 824, 36, 0.18]],
    tail: [844, 508, 945, 647, 60, 1] },
  carry: { ax: 562, gy: 829, top: 204, s: 1.197, breath: 3, hz: 2.1, eyes: [[425.5, 343, 12, 11], [494, 331.5, 12, 11]], ang: -10, box: [328, 204, 877, 830],
    ears: [[392, 305, 369, 245, 40, -0.2], [503, 285, 513, 218, 42, 0.2]], paws: [[479, 757, 440, 802, 39, 0.2], [580, 777, 547, 821, 40, 0.2]],
    tail: [780, 440, 835, 315, 75, 1] },
};

// Pictures that replace the usual picture of a pose in one place of the scene. Same fields as above.
export const PICTURES = {
  'lie-in-bed': { ax: 549, gy: 756.5, top: 65, s: 0.9945, breath: 5, hz: 1.8, eyes: [[315.9, 224.3, 13.5, 11.5], [399.8, 227.3, 15, 12]], ang: 2, box: [103, 65, 855, 781],
    ears: [[308, 158, 300, 68, 46, -0.2], [450, 160, 465, 68, 46, 0.2]], paws: [[278, 665, 232, 775, 54, 0.14]] },
  // Only the lower front paw moves. Bending the one on top would bend the leg below it.
  'lie-on-porch': { ax: 610, gy: 788, top: 89, s: 0.935, breath: 5, hz: 1.8, eyes: [[362, 259, 16, 14], [453, 263, 16, 14]], ang: 2.5, box: [171, 88, 1069, 793],
    ears: [[357, 185, 347, 90, 48, -0.2], [508, 190, 525, 93, 48, 0.2]], paws: [[270, 732, 180, 764, 46, 0.16]] },
  // The same body with one paw more, which the rim of the bed hides.
  'sleep-in-bed': POSES.sleep,
};

export const EDGES = {
  sit: ['howl', 'stand', 'lie'],
  howl: ['sit'],
  stand: ['sit', 'play-bow', 'eat', 'drink', 'paws-up', 'squat', 'fish', 'catch', 'sniff'],
  'play-bow': ['stand', 'lie'],
  sniff: ['stand', 'lie'],
  eat: ['stand'],
  drink: ['stand', 'fish'],
  'paws-up': ['stand'],
  squat: ['stand'],
  lie: ['sit', 'sleep', 'belly-up', 'play-bow', 'sniff'],
  'belly-up': ['lie'],
  sleep: ['lie'],
  fish: ['stand', 'drink', 'catch'],
  catch: ['fish', 'carry', 'stand'],
  carry: ['catch'],
};

// The shortest way between two poses, without the starting pose.
export function route(from, to) {
  const paths = [[from]];
  const seen = new Set([from]);
  while (paths.length) {
    const path = paths.shift();
    const last = path.at(-1);
    if (last === to) return path.slice(1);
    for (const next of EDGES[last]) {
      if (seen.has(next)) continue;
      seen.add(next);
      paths.push([...path, next]);
    }
  }
  return [];
}

// Progress of a built-in change at which the next pose replaces the previous one.
export const SWAP = 0.42;

export function builtInDuration(from, to) {
  if (from === 'sleep') return 1200; // waking up is slow
  return to === 'sleep' ? 780 : 620;
}
