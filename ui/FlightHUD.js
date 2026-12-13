import { AirspeedTapeINDICATOR } from './ui/Airspeedtapeindicator.css'
export class FlightHUD {
    constructor() {
        this.airspeedtape = new AirspeedTapeINDICATOR();
        this.element.appendChild(this.airspeedtape.element);
        this.element = document.createElement('div');
        this.element.id = 'flightHUD';
        this.element.innerHTML = `
            <div id="hudContent">
                <div id="airspeed">Airspeed: 0 m/s</div>
                <div id="altitude">Altitude: 0 m</div>
                <div id="aoa">AOA: 0°</div>
                <div id="throttle">Throttle: 0%</div>
            </div>
        `;
        document.body.appendChild(this.element);
        this.units = 'aviation'
    }
    setUnits(units) {
        this.units = units;
    }
    update(world) {
        const metricAirspeed = this.units === 'metric';
        const speed = world.velocity.length();
        const altitude = world.position.y - world.groundElevation;
        const displayAirspeed = metricAirspeed ? speed.toFixed(2) + ' m/s' : (speed * 1.94384).toFixed(2) + ' KTS';
        const displayAltitude = metricAirspeed ? altitude.toFixed(2) + ' m' : (altitude * 3.28084).toFixed(2) + ' ft';
        this.element.innerHTML = `
            <h2><strong>Flight Info</strong></h2>
            <p>Airspeed: ${displayAirspeed} KTS</p>
            <p>Altitude: ${displayAltitude}</p>
            <p>AOA: ${ (world.aoa * 180 / Math.PI).toFixed(2) }°</p>
            <p>Throttle: ${ (world.throttle * 100).toFixed(2) }%</p>
        `;
    }
}