// The view, and the small helpers every part of the scene uses.
import { MeshStandardMaterial, Vector3 } from "three";

export const VIEW_H = 3.6; // world units visible top to bottom
export const TARGET = new Vector3(0, 1.57, 0);
export const CAM_DIST = 20.485; // camera distance from TARGET
export const CAM_TILT = Math.PI / 6; // the camera looks down 30°, like an isometric game
// Height y at depth z that shows at screen height sy (-1.8 bottom … 1.8 top), camera straight on
export const yAt = (sy, z) => TARGET.y + (sy + Math.sin(CAM_TILT) * z) / Math.cos(CAM_TILT);

export const mat = (color, extra = {}) => new MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });
export const shadowy = (mesh, cast = true, receive = true) => {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
};
