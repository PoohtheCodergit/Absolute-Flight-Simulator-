export const naturalPhysics = {
    gravity: 9.81,
    getTemperature(altitude) {
        const h = Math.max(0, altitude);
        return Math.max(216.65, 288.15 - 0.0065 * h);
    },
    getAirDensity(altitude) {
        const h = Math.max(0, altitude);
        return 1.225 * Math.exp(-h / 8500);
    },
    getWind(x, altitude, y) {
        return {
            x: 0, y: 0, z: 0
        }
    }
}