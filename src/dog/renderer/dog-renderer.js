import { PICTURES, POSES, STAGE, SWAP } from '../core/poses.js';

const VERTEX = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';

// Ported from the approved prototype: deforms a still image to breathe, blink, wag, open its mouth and move its head, ears, paws and nose.
const DOG = `precision highp float;varying vec2 v;uniform sampler2D T,HD,ED;
uniform vec4 folded;uniform float fold;   // folded ears: x, y and size of a picture in the pose, and which one is shown, 0 for none
uniform vec4 cell;uniform vec3 cells;uniform float mouth;   // one picture of the mouth: x, y and size. All of them: columns, rows and the last one
uniform vec4 N;uniform float nod;   // centre of the nodding head, a point on its border and the angle
uniform vec2 anchor,sq,breathes;uniform float scale,breath,wag,head,blink,alpha,ang;uniform vec4 e1,e2;uniform int kind;uniform vec3 tint;
uniform vec4 L[6];uniform vec2 K[6];   // nose, tail, ears and paws: base and tip, half width and angle
vec2 rot(vec2 p,vec2 c,float a){float s=sin(a),k=cos(a);p-=c;return c+vec2(k*p.x+s*p.y,-s*p.x+k*p.y);}
// Turns the part around the line from base to tip, blending into the rest at the base and at the sides.
vec2 bend(vec2 p,vec4 l,vec2 k){if(k.y==0.)return p;vec2 d=l.zw-l.xy,o=p-l.xy;float n=length(d);d/=n;
  float along=dot(o,d)/n,across=abs(dot(o,vec2(-d.y,d.x)))/k.x;
  return rot(p,l.xy,k.y*smoothstep(0.,.55,along)*(1.-smoothstep(1.15,1.45,along))*(1.-smoothstep(.85,1.3,across)));}
// Turns everything on the left of the border. It blends into the neck widely, but hardly at the leg behind the muzzle.
vec2 nodded(vec2 p){float w=14.+.35*max(0.,N.w-75.-p.y);return rot(p,N.xy,-nod*smoothstep(-w,w,dot(p-N.zw,vec2(-.812,-.584))));}
vec4 cellAt(vec2 l,float i){return texture2D(HD,(vec2(mod(i,cells.x),floor(i/cells.x))*cell.zw+clamp(l,vec2(.5),cell.zw-.5))/(cells.xy*cell.zw));}
vec4 face(vec2 p){vec2 l=p-cell.xy;
  if(cells.z>0.&&l.x>0.&&l.y>0.&&l.x<cell.z&&l.y<cell.w){float i=min(floor(mouth),cells.z-1.);return mix(cellAt(l,i),cellAt(l,i+1.),mouth-i);}
  vec2 u=p/vec2(1152.,864.);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec4(0.);return texture2D(T,u);}
// The upper row shows the ears, the lower one where they replace the head.
vec4 tex(vec2 p){vec4 c=face(p);vec2 l=p-folded.xy;
  if(fold==0.||l.x<0.||l.y<0.||l.x>folded.z||l.y>folded.w)return c;
  l=clamp(l,vec2(.5),folded.zw-.5)+vec2((fold-1.)*folded.z,0.);
  return mix(c,texture2D(ED,l/(2.*folded.zw)),texture2D(ED,(l+vec2(0.,folded.w))/(2.*folded.zw)).a);}
vec4 eye(vec4 col,vec2 p,vec4 e){
  vec2 X=vec2(cos(ang),sin(ang)),Y=vec2(-X.y,X.x),r=e.zw;vec2 l=vec2(dot(p-e.xy,X),dot(p-e.xy,Y));
  vec2 d=l/r;float in_=1.-smoothstep(.86,1.02,length(d));if(in_<=0.||blink<=0.)return col;
  float lid=mix(-r.y,r.y*(.55-.5*d.x*d.x),blink);
  vec4 fur=tex(e.xy+X*l.x+Y*(-r.y-2.-(l.y+r.y)*.35));fur.rgb*=mix(1.,.8,smoothstep(-r.y,lid,l.y));
  vec4 o=col;
  if(blink>.75)o=mix(o,tex(e.xy+X*l.x+Y*(r.y+2.+(r.y-l.y)*.25)),smoothstep(.75,1.,blink)*step(lid,l.y));
  o=mix(o,fur,1.-smoothstep(lid-.7,lid+.7,l.y));
  o=mix(o,vec4(.09,.09,.1,1.),1.-smoothstep(1.1,2.4,abs(l.y-lid)));
  return mix(col,o,in_);}
void main(){
  vec2 w=v*vec2(${STAGE.width}.,${STAGE.height}.)-vec2(${STAGE.originX}.,${STAGE.originY}.);
  vec2 p=anchor+w/(scale*sq);
  p.y+=breath*(1.-smoothstep(breathes.x,breathes.y,p.y));
  vec2 q=p;
  if(kind==1)q=rot(p,vec2(829.,335.),wag*smoothstep(335.,215.,p.y)*smoothstep(650.,720.,p.x));   // stand: tail
  if(kind==2)q=rot(p,vec2(920.,290.),wag*smoothstep(285.,170.,p.y)*smoothstep(690.,745.,p.x));   // play-bow: tail
  if(kind==3)q=rot(p,vec2(850.,245.),wag*smoothstep(240.,140.,p.y)*smoothstep(790.,860.,p.x));   // belly-up: free leg
  if(kind==4)q=rot(p,vec2(440.,440.),head*(1.-smoothstep(330.,470.,p.y)));   // lie and lie-on-porch: head
  if(kind==5)q=rot(p,vec2(496.,354.),head*(1.-smoothstep(250.,415.,p.y)));   // sit: head
  if(kind==6)q=rot(p,vec2(387.,391.),head*(1.-smoothstep(290.,418.,p.y)));   // lie-in-bed: head
  if(nod!=0.)q=nodded(q);
  for(int i=0;i<6;i++)q=bend(q,L[i],K[i]);
  vec4 c=tex(q);
  if(e1.z>0.){c=eye(c,q,e1);c=eye(c,q,e2);}
  gl_FragColor=vec4(c.rgb*tint,c.a)*alpha;}`;

const CLIP = `precision mediump float;varying vec2 v;uniform sampler2D T;uniform float alpha;uniform vec3 tint;
void main(){vec4 c=texture2D(T,v);gl_FragColor=vec4(c.rgb*tint,c.a)*alpha;}`;

const KIND = { stand: 1, 'play-bow': 2, 'belly-up': 3, lie: 4, sit: 5, 'lie-in-bed': 6, 'lie-on-porch': 4 };
// Pictures of the mouth, laid over a pose. cell: x, y and size of one of them in the pose. position: which one is shown.
// Between two of the sitting dog's it blends. Eating and drinking are too quick for that, a blended jaw looks transparent.
// The last five of the sitting dog show it licking its muzzle, without blending as well: the tip of the tongue, then
// halfway up and over the nose on the left of the picture, and the same two on the right.
const MOUTHS = {
  sit: { file: 'mouth-open-to-closed', cell: [340, 20, 340, 440], cells: [6, 3, 15], position: motion => (motion.lick ? 10 + motion.lick + (motion.lickRight && motion.lick > 1 ? 2 : 0) : motion.jaw * 10) },
  eat: { file: 'eat', cell: [118, 470, 190, 180], cells: [7, 1, 6], position: motion => Math.round(motion.mouth * 6) },
  drink: { file: 'drink', cell: [124, 540, 190, 190], cells: [13, 1, 12], position: motion => Math.round(motion.mouth * 6) },
};
// The ears folded back, laid over a pose. cell: x, y and size of one of the two pictures in the pose.
const EARS = { sit: { file: 'ears-folded', cell: [324, 24, 336, 172] } };
const NO_MOUTH = { cell: [0, 0, 1, 1], cells: [1, 1, 0], position: () => 0 };
const NO_NOD = [0, 0, 0, 0, 0];
const NO_LIMB = [0, 0, 1, 0, 1, 0];
const NO_EYES = [[0, 0, 0, 0], [0, 0, 0, 0]];

const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
const ease = x => x * x * (3 - 2 * x);
export const DRAWINGS = { ...POSES, ...PICTURES };
const visibleHeight = name => (DRAWINGS[name].gy - DRAWINGS[name].top) * DRAWINGS[name].s;

async function loadImage(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: status ${response.status}`);
  return createImageBitmap(await response.blob(), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' });
}

export async function createDogRenderer({ baseUrl, poses }) {
  // Website: a missing WebGL is found out before anything is loaded.
  const canvas = document.createElement('canvas');
  canvas.width = STAGE.width;
  canvas.height = STAGE.height;
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, preserveDrawingBuffer: true });
  if (!gl) throw new Error('WebGL is not available');

  let dog;
  let clip;
  let textures;
  let clipTexture;
  let tint = [1, 1, 1];

  // Website: compiling takes up to a second, so it is started first and only asked for when it is ready. Asking earlier
  // would stop the page.
  function startProgram(fragment) {
    const program = gl.createProgram();
    const shaders = [];
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      shaders.push(shader);
    }
    gl.bindAttribLocation(program, 0, 'a');
    gl.linkProgram(program);
    return { program, shaders };
  }

  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  async function compiled({ program }) {
    while (parallel && !gl.isContextLost() && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
      await new Promise(done => setTimeout(done, 30));
    }
  }

  function finishProgram({ program, shaders }) {
    for (const shader of shaders) {
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader));
    }
    const uniforms = {};
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(program, i);
      uniforms[name] = gl.getUniformLocation(program, name);
    }
    return { program, uniforms };
  }

  function createTexture(image) {
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    for (const [name, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) {
      gl.texParameteri(gl.TEXTURE_2D, name, value);
    }
    if (image) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    return texture;
  }

  function createResources(started = [DOG, CLIP].map(startProgram)) {
    [dog, clip] = started.map(finishProgram);
    gl.activeTexture(gl.TEXTURE0);
    textures = Object.fromEntries(Object.entries(images).map(([name, image]) => [name, createTexture(image)]));
    clipTexture = createTexture(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  const programs = [DOG, CLIP].map(startProgram);
  const images = {};
  const load = async (name, url) => {
    images[name] = await loadImage(baseUrl + url);
  };
  await Promise.all([
    // Website: only the poses that are needed.
    ...poses.map(name => load(name, `poses/${name}.webp`)),
    ...Object.entries(MOUTHS).filter(([name]) => poses.includes(name)).map(([name, { file }]) => load(`${name} mouth`, `heads/${file}.webp`)),
    ...Object.entries(EARS).filter(([name]) => poses.includes(name)).map(([name, { file }]) => load(`${name} ears`, `heads/${file}.webp`)),
  ]);
  await Promise.all(programs.map(compiled));
  createResources(programs);
  canvas.addEventListener('webglcontextlost', event => event.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => createResources());

  function clear() {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  function drawPose(name, squashX, squashY, alpha, motion) {
    if (!textures[name]) return;
    const pose = DRAWINGS[name];
    const { uniforms: u } = dog;
    const mouthTexture = textures[`${name} mouth`];
    const mouth = mouthTexture ? MOUTHS[name] : NO_MOUTH;
    const earTexture = textures[`${name} ears`];
    const fold = earTexture ? motion.earFold ?? 0 : 0;
    const ears = fold ? pose.folded[fold - 1] : pose.ears;
    const nod = pose.nod ?? NO_NOD;
    gl.useProgram(dog.program);
    if (mouthTexture) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, mouthTexture);
    }
    if (earTexture) {
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, earTexture);
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, textures[name]);
    gl.uniform1i(u.T, 0);
    gl.uniform1i(u.HD, 1);
    gl.uniform1i(u.ED, 2);
    gl.uniform4fv(u.folded, EARS[name]?.cell ?? NO_MOUTH.cell);
    gl.uniform1f(u.fold, fold);
    gl.uniform2f(u.anchor, pose.ax, pose.gy);
    gl.uniform2f(u.sq, squashX, squashY);
    gl.uniform1f(u.scale, pose.s);
    gl.uniform2fv(u.breathes, pose.breathes ?? [0.62, 0.08].map(part => pose.gy - (pose.gy - pose.top) * part));
    gl.uniform1f(u.breath, pose.breath * (0.5 - 0.5 * Math.cos(motion.t * pose.hz)));
    gl.uniform1f(u.wag, motion.wag);
    gl.uniform1f(u.head, motion.head);
    gl.uniform1f(u.blink, motion.blink);
    gl.uniform1f(u.alpha, alpha);
    gl.uniform1f(u.ang, (pose.ang * Math.PI) / 180);
    gl.uniform3fv(u.tint, tint);
    const [firstEye, secondEye = firstEye] = pose.eyes ?? NO_EYES;
    gl.uniform4fv(u.e1, firstEye);
    gl.uniform4fv(u.e2, secondEye);
    // The nose comes first, because the ears turn with the head.
    const limbs = [[pose.nose, motion.nose], [pose.tail, motion.wag], ...[0, 1].flatMap(i => [[ears?.[i], motion.ears[i]], [pose.paws?.[i], motion.paws[i]]])];
    gl.uniform4fv(u['L[0]'], limbs.flatMap(([limb = NO_LIMB]) => limb.slice(0, 4)));
    gl.uniform2fv(u['K[0]'], limbs.flatMap(([limb = NO_LIMB, strength]) => [limb[4], limb[5] * strength]));
    gl.uniform1i(u.kind, KIND[name] ?? 0);
    gl.uniform4fv(u.cell, mouth.cell);
    gl.uniform3fv(u.cells, mouth.cells);
    gl.uniform1f(u.mouth, mouth.position(motion));
    gl.uniform4fv(u.N, nod.slice(0, 4));
    gl.uniform1f(u.nod, nod[4] * motion.nod);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  return {
    canvas,

    resize(pixelWidth) {
      const width = Math.round(pixelWidth);
      if (canvas.width === width) return;
      canvas.width = width;
      canvas.height = Math.round((width * STAGE.height) / STAGE.width);
    },

    setTint(rgb) {
      tint = rgb;
    },

    // A still pose, or the elastic change from one pose to another at progress u (0..1). Takes names of poses or pictures.
    drawPoses(from, to, u, motion) {
      clear();
      if (!to) {
        drawPose(from, 1, 1, 1, motion);
        return;
      }
      const swap = SWAP;
      const fade = 0.05;
      const ratio = Math.sqrt(visibleHeight(to) / visibleHeight(from));
      const squashOut = clamp(ratio * 0.92, 0.68, 1.12);
      const squashIn = clamp(0.92 / ratio, 0.72, 1.32);
      if (u < swap + fade) {
        const y = 1 + (squashOut - 1) * ease(clamp(u / swap, 0, 1));
        drawPose(from, y ** -0.4, y, u < swap ? 1 : clamp(1 - (u - swap) / fade, 0, 1) * 0.999, motion);
      }
      if (u > swap - fade) {
        const x = clamp((u - swap) / (1 - swap), 0, 1);
        const y = 1 + (squashIn - 1) * Math.exp(-5.5 * x) * Math.cos(x * 8) * (1 - x);
        drawPose(to, y ** -0.4, y, ease(clamp((u - swap + fade) / fade, 0, 1)), motion);
      }
    },

    // A clip frame covers the whole stage. With alpha below 1 it is laid over what is already drawn.
    drawClip(bitmap, alpha) {
      if (alpha >= 1) clear();
      if (!bitmap) return;
      gl.useProgram(clip.program);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, clipTexture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
      gl.uniform1i(clip.uniforms.T, 0);
      gl.uniform1f(clip.uniforms.alpha, alpha);
      gl.uniform3fv(clip.uniforms.tint, tint);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },

    // Opacity (0..255) at a stage position given as 0..1 from the top left corner.
    alphaAt(u, v) {
      const pixel = new Uint8Array(4);
      gl.readPixels(Math.floor(u * canvas.width), Math.floor((1 - v) * canvas.height), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return pixel[3];
    },
  };
}
