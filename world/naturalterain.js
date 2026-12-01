import * as THREE from "three";

export function createTerrain() {

    const terrainSize = 100000;

    const geometry =
        new THREE.PlaneGeometry(
            terrainSize,
            terrainSize,
            256,
            256
        );

    geometry.rotateX(-Math.PI / 2);

    const material =
        new THREE.MeshStandardMaterial({
            color: 0x556b3f,
            roughness: 1.0,
            metalness: 0.0
        });

    const terrain =
        new THREE.Mesh(
            geometry,
            material
        );

    terrain.receiveShadow = true;

    terrain.name = "Terrain";

    return terrain;
}