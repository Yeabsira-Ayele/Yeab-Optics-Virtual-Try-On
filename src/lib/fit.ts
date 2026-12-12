import * as THREE from "three";
import type { NormalizedLandmark, Matrix } from "@mediapipe/tasks-vision";

/** Vertical field of view of the virtual camera MediaPipe assumes for its transformation matrix. */
export const CAMERA_FOV = 63;
/** Average distance between the pupils. Glasses are modelled in centimetres against this. */
const AVERAGE_IPD_CM = 6.3;

const LM = { bridge: 168, irisA: 468, irisB: 473 };

export interface FacePose {
  position: THREE.Vector3; // nose bridge, camera space (cm)
  quaternion: THREE.Quaternion; // head rotation
}

/**
 * Position comes from the nose-bridge landmark, rotation from the facial transformation matrix,
 * and size from the pupil distance. Size is applied as depth: a face whose eyes are further apart
 * in the picture is closer to the camera, so perspective stays correct.
 */
export function computePose(landmarks: NormalizedLandmark[], matrix: Matrix, width: number, height: number): FacePose {
  const focal = height / 2 / Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));
  // Landmark x and z are relative to image width, y to image height.
  const px = (i: number) => new THREE.Vector3(landmarks[i].x * width, landmarks[i].y * height, landmarks[i].z * width);

  const eyeA = px(LM.irisA);
  const eyeB = px(LM.irisB);
  const pixelsPerCm = eyeA.distanceTo(eyeB) / AVERAGE_IPD_CM; // 3D distance, so head turns don't shrink it
  const bridge = px(LM.bridge);

  const eyeDepth = focal / pixelsPerCm;
  const depth = eyeDepth - ((eyeA.z + eyeB.z) / 2 - bridge.z) / pixelsPerCm;

  const quaternion = new THREE.Quaternion();
  new THREE.Matrix4().fromArray(matrix.data).decompose(new THREE.Vector3(), quaternion, new THREE.Vector3());

  return {
    position: new THREE.Vector3(((bridge.x - width / 2) / focal) * depth, (-(bridge.y - height / 2) / focal) * depth, -depth),
    quaternion,
  };
}
