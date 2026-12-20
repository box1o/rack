import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

export function studio(renderer: T.WebGLRenderer, scene: T.Scene) {
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 1.24;
  const room = new RoomEnvironment();
  const pmrem = new T.PMREMGenerator(renderer);
  const env = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();
  scene.environment = env.texture;
  scene.environmentIntensity = 0.26;
  const key = new T.DirectionalLight(0xfff6ea, 1.95);
  key.target.position.set(129, 130, 255);
  key.position.set(-520, -590, 1150);
  key.castShadow = true;
  Object.assign(key.shadow.camera, {
    top: 492,
    bottom: -492,
    left: -492,
    right: 492,
    near: 300,
    far: 1900,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.normalBias = 0.42;
  key.shadow.bias = -0.00008;
  const rim = new T.DirectionalLight(0xc6dbff, 3.5);
  rim.position.set(2, 4, 3);
  key.shadow.radius = 3;
  const fill = new T.PointLight(0xb8d6ff, 44000, 1000);
  fill.position.set(425, -140, 345);
  scene.add(fill);
  scene.add(key, key.target, rim);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, "#000f");
  gradient.addColorStop(0.58, "#0009");
  gradient.addColorStop(1, "#0000");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  const shade = new T.Mesh(
    new T.PlaneGeometry(650, 590),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
    }),
  );
  shade.position.set(129, 145, -36.3);
  scene.add(shade);
  return () => {
    env.dispose();
    key.shadow.dispose();
  };
}
