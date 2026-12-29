// Joins the many small shapes of one thing (a tree, a cow, the temple) into a few, so the phone draws
// each thing in one or two goes instead of dozens. Colours move from the materials onto the shapes.
import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, Mesh, MeshStandardMaterial, Vector3 } from "three";

const shared = new Map(); // one material for every kind of surface, used by everything
const surface = (m) => {
  const key = [m.side, m.roughness, m.metalness].join();
  if (!shared.has(key)) {
    shared.set(key, new MeshStandardMaterial({ color: "#ffffff", vertexColors: true, flatShading: true, side: m.side, roughness: m.roughness, metalness: m.metalness }));
  }
  return [key, shared.get(key)];
};

// Everything in what a maker returns that moves by itself (a head, a leg, a crown) must stay its own part
const movingParts = (value, found = new Set()) => {
  if (value?.isObject3D) found.add(value);
  else if (Array.isArray(value)) value.forEach((v) => movingParts(v, found));
  else if (value && Object.getPrototypeOf(value) === Object.prototype) Object.values(value).forEach((v) => movingParts(v, found));
  return found;
};

const point = new Vector3();
const tint = new Color();

const joinInside = (root, moving) => {
  const groups = new Map();
  const done = [];
  const collect = (node, matrix) => {
    for (const child of node.children) {
      if (moving.has(child)) {
        joinInside(child, moving);
        continue;
      }
      child.updateMatrix();
      const at = new Matrix4().multiplyMatrices(matrix, child.matrix);
      if (child.isMesh && !child.isInstancedMesh && child.material.isMeshStandardMaterial && !child.material.map) {
        const [key, material] = surface(child.material);
        if (!groups.has(key)) groups.set(key, { material, pos: [], col: [], cast: false, receive: false });
        const g = groups.get(key);
        const { index, attributes } = child.geometry;
        const own = child.material.vertexColors && attributes.color;
        const flip = at.determinant() < 0; // mirrored: turn each triangle round again
        const n = index ? index.count : attributes.position.count;
        for (let i = 0; i < n; i++) {
          const k = flip ? i - (i % 3) + (2 - (i % 3)) : i;
          const v = index ? index.getX(k) : k;
          point.fromBufferAttribute(attributes.position, v).applyMatrix4(at);
          g.pos.push(point.x, point.y, point.z);
          tint.copy(child.material.color);
          if (own) tint.multiply(new Color(own.getX(v), own.getY(v), own.getZ(v)));
          g.col.push(tint.r, tint.g, tint.b);
        }
        g.cast ||= child.castShadow;
        g.receive ||= child.receiveShadow;
        done.push(child);
      }
      collect(child, at);
    }
  };
  collect(root, new Matrix4());
  done.forEach((mesh) => {
    mesh.removeFromParent();
    if (mesh.children.length) throw new Error("A shape to join has parts of its own");
  });
  for (const { material, pos, col, cast, receive } of groups.values()) {
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new Float32BufferAttribute(pos, 3));
    geometry.setAttribute("color", new Float32BufferAttribute(col, 3));
    geometry.computeVertexNormals();
    const mesh = new Mesh(geometry, material);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    root.add(mesh);
  }
};

/** made: what a maker returned; root: the name in it of the whole thing. Returns it, its still parts joined. */
export function mergeParts(made, root) {
  joinInside(made[root], movingParts(made));
  return made;
}
