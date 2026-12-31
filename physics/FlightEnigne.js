import * as THREE from 'three';
export class FlightEngine {
    constructor(aircraft) {
        this.aircraft = aircraft;
        this.position = new THREE.Vector3(0,20,0);
        this.quaternion = new THREE.Quaternion();
        this.velocity = new THREE.Vector3();
        this.angularVelocity = new THREE.Vector3();
        this.throttle = 0;
        this.airplanePitch = 0;
        this.airplaneRoll = 0;
        this.airplaneYaw = 0;
        this.inputPitch = 0;
        this.inputRoll = 0;
        this.inputYaw = 0;
        this.groundElevation = 0;
        this.brakes = 0;
        this.aoa = 0;
        this.groundContactConnection = false;
        this.justLanded = false;
        this.landingSpeed = 0;
    }
    updateControls() {
            this.airplanePitch = this.inputPitch * this.aircraft.controls.pitchAuthority;
            this.airplaneRoll = this.inputRoll * this.aircraft.controls.rollAuthority;
           this.airplaneYaw = this.inputYaw * this.aircraft.controls.yawAuthority;   
    }
    applyThrust(dt) {
        const thrust = this.throttle * this.aircraft.maxThrust;
        const forwardmovement = new THREE.Vector3(0, 0, -1) .applyQuaternion(this.quaternion);
        this.velocity.add(forwardmovement.multiplyScalar(thrust * dt / this.aircraft.mass));
    } 
    applyGravity(dt) {
        this.velocity.y -= 9.81 * dt;
    }
    updatePosition(dt) {
        this.position.add(this.velocity.clone().multiplyScalar(dt));
    }
    applyRotation(dt) {
        const airspeed = this.velocity.length();
        const authorityFactor = THREE.MathUtils.clamp(airspeed / 100, 0, 1);
        const targetPitch = this.airplanePitch * authorityFactor;
        const targetRoll = this.airplaneRoll * authorityFactor;
        const targetYaw = this.airplaneYaw * authorityFactor;
        const response = 1 - Math.exp(-this.aircraft.controls.response * dt);
        this.angularVelocity.x += targetPitch * response;
        this.angularVelocity.y = THREE.MathUtils.lerp(this.angularVelocity.y, targetYaw, response);
        this.angularVelocity.z = THREE.MathUtils.lerp(this.angularVelocity.z, targetRoll, response);
        const dampingFactor = Math.pow(this.aircraft.controls.damping, dt * 60);
        this.angularVelocity.multiplyScalar(dampingFactor);
        const angularVelocityQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.angularVelocity.x * dt, this.angularVelocity.y * dt, this.angularVelocity.z * dt));
        this.quaternion.multiply(angularVelocityQuat).normalize();
    }
    applyLift(dt) {
        const airspeed = this.velocity.length();
        const airDensity = this.environment?.airDensity ?? 1.225 * Math.exp(-this.position.y / 8500);
        let coefficientOfLift = this.aircraft.lift. base + this.aircraft.lift.aoaMultiplier * this.aoa;
        this.currentCL = coefficientOfLift;
        const stallAngle = this.aircraft.lift.stallAngle;
        if (Math.abs(this.aoa) > stallAngle) {
            const excessAoA = Math.abs(this.aoa) - stallAngle;
            coefficientOfLift *= Math.max(0, 1 - excessAoA * 4);
        }
        const lift = coefficientOfLift * airspeed * airspeed * this.aircraft.wingArea * airDensity * 0.5;
        this.currentLift = lift;
        this.currentWeight = this.aircraft.mass * 9.81;
        this.liftToWeightRatio = this.currentLift / this.currentWeight;
        const liftAcceleration = lift / this.aircraft.mass;
        const liftDirection = new THREE.Vector3(0, 1, 0).applyQuaternion(this.quaternion);
        this.verticalLift = lift * liftDirection.y;
        this.verticalLiftRatio = this.verticalLift / (this.aircraft.mass * 9.81);
        this.velocity.add(liftDirection.multiplyScalar(liftAcceleration * dt));
    }
    applyDrag(dt) {
        const airspeed = this.velocity.length();
        if (airspeed < 0.1) return;
        const airDensity = 1.225 * Math.exp(-this.position.y / 8500);
        const drag = 0.5 *airDensity * airspeed * airspeed * this.aircraft.drag.base * this.aircraft.wingArea;
        const dragAcceleration = drag / this.aircraft.mass;
        const dragDirection = this.velocity.clone().normalize().negate();
        this.velocity.add(dragDirection.multiplyScalar(dragAcceleration * dt));
    }
    getAoA() {
        const localVelocity = this.velocity.clone().applyQuaternion(this.quaternion.clone().invert());
                if (this.velocity.lengthSq() < 0.1) {
            return 0;
        }
        return Math.atan2(-localVelocity.y, Math.abs(localVelocity.z));
    }
    applyGroundContact() {
        const contactHeight = this.groundElevation + this.aircraft.gearHeight;
        const tolerance = 0.05;
        const touchingGround = this.position.y <= contactHeight +tolerance;
        this.justLanded = touchingGround && !this.groundContactConnection;
        if(this.justLanded) {
            this.landingSpeed = Math.max(0, -this.velocity.y);
            if (this.landingSpeed < 2) {
                this.landingType = 'Smooth Criminal'
            } else if (this.landingSpeed <4 ) {
                this.landingType = '*Uhm*'
            } else if (this.landingSpeed < 6) {
                this.landingType = 'HARDih'
            } else {
                this.landingType = 'AHHHHHHHHHHHHHHHHHHHHHHHH'
            }
            console.log(`TOUCH GRASSSSSS ${this.landingType} speed: ${this.landingSpeed.toFixed(2)} m/s`);
        }
        this.groundContactConnection = touchingGround;
        if (touchingGround) {
            this.position.y = contactHeight;
            if (this.velocity.y < 0) {
                 this.velocity.y = 0;
            };
        }
    };
    applyPitchStability(dt) {
        const restoringAcceleration = -this.aoa;
        const airspeed = this.velocity.length();
        const airDensity = 1.225 * Math.exp(-this.position.y / 8500);
        const dynamicPressure = 0.5 * airDensity * airspeed * airspeed;
        const refrenceChord = this.aircraft.wingArea / this.aircraft.wingspan;
        const restoringMoment = restoringAcceleration * dynamicPressure * refrenceChord * this.aircraft.wingArea;
        const pitchInertia = this.aircraft.mass * (Math.pow(this.aircraft.length, 2) + Math.pow(refrenceChord, 2)) / 12;
        const angularAcceleration = pitchInertia > 0 ? restoringMoment / pitchInertia : 0;
        this.angularVelocity.x += angularAcceleration * dt;
    };
    step(dt) {
        this.aoa = this.getAoA();
        this.updateControls();
        this.applyThrust(dt);
        this.applyLift(dt);
        this.applyDrag(dt);
        this.applyGravity(dt);
       // this.applyPitchStability(dt);
        this.applyRotation(dt);
        this.updatePosition(dt);
        this.applyGroundContact();
       
    }


}