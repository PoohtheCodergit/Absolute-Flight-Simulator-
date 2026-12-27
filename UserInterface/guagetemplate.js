export class DialTemplate {
    constructor(label, type) {
        this.type = type;
        this.label = label;
        this.element = document.createElement('div');
        this.element.className = 'DialCircle';
        this.element.innerHTML = `
        <div class = 'dial-face'>
        <div class = 'dial-label'>${label}</div>
        <div class = 'dial-needle'></div>
        <div class = 'dial-value'>0</div>
        </div>
        `;
        this.needle = this.element.querySelector('.dial-needle');
        this.valueDisplay = this.element.querySelector('.dial-value');
        if (this.type === 'attitude'){
            this.createAttitude();
        }
       this.markings = document.createElement('div');
        this.markings.className = 'dial-markings';
        this.element.querySelector('.dial-face').appendChild(this.markings);
        for(let i = 0; i <= 10; i++) {
            const tick = document.createElement('div');
            tick.className = 'dial-tick';
            const angle = -135 + i * 27;
            tick.style.transform = `translate(-50%, -50%) rotate(${angle}deg) translateY(-65px)`
            this.markings.appendChild(tick);
        }
    }
    createAttitude() {
        console.log('Attitude HUD spoolup');
        this.element.classList.add('attitudeDial');
        this.needle.style.display = 'none';
        this.valueDisplay.style.display = 'none';
        const face = this.element.querySelector('.dial-face');
        const horizon = document.createElement('div');
        horizon.className = 'attitude-horizon';
        horizon.innerHTML = `
        <div class = 'attitude-background'>
            <div class = 'attitude-sky'></div>
            <div class = 'attitude-ground'></div>
        </div>

        <div class = 'attitude-aircraft'>
            <div class = 'attitude-left-wing'></div>
            <div class = 'attitude-center'></div>
            <div class = 'attitude-right-wing'></div>
        </div>`;
        face.appendChild(horizon);
        this.horizon = horizon.querySelector('.attitude-background');
    }
    update(value, maxValue = 500) {
        const percentage = Math.max(0, Math.min(1, value/maxValue));
        const angle = -135 + percentage * 270;
        this.needle.style.transform = `translateX(-50%) rotate(${angle}deg)`
        this.valueDisplay.textContent = Math.round(value);
    }
updateAttitude(pitch, roll) {
    if (this.type !== 'attitude') return;

    this.pitch = pitch;
    this.roll = roll;

    this.horizon.style.transform =
        `translateY(${pitch * 8}px) rotate(${-roll}deg)`;
}
}