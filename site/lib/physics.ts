// Tiny integrators — no physics engine needed (§12.3).

/** Damped pendulum around a pin. θ in degrees. Period ≈ 1.1s, settles in ≈ 2.5s. */
export class Pendulum {
  angle = 0;
  vel = 0;
  constructor(
    public stiffness = 32, // (2π/1.1)²
    public damping = 2.4,
    public max = 9,
  ) {}
  kick(deg: number) {
    this.vel += deg * 6;
  }
  step(dt: number, externalTorque = 0) {
    const d = Math.min(dt, 1 / 30);
    const acc = -this.stiffness * this.angle - this.damping * this.vel + externalTorque;
    this.vel += acc * d;
    this.angle += this.vel * d;
    if (this.angle > this.max) { this.angle = this.max; this.vel *= -0.3; }
    if (this.angle < -this.max) { this.angle = -this.max; this.vel *= -0.3; }
    return this.angle;
  }
  get resting() {
    return Math.abs(this.angle) < 0.01 && Math.abs(this.vel) < 0.01;
  }
}

/** Critically-damped-ish spring toward a target (for followers like the bubble). */
export class Spring {
  value: number;
  vel = 0;
  constructor(v = 0, public stiffness = 60, public damping = 14) {
    this.value = v;
  }
  step(target: number, dt: number) {
    const d = Math.min(dt, 1 / 30);
    const acc = this.stiffness * (target - this.value) - this.damping * this.vel;
    this.vel += acc * d;
    this.value += this.vel * d;
    return this.value;
  }
}
