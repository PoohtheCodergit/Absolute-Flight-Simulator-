import { codeList } from "../keybinders";

export const Input = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  brake: false,
  throttle: 0,
  throttleDirection: 0,

  espConnected: false
};

export async function connectESP32() {

  const port =
    await navigator.serial.requestPort();

  await port.open({
    baudRate: 115200
  });

  Input.espConnected = true;

  const decoder =
    new TextDecoder();

  const reader =
    port.readable.getReader();

  let buffer = "";

  while (true) {

    const {
      value,
      done
    } = await reader.read();

    if (done) break;

    buffer += decoder.decode(value);

    const lines =
      buffer.split("\n");

    buffer = lines.pop();

    for (const line of lines) {

      const parts =
        line.trim().split(",");

      if (parts.length !== 4)
    continue;

Input.pitch =
    parseFloat(parts[0]);

Input.roll =
    parseFloat(parts[1]);

Input.throttle =
    parseFloat(parts[2]);

const button =
    parseInt(parts[3]);

Input.brake =
    button === 1;
    }

  }

}

export function registerInput(world, flightData) {

  window.addEventListener("keydown", e => {

    if (Input.espConnected)
      return;

    if (
      e.code === codeList.KeyS ||
      e.code === codeList.ArrowDown
    ) {
      Input.pitch = 1;
    }

    if (
      e.code === codeList.KeyW ||
      e.code === codeList.ArrowUp
    ) {
      Input.pitch = -1;
    }

    if (
      e.code === codeList.KeyD ||
      e.code === codeList.ArrowLeft
    ) {
      Input.roll = -1;
    }

    if (
      e.code === codeList.KeyA ||
      e.code === codeList.ArrowRight
    ) {
      Input.roll = 1;
    }

    if (
      e.code === codeList.KeyV
    ) {
      Input.yaw = -1;
    }

    if (
      e.code === codeList.KeyN
    ) {
      Input.yaw = 1;
    }

    if (
      e.code === codeList.Space
    ) {
      Input.brake = true;
    }

    if (
      e.code === codeList.KeyQ
    ) {
      Input.throttleDirection = 1;
    }

    if (
      e.code === codeList.KeyE
    ) {
      Input.throttleDirection = -1;
    }

  });

  window.addEventListener("keyup", e => {

    if (Input.espConnected)
      return;

    if (
      e.code === codeList.KeyW ||
      e.code === codeList.KeyS ||
      e.code === codeList.ArrowUp ||
      e.code === codeList.ArrowDown
    ) {
      Input.pitch = 0;
    }

    if (
      e.code === codeList.KeyA ||
      e.code === codeList.KeyD ||
      e.code === codeList.ArrowLeft ||
      e.code === codeList.ArrowRight
    ) {
      Input.roll = 0;
    }

    if (
      e.code === codeList.KeyV ||
      e.code === codeList.KeyN
    ) {
      Input.yaw = 0;
    }

    if (
      e.code === codeList.Space
    ) {
      Input.brake = false;
    }

    if (e.code === codeList.KeyQ ||
        e.code === codeList.KeyE
    ) {
      Input.throttleDirection = 0
    }

  });

}