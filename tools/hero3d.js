/* Hero layer: 3D french fries, modeled in code, drifting around the plate.
   Build: tools/build.sh  ->  public/js/hero3d.js */
import { WebGLRenderer, Scene, PerspectiveCamera, BoxGeometry, MeshStandardMaterial, InstancedMesh, Object3D,
  Color, HemisphereLight, DirectionalLight, PointLight, Float32BufferAttribute, Group } from 'three';

const hero = document.querySelector('.hero');
const canvas = document.getElementById('fx3d');
if (hero && canvas) try { start(); } catch (e) { canvas.remove(); /* no WebGL: the CSS gradient stays */ }

function start() {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 920px)').matches;
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new Scene(), camera = new PerspectiveCamera(36, 1, .1, 100);
  camera.position.z = 16;

  /* one fry: a long square stick, slightly bent, browner at the tips */
  const geo = new BoxGeometry(.24, 2.1, .24, 1, 8, 1);
  const p = geo.attributes.position, colors = [], gold = new Color('#ffc52e'), crisp = new Color('#d9780c'), c = new Color();
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / 1.05;
    p.setX(i, p.getX(i) + t * t * .12);
    c.copy(gold).lerp(crisp, Math.pow(Math.abs(t), 3));
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = new MeshStandardMaterial({ vertexColors: true, roughness: .55, emissive: '#3a1800', emissiveIntensity: .45 });

  const N = small ? 22 : 46, mesh = new InstancedMesh(geo, mat, N), group = new Group();
  group.add(mesh); scene.add(group);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fries = Array.from({ length: N }, (_, i) => ({
    u: rnd(), y: rnd(), z: -7 + rnd() * 9, s: .45 + rnd() * .65, speed: .12 + rnd() * .3,
    rx: rnd() * 6, ry: rnd() * 6, rz: rnd() * 6, spin: (rnd() - .5) * .9, right: i % 5 !== 0
  }));

  scene.add(new HemisphereLight('#fff1d0', '#5a0508', 1.5));
  const key = new DirectionalLight('#ffffff', 2.4); key.position.set(-4, 6, 8); scene.add(key);
  const rim = new PointLight('#ff6a00', 90, 40); rim.position.set(7, -3, 4); scene.add(rim);

  let w = 1, h = 1, vw = 1, vh = 1;
  const resize = () => {
    w = hero.clientWidth; h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    vh = 2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.z; vw = vh * camera.aspect;
  };
  const dummy = new Object3D();
  let mx = 0, my = 0, t = 0, last = 0, visible = true, raf = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });

  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; t += dt;
    const scroll = Math.max(0, Math.min(1, scrollY / h));
    fries.forEach((f, i) => {
      /* keep most of them on the plate side so the headline stays clean */
      const x = small ? (f.u - .5) * vw * 1.1 : f.right ? (.02 + f.u * .52) * vw : (-.52 + f.u * .5) * vw;
      let y = (((f.y + t * f.speed * .09) % 1) - .5) * (vh * 1.35);
      if (small) y = -vh * .56 + ((f.y + t * f.speed * .09) % 1) * vh * .52;
      if (!small && !f.right) y = vh * (.36 + f.y * .2) * (i % 2 ? 1 : -1);
      dummy.position.set(x * (1 + scroll * .5), y + scroll * (3 + f.speed * 14), f.z);
      dummy.rotation.set(f.rx + t * f.spin, f.ry + t * f.spin * .6, f.rz + t * f.spin * .4 + scroll * 3);
      dummy.scale.setScalar(f.s);
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    camera.position.x += (mx * 2.2 - camera.position.x) * .05;
    camera.position.y += (-my * 1.4 - camera.position.y) * .05;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    if (!still && visible && !document.hidden) raf = requestAnimationFrame(frame);
  }
  const run = () => { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); };
  new ResizeObserver(() => { resize(); run(); }).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) run(); }).observe(hero);
  document.addEventListener('visibilitychange', () => !document.hidden && visible && run());
  resize(); run();
}
