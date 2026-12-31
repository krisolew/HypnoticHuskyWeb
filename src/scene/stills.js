import { POSES } from '../dog/core/poses.js';
import { dogRect, parseScene } from '../dog/core/scene.js';
import { SCENE } from './size.js';

// The dogs that do not move, by name. The place and the pose are those of the app.
const STILLS = {
  bed: { place: 'bed', pose: 'sleep' },
  bowl: { place: 'bowl', pose: 'eat' },
  pond: { place: 'pond', pose: 'catch' },
  hill: { place: 'hill', pose: 'howl' },
  yard: { place: 'snow', pose: 'sit', point: { x: 620, y: 900 } },
  blanket: { place: 'blanket', pose: 'sit' },
};

// The husky and its friend pull on a rope: the part of the scene that their picture covers, and the ground below each of them.
export const TUG = { x: 515, y: 725, width: 690, height: 360 };
const TUG_GROUND = { friend: { left: 532, right: 848, height: 325 }, husky: { left: 923, right: 1191, height: 268 } };
const TUG_BOTTOM = 1067;
// The rope of the wallpaper, which is hidden meanwhile. The same rectangle as "rope" in the app's scene.json.
const ROPE = { x: 1490, y: 968, width: 274, height: 109 };

const percent = value => `${Number((value * 100).toFixed(3))}%`;
const box = ({ x, y, width, height }) => `left:${percent(x / SCENE.width)};top:${percent(y / SCENE.height)};width:${percent(width / SCENE.width)};height:${percent(height / SCENE.height)}`;

// The ellipse of the app's shadow, a little larger, because it is a gradient here and not blurred.
const shadeBelow = ({ left, right, bottom, size }) => {
  const width = (right - left) * 1.15;
  return box({ x: (left + right) / 2 - width / 2, y: bottom - 1.95 * size, width, height: 3 * size });
};

// Styles that put the pictures into the scene, used while building the pages: { bed: { dog, shade }, ... }
export function stillStyles(sceneJson) {
  const scene = parseScene(sceneJson);
  const stills = Object.fromEntries(Object.entries(STILLS).map(([name, { place, pose, point }]) => {
    const here = scene.places[place];
    const { k } = dogRect(scene, { scale: 1, toScreen: p => p }, { place, point: point ?? here.default });
    const { ax, gy, s, box: [left, top, right, bottom] } = POSES[pose];
    const offset = here.poseOffsets[pose] ?? { x: 0, y: 0 };
    const ground = { x: (point ?? here.default).x + offset.x, y: (point ?? here.default).y + offset.y };
    const unit = s * k; // scene units for each pixel of the picture
    const dog = { x: ground.x - ax * unit, y: ground.y - gy * unit, width: 1152 * unit, height: 864 * unit };

    // The things in front of the dog are cut out of its picture.
    const inside = p => `${percent((p.x - dog.x) / dog.width)} ${percent((p.y - dog.y) / dog.height)}`;
    const holes = here.occluders.map(polygon => [...polygon, polygon[0]].map(inside).join(',') + ',0 0');
    const clip = holes.length ? `;clip-path:polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,${holes.join(',')})` : '';

    const shade = shadeBelow({ left: dog.x + (left + 8) * unit, right: dog.x + (right - 8) * unit, bottom: dog.y + bottom * unit, size: Math.max(8, (bottom - top) * 0.07) * unit });
    return [name, { dog: box(dog) + clip, shade }];
  }));
  const tugShade = ({ left, right, height }) => shadeBelow({ left, right, bottom: TUG_BOTTOM, size: height * 0.07 });
  return { ...stills, friend: { dogs: box(TUG), rope: box(ROPE), friendShade: tugShade(TUG_GROUND.friend), huskyShade: tugShade(TUG_GROUND.husky) } };
}
