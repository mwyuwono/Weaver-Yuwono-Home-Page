// Small, repeatable material studies. All projections use the plan's feet,
// before scene.js changes axes and scales the drawing to metres.
import { porch, fireplace, rearEntry } from './data.js';

function tile(size, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  let seed = 481;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  paint(ctx, size, random);
  return canvas;
}

function brickColor(random) {
  return 'hsl('+(9+random()*6)+' 41% '+(38+random()*13)+'%)';
}

function courses(kind) {
  return tile(256, (ctx, size, random) => {
    const brick = kind === 'brick', roof = kind === 'roof_shake';
    const rows = brick ? 16 : 12;
    const cols = brick ? 6 : kind === 'clapboard' ? 1 : 10;
    const w = size / cols, h = size / rows;
    ctx.fillStyle = brick ? '#c5b9aa' : roof ? '#63584f' : '#514b45';
    ctx.fillRect(0, 0, size, size);
    for (let row = 0; row < rows; row++) {
      const offset = brick ? row % 2 * w / 2 : (row % 2 * .5 + random() * .18) * w;
      let start = -offset;
      for (let col = 0; col < cols; col++) {
        const x = start, y = row * h;
        start = (col+1)*w-offset;
        if (!brick && col < cols-1) start += (random()-.5)*w*.54;
        const width = start-x;
        const lightness = roof ? 55 + random()*13 : 46 + random()*9;
        ctx.fillStyle = brick ? brickColor(random)
          : roof ? 'hsl(24 '+(5+random()*8)+'% '+lightness+'%)'
          : 'hsl(32 9% '+lightness+'%)';
        const joint = brick ? 1.75 : cols === 1 ? 0 : .9;
        for (const left of x < 0 ? [x, x + size] : [x]) {
          ctx.fillRect(left, y, width - joint, h - (brick ? 1.5 : roof ? 2.2 : 1.6));
          ctx.save();
          ctx.fillStyle = brick ? 'rgba(69,44,31,.09)' : 'rgba(37,31,27,.22)';
          ctx.fillRect(left, y, width - joint, 1.6);
          ctx.restore();
        }
      }
    }
  });
}

// Bake soft contact shading into the floor once, including the hearth,
// stair risers and column feet. No screen-space effect or extra render pass.
function terrace() {
  return tile(1024, (ctx, size, random) => {
    ctx.translate(-24*32, -24*32);
    ctx.fillStyle = '#c5b9aa';
    ctx.fillRect(768, 768, size, size);
    const w = 32*2/3, h = w/2;
    for (let j = 0; j < 96; j++) {
      for (let i = -1; i < 48; i++) {
        ctx.fillStyle = brickColor(random);
        ctx.fillRect(768+(i+j%2*.5)*w, 768+j*h, w-.85, h-.85);
      }
    }
    ctx.globalCompositeOperation = 'multiply';
    function shade(x0, x1, y0, y1) {
      for (const [blur, opacity] of [[24,.25],[6,.35]]) {
        ctx.shadowBlur = blur;
        ctx.shadowColor = 'rgba(48,29,18,'+opacity+')';
        ctx.fillStyle = 'white';
        ctx.fillRect(x0*32, y0*32, (x1-x0)*32, (y1-y0)*32);
      }
    }
    for (const {x,y} of porch.columns) {
      const r = porch.plinth/2;
      shade(x-r,x+r,y-r,y+r);
    }
    for (const pier of porch.piers) shade(...pier);
    const {cl,surroundW,depth,hearth} = fireplace;
    shade(cl-surroundW/2,cl+surroundW/2,porch.y0,porch.y0+depth+hearth.depth);
    shade(rearEntry.x0,porch.x1,porch.y0-2,porch.y0);
    for (const {x1} of porch.steps) shade(x1,x1+.04,porch.stepY0,porch.y1);
  });
}

export function surfaces(THREE, renderer) {
  const maps = new Map();
  const painters = {
    brick: () => courses('brick'), terrace,
    shake_wall: () => courses('shake_wall'), roof_shake: () => courses('roof_shake'),
    clapboard: () => courses('clapboard'),
    glass: () => tile(64, (ctx, size) => {
      const sky = ctx.createLinearGradient(0,0,12,size);
      for (const [t,c] of [[0,'#afc0cc'],[.47,'#748994'],[.5,'#566969'],[1,'#3b494a']])
        sky.addColorStop(t,c);
      ctx.fillStyle = sky;
      ctx.fillRect(0,0,size,size);
    })
  };
  return function project(geo, mat) {
    if (!painters[mat]) return null;
    if (!maps.has(mat)) {
      const map = new THREE.CanvasTexture(painters[mat]());
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      maps.set(mat,map);
    }
    const {position:p, normal:n} = geo.attributes;
    const uv = new Float32Array(p.count*2);
    if (mat === 'glass') geo.computeBoundingBox();
    for (let i=0; i<p.count; i++) {
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
      const side = Math.abs(n.getX(i)) > Math.abs(n.getY(i));
      let u = side ? y : x, v = z;
      if (mat === 'terrace') {
        uv[i*2]=(x-24)/32;
        uv[i*2+1]=1-(y-24)/32;
      } else if (mat === 'glass') {
        const {min,max}=geo.boundingBox;
        uv[i*2]=.1+.8*(u-(side?min.y:min.x))/Math.max(.01,side?max.y-min.y:max.x-min.x);
        uv[i*2+1]=.05+.9*(z-min.z)/Math.max(.01,max.z-min.z);
      } else {
        if (Math.abs(n.getZ(i)) > .6) v = side ? x : y;
        const span = mat === 'brick' ? 4 : 6;
        uv[i*2]=u/span;
        uv[i*2+1]=v/span;
      }
    }
    geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    return maps.get(mat);
  };
}
