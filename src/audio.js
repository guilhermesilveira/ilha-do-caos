// A low idle gives way to a higher, louder motor while accelerating.
export function engineMix(speed, maxSpeed, gas, airborne = false) {
  const pace = Math.max(0, Math.min(1, speed / maxSpeed));
  const throttle = Math.abs(gas);
  return {
    rate: .72 + pace * 1.15 + throttle * .38 + (airborne ? .16 : 0),
    volume: .045 + pace * .055 + throttle * .14,
  };
}
