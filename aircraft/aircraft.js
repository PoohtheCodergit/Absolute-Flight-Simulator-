// ==========================================
// ABSOLUTE FLIGHT
// Aircraft Configuration
// ==========================================


// ==========================================
// 1. UNIVERSAL FLIGHT MODEL DEFAULTS
// ==========================================

// These are temporary simulator tuning values.
// Community aircraft creators don't need
// to configure them.

export const FlightModelDefaults = {

    lift: {
        base: 0.8,
        aoaMultiplier: 6.5,
        stallAngle: 0.26,
        stallDropoff: 8.0,
        maxCoefficient: 1.5
    },

    drag: {
        base: 0.08,
        ground: 0.03,
        gear: 0.08
    },

    controls: {
        response: 2.5,
        pitchAuthority: 0.7,
        rollAuthority: 2.0,
        yawAuthority: 0.6,
        damping: 0.95
    },

    engine: {
        spoolRate: 0.15
    },

    stability: {
        pitchDamping: 0.8,
        rollDamping: 0.9,
        yawDamping: 0.85
    }
};


// ==========================================
// 2. AIRCRAFT DATABASE
// ==========================================

// Aircraft-specific physical specifications.
// Units: kg, N, m, m².
//
// These values are carried over from your
// current configuration.

export const aircraft = {

    Boeing787_9Dreamliner: {

        name: "Boeing 787-9 Dreamliner",
        type: "Commercial Jet",

        mass: 180000,
        maxThrust: 640000,

        wingArea: 377,
        wingspan: 60.1,

        gearHeight: 2.75,

        length: 62.8
    }

};


// ==========================================
// 3. AIRCRAFT CONFIGURATION BUILDER
// ==========================================

// Combines aircraft specifications with
// the simulator's default flight model.

export function createAircraftConfig(aircraftData) {

    if (!aircraftData) {
        throw new Error("Aircraft configuration missing");
    }

    return {

        ...aircraftData,

        lift: {
            ...FlightModelDefaults.lift,
            ...aircraftData.lift
        },

        drag: {
            ...FlightModelDefaults.drag,
            ...aircraftData.drag
        },

        controls: {
            ...FlightModelDefaults.controls,
            ...aircraftData.controls
        },

        engine: {
            ...FlightModelDefaults.engine,
            ...aircraftData.engine
        },

        stability: {
            ...FlightModelDefaults.stability,
            ...aircraftData.stability
        }
    };
}