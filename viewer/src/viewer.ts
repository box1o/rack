import { bindInput } from "./input";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { studio } from "./studio";
import { load } from "./model";
import { effects } from "./effects";
import { cable, compatible, passage, ports, type Port } from "./patch";

const V = T.Vector3;
// Each front-panel unit has a single camera target, in CAD millimetres.
const units: Record<string, number> = {
  lower: 34,
  upper: 96,
  scope: 142,
  power: 142,
  patch: 186.5,
  switch: 231,
  jetson: 231,
  pi: 275,
  capture: 275,
  bank: 275,
  pc: 342,
  display: 430,
};
function dispose(obj: T.Object3D) {
  obj.traverse((child) => {
    if (child instanceof T.Mesh) {
      child.geometry.dispose();
      child.material.map?.dispose();
      child.material.dispose();
    }
  });
}
export function mount(canvas: HTMLCanvasElement) {
  const abort = new AbortController();
  const { signal } = abort;
  let cleanup = () => {};
  load(signal)
    .then((parts) => {
      if (!signal.aborted) cleanup = run(canvas, parts, signal);
    })
    .catch((e) => {
      if (!signal.aborted) console.error(e);
    });
  return () => {
    abort.abort();
    cleanup();
  };
}
function run(
  canvas: HTMLCanvasElement,
  parts: Record<string, T.Group>,
  signal: AbortSignal,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  const scene = new T.Scene();
  const cleanupStudio = studio(renderer, scene);
  scene.add(...Object.values(parts));
  const fx = effects(scene, parts);
  const camera = new T.PerspectiveCamera(34, 1, 0.8, 5000);
  camera.up.set(0, 0, 1);
  const orbit = new OrbitControls(camera, canvas);
  orbit.screenSpacePanning = true;
  orbit.maxDistance = 5000;
  orbit.enablePan = true;
  const ray = new T.Raycaster();
  ray.firstHitOnly = true;
  const pointer = new T.Vector2();
  const targets = new Map<
    T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>,
    Port
  >();
  const wires = new Map<T.Object3D, Port[]>();
  const drawers = new Set<string>();
  let selected: Port | undefined;
  let focused: number | undefined;
  let manual = false;
  let flight = false;
  const goal = new V(),
    aim = new V();
  function frame(z?: number) {
    focused = z;
    manual = false;
    flight = true;
    if (z === undefined) {
      aim.set(129, 145, 234);
      goal
        .set(0.38, -1, 0.23)
        .normalize()
        .multiplyScalar(Math.max(1245, 810 / camera.aspect))
        .add(aim);
    } else {
      const drawer = z <= 96;
      aim.set(129, drawer ? -84 : -6, z);
      const distance = Math.max(330, 490 / camera.aspect);
      goal.set(
        129,
        -distance - (drawer ? 176 : 0),
        z + distance * (drawer ? 0.51 : 0),
      );
    }
  }
  function resize() {
    camera.aspect = canvas.clientWidth / canvas.clientHeight;
    camera.updateProjectionMatrix();
    orbit.minDistance = Math.max(270, 440 / camera.aspect);
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    if (!manual) frame(focused);
  }
  resize();
  camera.position.copy(goal);
  orbit.target.copy(aim);
  orbit.update();
  window.addEventListener("resize", resize, { signal });
  let navigating = false;
  let animatingCamera = false;
  orbit.addEventListener("start", () => {
    navigating = true;
  });
  orbit.addEventListener("end", () => {
    navigating = false;
  });
  orbit.addEventListener("change", () => {
    if (navigating && !animatingCamera) {
      manual = true;
      flight = false;
    }
  });
  for (const port of ports) {
    const mesh = new T.Mesh(
      port === passage
        ? new T.CircleGeometry(5.8, 32).rotateX(Math.PI / 2)
        : new T.BoxGeometry(
            port.typeC ? 10 : port.kind === "hdmi" ? 16 : 13,
            0.5,
            port.typeC ? 5 : port.kind === "lan" ? 11 : 7,
          ),
      new T.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
        color: 0x8feaff,
      }),
    );
    mesh.position.copy(port.point);
    mesh.name = port.device;
    scene.add(mesh);
    targets.set(mesh, port);
  }
  // Catch taps through front vents and handle cutouts before they reach internal parts.
  const face = new T.Plane(new V(0, 1, 0), 5);
  const panelPoint = new V();
  const rows: [number, string][] = [
    [73, "lower"],
    [119, "upper"],
    [164, "scope"],
    [209, "patch"],
    [253, "switch"],
    [298, "pi"],
    [387, "pc"],
    [476, "display"],
  ];
  function panelAtRay() {
    if (ray.ray.direction.y <= 0 || !ray.ray.intersectPlane(face, panelPoint))
      return;
    const { x, z } = panelPoint;
    if (x < 1.8 || x > 255.8 || z < 0) return;
    return rows.find(([top]) => z < top)?.[1];
  }

  let animateUntil = 0;
  function wake() {
    animateUntil = performance.now() + 800;
  }
  orbit.addEventListener("change", wake);
  function pick(event: MouseEvent) {
    wake();
    pointer.set(
      (event.clientX / canvas.clientWidth) * 2 - 1,
      1 - (event.clientY / canvas.clientHeight) * 2,
    );
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects(scene.children)[0];
    const obj = hit?.object;
    let name = obj?.name || "frame";
    if (name === "redRing" || name === "blueRing") name = "power";
    if (!hit || hit.point.y > 0 || name === "frame") {
      name = panelAtRay() ?? name;
    }
    const port = obj instanceof T.Mesh ? targets.get(obj) : undefined;
    const wire = obj?.parent && wires.has(obj.parent) ? obj.parent : undefined;

    canvas.style.cursor = wire || name !== "frame" ? "pointer" : "grab";
    for (const [mesh, p] of targets) {
      const mat = mesh.material;
      mat.opacity =
        p === selected
          ? 0.76
          : p === port
            ? 0.45
            : selected && compatible(selected, p) && !occupied(p)
              ? 0.19
              : 0;
    }
    return { name, port, wire };
  }
  function occupied(port: Port) {
    return [...wires.values()].some((pair) => pair.includes(port));
  }
  function reset() {
    selected = undefined;
    for (const mesh of targets.keys()) mesh.material.opacity = 0;
    frame();
  }
  function click(event: MouseEvent) {
    const { name, port, wire } = pick(event);
    if (wire) {
      wires.delete(wire);
      scene.remove(wire);
      dispose(wire);
      selected = undefined;
    } else if (port && selected) {
      if (occupied(port)) return;
      if (compatible(selected, port)) {
        const cord = cable(selected, port);
        wires.set(cord, [selected, port]);
        scene.add(cord);
        selected = undefined;
      } else selected = selected === port ? undefined : port;
    } else if (name.startsWith("button")) fx.press(name);
    else if (name.startsWith("knob")) fx.angles[Number(name.at(-1))] += 0.26;
    else if (units[name] === undefined) reset();
    else if (focused !== units[name]) {
      selected = undefined;
      frame(units[name]);
    } else if (port && !occupied(port)) selected = port;
    else if (name === "lower" || name === "upper") {
      if (drawers.has(name)) drawers.delete(name);
      else drawers.add(name);
    } else if (name === "power") fx.press(name);
    else if (manual) frame(units[name]);
    pick(event);
  }
  bindInput(canvas, signal, {
    start: fx.start,
    pick,
    click,
    reset,
    turn(index, radians) {
      fx.angles[index] += radians;
      wake();
    },
  });

  let last = 0;
  renderer.setAnimationLoop((ms) => {
    const t = ms / 1000,
      dt = t - last;
    // The LCD runs at 24 fps. Only redraw faster during interaction.
    if (!flight && ms > animateUntil && dt < 1 / 25) return;
    last = t;
    if (flight) {
      const alpha = 1 - Math.exp(-9 * dt);
      camera.position.lerp(goal, alpha);
      orbit.target.lerp(aim, alpha);
      if (camera.position.distanceTo(goal) < 0.2) {
        flight = false;
        camera.position.copy(goal);
        orbit.target.copy(aim);
      }
    }
    for (const name of ["lower", "upper"]) {
      const obj = parts[name];
      const end = drawers.has(name) ? -174 : 0;
      if (obj.position.y !== end) {
        obj.position.y =
          Math.abs(obj.position.y - end) < 0.1
            ? end
            : T.MathUtils.damp(obj.position.y, end, 5, dt);
        renderer.shadowMap.needsUpdate = true;
      }
    }
    fx.update(t, dt, occupied);
    animatingCamera = true;
    orbit.update();
    animatingCamera = false;
    renderer.render(scene, camera);
  });
  return () => {
    renderer.setAnimationLoop(null);
    orbit.dispose();
    fx.stop();
    dispose(scene);
    cleanupStudio();
    renderer.dispose();
  };
}
