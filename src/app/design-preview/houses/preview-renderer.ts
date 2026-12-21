import {
  Color, Frustum, Matrix4, Mesh, Vector2, Vector3, WebGLRenderer,
  type Camera, type Scene, type WebGLRendererParameters,
} from 'three';

export function previewRenderer(options: WebGLRendererParameters) {
  const canvas = options.canvas;
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error('Expected a browser canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (context) return new WebGLRenderer({ ...options, context });
  return softwarePreview(canvas);
}

// The houses have flat, vertex-painted triangles. A depth buffer keeps their
// thin window and door layers in order even when viewed at a grazing angle.
function softwarePreview(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d', { alpha: false })!;
  const sun = new Vector3(-3, 5, 3).normalize();
  const matrix = new Matrix4();
  const frustum = new Frustum();
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  const normal = new Vector3(), color = new Color();
  let frame: ImageData;
  let depth: Float32Array;

  const maps = new WeakMap<HTMLImageElement, ImageData>();
  const uvA = new Vector2(), uvB = new Vector2(), uvC = new Vector2();
  const shadowMatrix = new Matrix4().set(
    1, -sun.x/sun.y, 0, 0,
    0, 0, 0, -.001,
    0, -sun.z/sun.y, 1, 0,
    0, 0, 0, 1,
  );

  function readMap(image: HTMLImageElement) {
    const cached = maps.get(image);
    if (cached) return cached;
    const surface = document.createElement('canvas');
    surface.width = image.width;
    surface.height = image.height;
    const context = surface.getContext('2d')!;
    context.drawImage(image,0,0);
    const pixels = context.getImageData(0,0,image.width,image.height);
    maps.set(image,pixels);
    return pixels;
  }

  function triangle(map?: ImageData) {
    const { width, height, data } = frame;
    const bx = b.x-a.x, by = b.y-a.y, cx = c.x-a.x, cy = c.y-a.y;
    const area = bx*cy-by*cx;
    if (area >= 0) return;
    const left = Math.max(0, Math.floor(Math.min(a.x,b.x,c.x)));
    const right = Math.min(width, Math.ceil(Math.max(a.x,b.x,c.x)));
    const top = Math.max(0, Math.floor(Math.min(a.y,b.y,c.y)));
    const bottom = Math.min(height, Math.ceil(Math.max(a.y,b.y,c.y)));
    for (let y=top; y<bottom; y++) {
      const dy = y+.5-a.y;
      for (let x=left; x<right; x++) {
        const dx = x+.5-a.x;
        const u = (dx*cy-dy*cx)/area;
        const v = (dy*bx-dx*by)/area;
        if (u<0 || v<0 || u+v>1) continue;
        const z = a.z+u*(b.z-a.z)+v*(c.z-a.z);
        const i = y*width+x;
        if (z >= depth[i]) continue;
        depth[i] = z;
        // Orthographic projection permits linear interpolation of atlas UVs.
        let tone = 255;
        if (map) {
          const tx = Math.floor((uvA.x+u*uvB.x+v*uvC.x)*map.width);
          const ty = Math.floor((uvA.y+u*uvB.y+v*uvC.y)*map.height);
          const mx = (tx%map.width+map.width)%map.width;
          const my = (ty%map.height+map.height)%map.height;
          tone = map.data[4*(my*map.width+mx)];
        }
        data[i*4] = color.r*tone;
        data[i*4+1] = color.g*tone;
        data[i*4+2] = color.b*tone;
      }
    }
  }

  return {
    domElement: canvas,
    setPixelRatio() {}, // One sample per CSS pixel limits CPU work on high-DPI screens.
    setSize(width: number, height: number) {
      canvas.width = Math.max(1, Math.round(width));
      canvas.height = Math.max(1, Math.round(height));
      canvas.style.width = canvas.style.height = '100%';
      frame = ctx.createImageData(canvas.width, canvas.height);
      depth = new Float32Array(canvas.width*canvas.height);
    },
    render(scene: Scene, camera: Camera) {
      scene.updateMatrixWorld();
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      const dusk = scene.background instanceof Color;
      depth.fill(Infinity);
      for (let i=0; i<frame.data.length; i+=4) {
        frame.data[i] = dusk?24:153;
        frame.data[i+1] = dusk?36:148;
        frame.data[i+2] = dusk?44:134;
        frame.data[i+3] = 255;
      }
      for (const shadow of [true,false]) scene.traverseVisible(mesh => {
        if (!(mesh instanceof Mesh) || !frustum.intersectsObject(mesh)) return;
        const { attributes, index } = mesh.geometry;
        const { position, color: pigment } = attributes;
        if (shadow && !mesh.castShadow) return;
        if (!pigment && !mesh.material.color) return;
        matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        if (shadow) {
          shadowMatrix.elements[13] = mesh.matrixWorld.elements[13] - .001;
          matrix.multiply(shadowMatrix);
        }
        matrix.multiply(mesh.matrixWorld);
        const map = !shadow && mesh.material.map ? readMap(mesh.material.map.image) : undefined;
        function project(point: Vector3, i: number) {
          point.fromBufferAttribute(position, i).applyMatrix4(matrix);
          point.x = (1+point.x)*frame.width/2;
          point.y = (1-point.y)*frame.height/2;
        }
        for (let i=0; i<(index?.count ?? position.count); i+=3) {
          const first = index?.getX(i) ?? i;
          project(a,first);
          project(b,index?.getX(i+1) ?? i+1);
          project(c,index?.getX(i+2) ?? i+2);
          if (Math.max(a.x,b.x,c.x)<0 || Math.min(a.x,b.x,c.x)>frame.width ||
              Math.max(a.y,b.y,c.y)<0 || Math.min(a.y,b.y,c.y)>frame.height) continue;
          if (shadow) {
            if(dusk)color.setRGB(.115,.12,.13);
            else color.setRGB(.36,.35,.32);
            triangle();
            continue;
          }
          if (map) {
            uvA.fromBufferAttribute(attributes.uv,first);
            uvB.fromBufferAttribute(attributes.uv,index?.getX(i+1) ?? i+1).sub(uvA);
            uvC.fromBufferAttribute(attributes.uv,index?.getX(i+2) ?? i+2).sub(uvA);
          }
          normal.fromBufferAttribute(attributes.normal,first).transformDirection(mesh.matrixWorld);
          if (pigment) color.fromBufferAttribute(pigment,first);
          else color.copy(mesh.material.color);
          const ndl = Math.max(0,normal.dot(sun));
          if (dusk) {
            if (color.r>.58 && color.g>.20 && color.b<.31) color.multiplyScalar(2.8);
            else {
              color.r*=.34+.68*ndl;
              color.g*=.39+.5*ndl;
              color.b*=.57+.33*ndl;
            }
          } else color.multiplyScalar(.55+.75*ndl);
          color.convertLinearToSRGB();
          triangle(map);
        }
      });
      ctx.putImageData(frame,0,0);
    },
  };
}
