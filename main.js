// Imports
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as dat from 'dat.gui';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { naturalPhysics } from './physics/naturalPhysics.js';
import planeModelUrl from 'url:./Boeing_787-8_Dreamliner_Nolivery.glb';
import { LightingConfig, SkyParameters } from './config/Lighting.js';
import { Input, registerInput, connectESP32 } from './inputs/inputManager.js';
import { aircraft, createAircraftConfig } from './aircraft/aircraft.js';
import { planeParts, registerPlaneParts } from './config/PlaneParts.js';
import { FlightEngine } from './physics/FlightEnigne.js';
import { createTerrain, getTerrainHeight } from './world/naturalterain.js';
import { DialTemplate } from './UserInterface/guagetemplate.js';
import './UserInterface/guagetemplate.css';

// Constants
const MAX_DT = 1 / 30;
const KNOTS_PER_MPS = 1.94384;
const FEET_PER_METER = 3.28084;
const CAMERA_TARGET_OFFSET = new THREE.Vector3(0, 3, 0);
const SUN_DISTANCE = 1000;

// Engine & UI Dials
const world = new FlightEngine(createAircraftConfig(aircraft.Boeing787_9Dreamliner));

function createDials() {
  const configs = [
    { label: 'AIRSPEED', id: 'airspeed' },
    { label: 'ALTITUDE', id: 'altitude' },
    { label: 'ATTITUDE', id: 'attitude' },
    { label: 'THROTTLE', id: 'throttle' },
  ];

  return configs.map(({ label, id }, index) => {
    const dial = new DialTemplate(label, id);
    dial.element.style.left = `${20 + index * 180}px`;
    document.body.appendChild(dial.element);
    return dial;
  });
}

const [speedDial, altitudeDial, attitudeDial, throttleDial] = createDials();

// Renderer, Scene & Camera
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  20000
);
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

// World, Lighting & Sky
const terrain = createTerrain();
scene.add(terrain);

const runway = new THREE.Mesh(
  new THREE.PlaneGeometry(80, 5000),
  new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.8 })
);
runway.rotation.x = -Math.PI / 2;
runway.position.set(0, 0.1, -2000);
runway.receiveShadow = true;
scene.add(runway);

scene.add(
  new THREE.AmbientLight(LightingConfig.color, LightingConfig.ambient.intensity),
  new THREE.HemisphereLight(
    LightingConfig.hemisphere.skyColor,
    LightingConfig.hemisphere.groundColor,
    LightingConfig.hemisphere.intensity
  )
);

const directionLight = new THREE.DirectionalLight(
  LightingConfig.color,
  LightingConfig.sun.intensity
);
directionLight.position.set(500, 1000, 1500);
directionLight.castShadow = true;
directionLight.shadow.normalBias = 0.05;
directionLight.shadow.bias = -0.0001;
directionLight.shadow.camera.near = 1;
directionLight.shadow.camera.far = 3000;
directionLight.shadow.camera.left = -150;
directionLight.shadow.camera.right = 150;
directionLight.shadow.camera.top = 150;
directionLight.shadow.camera.bottom = -150;
directionLight.shadow.mapSize.set(2048, 2048);
scene.add(directionLight, directionLight.target);

const sky = new Sky();
sky.scale.setScalar(45000);
scene.add(sky);
const sun = new THREE.Vector3();

function updateSky() {
  const skyUniforms = sky.material.uniforms;
  skyUniforms.turbidity.value = SkyParameters.turbidity;
  skyUniforms.rayleigh.value = SkyParameters.rayleigh;
  skyUniforms.mieCoefficient.value = SkyParameters.mieCoefficient;
  skyUniforms.mieDirectionalG.value = SkyParameters.mieDirectionalG;

  const phi = THREE.MathUtils.degToRad(90 - SkyParameters.elevation);
  const theta = THREE.MathUtils.degToRad(SkyParameters.azimuth);
  sun.setFromSphericalCoords(1, phi, theta);

  skyUniforms.sunPosition.value.copy(sun);
  renderer.toneMappingExposure = SkyParameters.exp;
}
updateSky();

// Inputs & dat.GUI
const gui = new dat.GUI();
const clock = new THREE.Clock();

const connectButton = document.getElementById('connectESP');
if (connectButton) {
  connectButton.addEventListener('click', async () => {
    console.log('Attempting ESP connection...');
    await connectESP32();
  });
}

 /* function createAtmosphereGui() {
  const folder = gui.addFolder('Real-Time Atmosphere');
  folder.add(SkyParameters, 'elevation', 0, 90, 0.1).name('Sun Elevation').onChange(updateSky);
  folder.add(SkyParameters, 'azimuth', 0, 360, 1).name('Sun Azimuth').onChange(updateSky);
  folder.add(SkyParameters, 'rayleigh', 0, 4, 0.1).name('Rayleigh (Sky Color)').onChange(updateSky);
  folder.add(SkyParameters, 'turbidity', 1, 20, 0.1).name('Turbidity (Haze)').onChange(updateSky);
  folder.add(SkyParameters, 'mieCoefficient', 0, 0.1, 0.001).name('Sun Bloom').onChange(updateSky);
  folder.add(SkyParameters, 'mieDirectionalG', 0, 1, 0.01).name('Sun Sharpness').onChange(updateSky);
  folder.add(SkyParameters, 'exp', 0, 1, 0.01).name('Exposure').onChange(updateSky);
  folder.open();
}
 */
function createFlightGui() {
  const flightData = {
    throttlePercent: 0,
    airspeed: 0,
    altitude: 0,
    aoa: 0,
    resetAircraft() {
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

  const folder = gui.addFolder('Flight Controls');
  folder
    .add(flightData, 'throttlePercent', 0, 100, 1)
    .name('Throttle (%)')
    .onChange((v) => {
      Input.throttle = v / 100;
    })
    .listen();
  folder.add(flightData, 'airspeed').name('Airspeed m/s').listen();
  folder.add(flightData, 'altitude').name('Altitude m').listen();
  folder.add(flightData, 'aoa').name('AOA deg').listen();
  folder.add(flightData, 'resetAircraft').name('Reset Flight');
  folder.open();

  return flightData;
}

//createAtmosphereGui();
const flightData = createFlightGui();
registerInput(world, flightData);
// Aircraft Loading
let airplaneContainer = null;
const nextCameraTarget = new THREE.Vector3();
const cameraDelta = new THREE.Vector3();

async function loadAircraft() {
  const manager = new THREE.LoadingManager();
  const gltfLoader = new GLTFLoader(manager);

  try {
    const gltf = await new Promise((resolve, reject) => {
      gltfLoader.load(planeModelUrl, resolve, undefined, reject);
    });

    const plane = gltf.scene;
    plane.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });

    registerPlaneParts(plane);

    // Important: Never remove the following line, even after the site goes live.
    console.table(Object.keys(planeParts));

    airplaneContainer = new THREE.Group();
    airplaneContainer.add(plane);
    scene.add(airplaneContainer);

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

// Animation & Simulation Loop
function updatePlaneParts() {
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
    const flexFactor = groundDistance < 5 ? 0 : 1;
    const flexAngle = Math.min(Math.max(liftG * 0.1, 0), 0.2) * flexFactor;

    planeParts['Wings'].rotation.z = THREE.MathUtils.lerp(
      planeParts['Wings'].rotation.z,
      flexAngle,
      0.05
    );
    planeParts['Wings.003'].rotation.z = THREE.MathUtils.lerp(
      planeParts['Wings.003'].rotation.z,
      -flexAngle,
      0.05
    );
  }
}

function updateTelemetryAndDials() {
  const speedMps = world.velocity.length();
  const heightAGL = Math.max(
    0,
    world.position.y - world.groundElevation - world.aircraft.gearHeight
  );

  speedDial.update(speedMps * KNOTS_PER_MPS, 500);
  altitudeDial.update(heightAGL * FEET_PER_METER, 50000);
  throttleDial.update(world.throttle * 100, 100);

  flightData.throttlePercent = Math.round(world.throttle * 100);
  flightData.airspeed = speedMps.toFixed(1);
  flightData.altitude = (world.position.y - world.groundElevation).toFixed(1);
  flightData.aoa = THREE.MathUtils.radToDeg(world.getAoA()).toFixed(1);
  const euler = new THREE.Euler().setFromQuaternion(
    world.quaternion, 'YXZ'
  )
  const pitch  = THREE.MathUtils.radToDeg(euler.x);
  const roll = THREE.MathUtils.radToDeg(euler.z);

attitudeDial.updateAttitude(pitch, roll);
}

function animate() {
  requestAnimationFrame(animate);

  world.inputPitch = Input.pitch;
  world.inputRoll = Input.roll;
  world.inputYaw = Input.yaw;
  
  world.brakes = Input.brake ? 1 : 0;
  
  const dt = Math.min(MAX_DT, clock.getDelta());
  terrain.updateTerrain(world.position.x, world.position.z);
  terrain.updateFade(dt);
  world.groundElevation = getTerrainHeight(world.position.x, world.position.z);
  const altitude = Math.max(0, world.position.y - world.groundElevation);
  const temp = naturalPhysics.getTemperature(altitude);
  const airDensity = naturalPhysics.getAirDensity(altitude);
  const wind = naturalPhysics.getWind(world.position.x, altitude, world.position.z);
  world.environment = {
    gravity: naturalPhysics.gravity, temp, airDensity, wind
  }
  const throttleRate = 0.15;
  if (!Input.espConnected) {
    Input.throttle = THREE.MathUtils.clamp(
      Input.throttle + Input.throttleDirection * throttleRate * dt, 0, 1
    );
  }
  world.throttle = Input.throttle;
  world.step(dt);

  updateTelemetryAndDials();

  if (airplaneContainer) {
    airplaneContainer.position.copy(world.position);
    airplaneContainer.quaternion.copy(world.quaternion);
    airplaneContainer.updateMatrixWorld(true);

    directionLight.position.copy(airplaneContainer.position).addScaledVector(sun, SUN_DISTANCE);
    directionLight.target.position.copy(airplaneContainer.position);
    directionLight.target.updateMatrixWorld();

    updatePlaneParts();

    nextCameraTarget.copy(world.position).add(CAMERA_TARGET_OFFSET);
    cameraDelta.subVectors(nextCameraTarget, controls.target);
    camera.position.add(cameraDelta);
    controls.target.copy(nextCameraTarget);
  }

  sky.position.copy(camera.position);

  controls.update();
  renderer.render(scene, camera);
}

loadAircraft();
animate();