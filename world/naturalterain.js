import * as THREE from "three";

export function getTerrainHeight(x, z) {
  return Math.sin(x * 0.00005) * 25 + Math.cos(z * 0.00005) * 15;
}

export function createTerrain() {
  const world = new THREE.Group();

  // Main terrain
  const terrainSize = 100000;
  const geometry = new THREE.PlaneGeometry(terrainSize, terrainSize, 1024, 1024);
  geometry.rotateX(-Math.PI / 2);

  const position = geometry.attributes.position;

  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const z = position.getZ(i);

    position.setY(i, getTerrainHeight(x, z));
  }

  geometry.computeVertexNormals();

  const terrainMaterial = new THREE.MeshStandardMaterial({
    color: 0x4d6b2d,
    roughness: 1,
    metalness: 0,
  });

  const terrain = new THREE.Mesh(geometry, terrainMaterial);
  terrain.receiveShadow = true;
  world.add(terrain);

  // GeoFS-style grass clutter
  const grassMaterial = new THREE.MeshStandardMaterial({
    color: 0x4a7a20,
    side: THREE.DoubleSide,
  });

  const bladeGeometry = new THREE.PlaneGeometry(0.7, 1.8);
  const grassCount = 2500;

  for (let i = 0; i < grassCount; i++) {
    const grass = new THREE.Mesh(bladeGeometry, grassMaterial);

    // Around airport area
    const x = (Math.random() - 0.5) * 4000;
    const z = (Math.random() - 0.5) * 4000;
    const y = getTerrainHeight(x, z);

    grass.position.set(x, y + 0.9, z);
    grass.rotation.y = Math.random() * Math.PI;
    grass.scale.multiplyScalar(0.7 + Math.random() * 1.3);
    grass.castShadow = true;
    world.add(grass);

    // Cross plane for fuller look
    const grass2 = grass.clone();
    grass2.rotation.y += Math.PI / 2;
    world.add(grass2);
  }

  return world;
}