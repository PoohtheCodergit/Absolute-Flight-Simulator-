import * as THREE from "three";

export function getTerrainHeight(x, z) {
  return Math.sin(x * 0.00005) * 25 + Math.cos(z * 0.00005) * 15;
}
function touchGRASS(chunkX, chunkZ) {
  const count = 10000;
  const chunkSize = 4000;
  const geometry = new THREE.PlaneGeometry(0.4, 1.5);
  geometry.translate(0, 0.75, 0);
  const material = new THREE.MeshStandardMaterial({color: 'green', side: THREE.DoubleSide, roughness: 1})
  const grass = new THREE.InstancedMesh(geometry, material, count);
  const dumdum = new THREE.Object3D();
  for (let i =0; i < count; i++) {
    const x = (Math.random() - 0.5) * chunkSize;
    const z = (Math.random() - 0.5) * chunkSize;
    const universeX = x + chunkX * chunkSize;
    const universeZ = z + chunkZ * chunkSize;
    dumdum.position.set(x, getTerrainHeight(universeX, universeZ), z);
    dumdum.rotation.y = Math.random() * Math.PI;
    dumdum.scale.setScalar(0.7 + Math.random() * 0.6);
    dumdum.updateMatrix();
    grass.setMatrixAt(i, dumdum.matrix);
  }
  grass.instanceMatrix.needsUpdate = true;
  grass.computeBoundingSphere();
  return grass;
}
export function createTerrainChunks(chunkX, chunkZ) {
  const chunksize = 4000;
  const segment = 64;
  const geometry = new THREE.PlaneGeometry(chunksize, chunksize, segment, segment);
  geometry.rotateX(-Math.PI  / 2);
  const position = geometry.attributes.position;
  const offsetX = chunkX * chunksize;
  const offsetZ = chunkZ * chunksize;
  for (let i = 0; i < position.count; i++) {
    const localX = position.getX(i);
    const localZ = position.getZ(i);
    const worldX = localX + offsetX;
    const worldZ = localZ + offsetZ;
    position.setY(i, getTerrainHeight(worldX, worldZ))
  };
  geometry.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({color: 0x4d6b2d, roughness: 1, metalness: 0, transparent: true, opacity: 1});
  const chunk = new THREE.Mesh(geometry, material);
  chunk.position.set(offsetX, 0, offsetZ);
  chunk.receiveShadow = true;
  const grass = touchGRASS(chunkX, chunkZ);
  chunk.add(grass);
  return chunk;
}
export function createTerrain() {
  const world = new THREE.Group();
  const loadedChunks = new Map();
  const chunkSize = 4000;
  const renderDistance = 3;
  world.updateTerrain = function(x,z) {
    const centerX = Math.round(x / chunkSize);
    const centerZ = Math.round(z / chunkSize);
    const needed = new Set();
    for (let dx = -renderDistance; dx <= renderDistance; dx++) {
      for (let dz = -renderDistance; dz <= renderDistance; dz++) {
        const chunkX = centerX + dx;
        const chunkZ = centerZ + dz;
        const key = `${chunkX}, ${chunkZ}`
        needed.add(key);
        if (!loadedChunks.has(key)) {
          const chunk = createTerrainChunks(chunkX, chunkZ);
          world.add(chunk);
          loadedChunks.set(key, chunk);
        }
      }
    }
    for (const [key, chunk] of loadedChunks) {
      if(!needed.has(key)) {
        for (const child of chunk.children) {
          child.geometry?.dispose();
          child.material?.dispose();
        }
        world.remove(chunk);
        chunk.geometry.dispose();
        chunk.material.dispose();
        loadedChunks.delete(key);
      }
    }
  };

  world.updateFade = function(dt) {
    for (const chunk of loadedChunks.values()){
      chunk.material.opacity = Math.min(1, chunk.material.opacity + dt * 1.5)
    }
  }
  world.updateTerrain(0, 0);
  return world;
}