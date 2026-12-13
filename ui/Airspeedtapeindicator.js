export class AirspeedTapeINDICATOR {
    constructor() {
        this.element = document.createElement('div');
        this.element.className = 'airspeed tape';
        this.element.innerHTML = `
        <div class='speed-scale'></div>
        <div class='speed-pointer'>
        <span class ='speed-value'>0</span>
        </div>
        <div class = 'speed-unit'> KTS </div>
        `;        
    }
    update(world, units = 'aviation') {
        const speed = world.velocity.length();
        const displaySpeed = units === 'metric' ? speed : speed * 1.94385
        const pointer = this.element.querySelector('speed-pointer')
        const unit = this.element.querySelector('speed-unit')
        pointer.textContent = Math.round(displaySpeed);
        unit.textContent = unit === 'metric' ? 'm/s' : 'KTS'
    }
}