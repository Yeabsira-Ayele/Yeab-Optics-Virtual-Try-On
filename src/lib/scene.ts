import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createGlasses, createOccluder } from "@/components/GlassesModel";
import { CAMERA_FOV, type FacePose } from "./fit";

/** Transparent WebGL layer that draws only the glasses, on top of the picture. */
export function createGlassesScene(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  const key = new THREE.DirectionalLight(0xffffff, 1.2);
  key.position.set(2, 4, 3);
  scene.add(key);

  const camera = new THREE.PerspectiveCamera(CAMERA_FOV, 1, 1, 2000);
  const rig = new THREE.Group(); // follows the head
  const glasses = createGlasses();
  const occluder = createOccluder();
  rig.add(occluder, glasses);
  rig.visible = false;
  scene.add(rig);

  return {
    resize(width: number, height: number) {
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    },
    render(pose: FacePose | null) {
      rig.visible = pose !== null;
      if (pose) {
        rig.position.copy(pose.position);
        rig.quaternion.copy(pose.quaternion);
      }
      renderer.render(scene, camera);
    },
    dispose() {
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); }
      });
      scene.environment?.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
