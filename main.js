// Imports
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { codeList } from './keybinders.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import planeModelUrl from 'url:./Boeing_787-8_Dreamliner_Nolivery.glb';
import * as dat from 'dat.gui';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { LightingConfig, SkyParameters } from './config/Lighting.js';
import { Input, registerInput, connectESP32 } from './inputs/inputManager.js';
import { aircraft,createAircraftConfig } from './aircraft/aircraft.js';
import { planeParts, registerPlaneParts } from './config/PlaneParts.js';
import { FlightEngine } from './physics/FlightEnigne.js';
import { createTerrain, getTerrainHeight } from './world/naturalterain.js';
import { FlightHUD } from './ui/FlightHUD.js';
import  './ui/FlightHUD.css';

// Engine & Renderer
const world = new FlightEngine(createAircraftConfig(aircraft.Boeing787_9Dreamliner));
const hud = new FlightHUD();
const gui = new dat.GUI();
const clock = new THREE.Clock();

window.addEventListener('keydown', (event) => {
  if (event.code === 'KeyU' && !event.repeat) {
    hud.setUnits(
      hud.units === 'metric' ? 'aviation' : 'metric'
    )
  }
});

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 20000);
camera.position.set(0, 35, 120);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 2, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.05;
controls.minDistance = 10;
controls.maxDistance = 500;
controls.maxPolarAngle = Math.PI / 2 - 0.05;
controls.minPolarAngle = 0.05;
controls.enablePan = false;
controls.rotateSpeed = 0.5;
controls.update();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// World & Lighting
const terrain = createTerrain();
scene.add(terrain);

const runwayGeo = new THREE.PlaneGeometry(80, 5000);
const runwayMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 });
const runway = new THREE.Mesh(runwayGeo, runwayMat);
runway.rotation.x = -Math.PI / 2;
runway.position.set(0, 0.1, -2000);
runway.receiveShadow = true;
scene.add(runway);

scene.add(new THREE.AmbientLight(LightingConfig.color, LightingConfig.ambient.intensity));
scene.add(
  new THREE.HemisphereLight(
    LightingConfig.hemisphere.skyColor,
    LightingConfig.hemisphere.groundColor,
    LightingConfig.hemisphere.intensity
  )
);

const directionLight = new THREE.DirectionalLight(LightingConfig.color, LightingConfig.sun.intensity);
directionLight.position.set(500, 1000, 1500);
directionLight.castShadow = true;
directionLight.shadow.normalBias = 0.05;
directionLight.shadow.bias = -0.0001;
directionLight.shadow.camera.near = 10;
directionLight.shadow.camera.far = 2000;
directionLight.shadow.camera.left = -100;
directionLight.shadow.camera.right = 100;
directionLight.shadow.camera.top = 100;
directionLight.shadow.camera.bottom = -100;
directionLight.shadow.mapSize.set(2048, 2048);
scene.add(directionLight);
scene.add(directionLight.target);

const sky = new Sky();
sky.scale.setScalar(45000);
scene.add(sky);
const sun = new THREE.Vector3();

function updateSky() {
  const skyUni = sky.material.uniforms;
  skyUni['turbidity'].value = SkyParameters.turbidity;
  skyUni['rayleigh'].value = SkyParameters.rayleigh;
  skyUni['mieCoefficient'].value = SkyParameters.mieCoefficient;
  skyUni['mieDirectionalG'].value = SkyParameters.mieDirectionalG;

  const phi = THREE.MathUtils.degToRad(90 - SkyParameters.elevation);
  const theta = THREE.MathUtils.degToRad(SkyParameters.azimuth);
  sun.setFromSphericalCoords(1, phi, theta);

  skyUni['sunPosition'].value.copy(sun);
  directionLight.position.copy(sun).multiplyScalar(1000);
  renderer.toneMappingExposure = SkyParameters.exp;
}
updateSky();

// Inputs & UI
const connectButton = document.getElementById('connectESP');
if (connectButton) {
  connectButton.addEventListener('click', async () => {
    console.log('Attempting ESP connection...');
    await connectESP32();
  });
}

const skyFolder = gui.addFolder('Real-Time Atmosphere');
skyFolder.add(SkyParameters, 'elevation', 0, 90, 0.1).name('Sun Elevation').onChange(updateSky);
skyFolder.add(SkyParameters, 'azimuth', 0, 360, 1).name('Sun Azimuth').onChange(updateSky);
skyFolder.add(SkyParameters, 'rayleigh', 0, 4, 0.1).name('Rayleigh (Sky Color)').onChange(updateSky);
skyFolder.add(SkyParameters, 'turbidity', 1, 20, 0.1).name('Turbidity (Haze)').onChange(updateSky);
skyFolder.add(SkyParameters, 'mieCoefficient', 0, 0.1, 0.001).name('Sun Bloom').onChange(updateSky);
skyFolder.add(SkyParameters, 'mieDirectionalG', 0, 1, 0.01).name('Sun Sharpness').onChange(updateSky);
skyFolder.add(SkyParameters, 'exp', 0, 1, 0.01).name('Exposure').onChange(updateSky);
skyFolder.open();

const flightFolder = gui.addFolder('Flight Controls');
const flightData = {
  throttlePercent: 0,
  airspeed: 0,
  altitude: 0,
  aoa: 0,
  resetAircraft() {
    if (!world) return;

    world.position.set(0, 20, 0);
    world.velocity.set(0, 0, 0);
    world.angularVelocity.set(0, 0, 0);
    world.quaternion.identity();
    world.throttle = 0;

    world.inputPitch = 0;
    world.inputRoll = 0;
    world.inputYaw = 0;

    world.airplanePitch = 0;
    world.airplaneRoll = 0;
    world.airplaneYaw = 0;

    flightData.throttlePercent = 0;
  },
};

flightFolder
  .add(flightData, 'throttlePercent', 0, 100, 1)
  .name('Throttle (%)')
  .onChange((v) => {
    world.throttle = v / 100;
  })
  .listen();
flightFolder.add(flightData, 'airspeed').name('Airspeed m/s').listen();
flightFolder.add(flightData, 'altitude').name('Altitude m').listen();
flightFolder.add(flightData, 'aoa').name('AOA deg').listen();
flightFolder.add(flightData, 'resetAircraft').name('Reset Flight');
flightFolder.open();

registerInput(world, flightData);

// Aircraft Loading
let plane = null;
let airplaneContainer = null;
const targetOffset = new THREE.Vector3(0, 3, 0);
const prevTarget = new THREE.Vector3();
const newTarget = new THREE.Vector3();
const delta = new THREE.Vector3();

const manager = new THREE.LoadingManager();

async function initAirplane() {
  const gltfLoader = new GLTFLoader(manager);
  try {
    const gltf = await new Promise((resolve, reject) => {
      gltfLoader.load(planeModelUrl, resolve, undefined, reject);
    });

    plane = gltf.scene;
    registerPlaneParts(plane);

    // Important: Never remove the following line, even after the site goes live.
    console.table(Object.keys(planeParts));

    airplaneContainer = new THREE.Group();
    scene.add(airplaneContainer);
    airplaneContainer.add(plane);

    plane.updateMatrixWorld(true);
    const bbox = new THREE.Box3().setFromObject(plane);
    const center = new THREE.Vector3();
    bbox.getCenter(center);

    plane.position.set(-center.x, -bbox.min.y - 7.05, -center.z);
    plane.rotation.y = -Math.PI / 2;
    plane.updateMatrixWorld(true);

    controls.target.copy(world.position);
    controls.update();
  } catch (err) {
    console.error('Failed to load airplane GLTF', err);
  }
}

// Loop & Animation
function animatePlaneParts() {
  if (!world) return;

  if (planeParts['Wings.001'] && planeParts['Wings.002']) {
    planeParts['Wings.001'].rotation.z = THREE.MathUtils.lerp(
      planeParts['Wings.001'].rotation.z,
      world.airplaneRoll * 0.3,
      0.1
    );
    planeParts['Wings.002'].rotation.z = THREE.MathUtils.lerp(
      planeParts['Wings.002'].rotation.z,
      -world.airplaneRoll * 0.3,
      0.1
    );
  }

  if (planeParts['Wings'] && planeParts['Wings.003']) {
    const groundDistance = world.position.y - world.groundElevation;
    const liftG = Math.abs(world.velocity.y) / 9.81;
    const flexAngle = Math.min(Math.max(liftG * 0.1, 0), 0.2) * (groundDistance < 5 ? 0 : 1);
    planeParts['Wings'].rotation.z = THREE.MathUtils.lerp(planeParts['Wings'].rotation.z, flexAngle, 0.05);
    planeParts['Wings.003'].rotation.z = THREE.MathUtils.lerp(planeParts['Wings.003'].rotation.z, -flexAngle, 0.05);
  }
}

function animate() {
  requestAnimationFrame(animate);

  world.inputPitch = Input.pitch;
  world.inputRoll = Input.roll;
  world.inputYaw = Input.yaw;
  world.throttle = Input.throttle;
  world.brakes = Input.brake ? 1 : 0;
  world.groundElevation = getTerrainHeight(world.position.x, world.position.z);

  const dt = Math.min(1 / 30, clock.getDelta());
  world.step(dt);
  hud.update(world);
  if (airplaneContainer) {
    airplaneContainer.position.copy(world.position);
    airplaneContainer.quaternion.copy(world.quaternion);
    airplaneContainer.updateMatrixWorld(true);

    directionLight.target.position.copy(airplaneContainer.position);
    directionLight.target.updateMatrixWorld();

    animatePlaneParts();

    prevTarget.copy(controls.target);
    newTarget.copy(world.position).add(targetOffset);
    delta.subVectors(newTarget, prevTarget);

    camera.position.add(delta);
    controls.target.copy(newTarget);
  }

  sky.position.copy(camera.position);

  flightData.airspeed = world.velocity.length().toFixed(1);
  flightData.altitude = (world.position.y - world.groundElevation).toFixed(1);
  flightData.aoa = THREE.MathUtils.radToDeg(world.getAoA()).toFixed(1);

  controls.update();
  renderer.render(scene, camera);
}

initAirplane().then(animate);