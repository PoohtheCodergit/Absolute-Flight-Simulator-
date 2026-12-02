import * as THREE from "three";
export function getTerrainHeight(x, z) {
    return (
        Math.sin(x * 0.00005) * 25 +
        Math.cos(z * 0.00005) * 15
    );
}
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
    const position = geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
        const x = position.getX(i);
        const z = position.getZ(i);
        const y = getTerrainHeight(x, z);
        position.setY(i, y);
    }
    geometry.computeVertexNormals();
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