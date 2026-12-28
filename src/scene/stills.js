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

const percent = value => `${Number((value * 100).toFixed(3))}%`;
const box = ({ x, y, width, height }) => `left:${percent(x / SCENE.width)};top:${percent(y / SCENE.height)};width:${percent(width / SCENE.width)};height:${percent(height / SCENE.height)}`;

// Styles that put the pictures into the scene, used while building the pages: { bed: { dog, shade }, ... }
export function stillStyles(sceneJson) {
  const scene = parseScene(sceneJson);
  return Object.fromEntries(Object.entries(STILLS).map(([name, { place, pose, point }]) => {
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

    // The ellipse of the app's shadow, a little larger, because it is a gradient here and not blurred.
    const size = Math.max(8, (bottom - top) * 0.07) * unit;
    const width = (right - left - 16) * unit * 1.15;
    const shade = { x: dog.x + ((left + right) / 2) * unit - width / 2, y: dog.y + bottom * unit - 0.45 * size - 1.5 * size, width, height: 3 * size };
    return [name, { dog: box(dog) + clip, shade: box(shade) }];
  }));
}
