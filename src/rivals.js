// One decision per rival per simulation step. Distances are metres, speeds are m/s.
// A straight overtake takes time. Check the moving traffic at the destination
// before committing, not just the empty road beside the car right now.
function clearPass(car, lane, traffic) {
  for (const other of traffic) {
    if (other === car || other.finish || Math.abs(other.height - car.height) > 1.3) continue;
    if (other === player && crash.ghost) continue;
    const gap = other.s - car.s;
    const ahead = gap + (other.v - car.v) * 0.7;
    if (Math.max(gap, ahead) < -6 || Math.min(gap, ahead) > 14) continue;
    const projectedX = other.x + clamp(other.vx * 0.45, -2, 2);
    if (Math.abs(lane - projectedX) < 2.55 || Math.abs(lane - other.x) < 2.3) return false;
    if (other.passUntil > raceClock && Math.abs(other.passLane - lane) < 2.55) return false;
  }
  return true;
}

function chooseLine(car, traffic, preferred) {
  const edge = roadWidth - 2;
  const intent = car.passUntil > raceClock ? car.passLane : preferred;
  let lead = null;
  let gap = Infinity;
  const reach = clamp(9 + car.v * 0.24, 13, 31);
  for (const other of traffic) {
    if (other === car || other.finish || Math.abs(other.height - car.height) > 1.3) continue;
    if (other === player && crash.ghost) continue;
    const distance = other.s - car.s;
    if (distance <= 0 || distance >= gap || distance > reach) continue;
    const lateral = other.x - car.x;
    if (Math.abs(lateral) > 2.52 && Math.abs(other.x - intent) > 2.36) continue;
    lead = other;
    gap = distance;
  }
  if (!lead) return clamp(intent, -edge, edge);

  const closing = car.v - lead.v;
  if (closing > 0.45 || gap < 10) {
    // Prefer the shorter move. A committed pass avoids weaving on adjacent ticks.
    const side = car.x < lead.x ? -1 : 1;
    const options = [lead.x + 3.5 * side, lead.x - 3.5 * side];
    if (car.passUntil > raceClock) options.unshift(car.passLane);
    for (const lane of options) {
      if (Math.abs(lane) > edge || Math.abs(lead.x - lane) < 2.55) continue;
      if (!clearPass(car, lane, traffic)) continue;
      if (lane !== car.passLane || car.passUntil <= raceClock) {
        car.passLane = lane;
        car.passUntil = raceClock + 1.15;
      }
      if (Math.abs(car.x - lead.x) >= 2.18) return lane;
      // Hold the chosen line but slow down until we are actually alongside.
      break;
    }
  }
  if (Math.abs(car.x - lead.x) < 2.2) {
    // Limit closing speed only if both cars occupy the same line.
    car.followSpeed = Math.max(0, lead.v + (gap - 6.4) * 1.65);
  }
  if (car.passUntil > raceClock) return car.passLane;
  return Math.abs(car.x - lead.x) > 2.3 ? car.x : car.lane;
}

function pilot(car, dt, traffic) {
  const { index: i, s, x } = car;
  if (car.finish) {
    car.v = damp(car.v, 0, 1.6, dt);
    car.vx *= 0.97;
    move(car, dt);
    return;
  }

  // Set up for the next bend while keeping the starting grid stable.
  const bend = curve(s + 11);
  const look = curve(s + clamp(car.v * 0.75, 15, 62));
  const apex = clamp(bend * 75 - look * 46, -1.45, 1.45);
  const preferred = [-5.83, -1.99, 1.99, 5.83][(Math.floor((s + i * 80) / 520) * 3 + i * 7 + 2) % 4];
  if (s > 85) car.lane = damp(car.lane, clamp(preferred + apex, -6.35, 6.35), 0.84, dt);
  car.followSpeed = Infinity;
  let target = chooseLine(car, traffic, car.lane + 0.32 * sin(s * 0.021 + i));
  target = protectSpace(car, traffic, target);
  const pace = [-9.5, 3.3, 9][config.skill] + (save.mode === 0 ? min(16, save.event * 0.42) - 2 : 0);
  let desired = 62.5 + pace + 2.35 * i + sin(s * 0.009 + 2 * i) * 2.25 - min(14, abs(bend) * 381);
  if (s > 120) desired += clamp((player.s - s) * 0.014, 0, 3.2);
  // Save boosts for an open stretch. Pads still work in corners.
  if (Math.abs(look) < 0.009 && !Number.isFinite(car.followSpeed) &&
      floor((s + i * 178) / 108) % 8 === 4) car.boost = max(car.boost, 0.16);
  if (car.boost) desired += 14.3;
  desired = min(desired, cornerPace(s), car.followSpeed);
  const accel = (12.9 + i * 0.53 + config.skill * 1.12) * (1 - car.v / 157);
  const braking = car.followSpeed < car.v ? 27 : 12;
  car.v = max(0, car.v + clamp(desired - car.v, -braking * dt, accel * dt));
  car.vx = damp(car.vx, clamp((target - x) * 1.85, -5.75, 5.75) * clamp(car.v / 12), 6, dt);
  car.slip = damp(car.slip, car.vx * 0.009 + bend * 1.83, 5, dt);
  move(car, dt);
}


// Do not cut across a car already alongside or approaching quickly from behind.
// Reserve space on both sides even when the driver ahead changes their mind.
function protectSpace(car, traffic, target) {
  let left = -roadWidth + 1.5, right = roadWidth - 1.5;
  for (const other of traffic) {
    if (car === other || other.finish || abs(other.height - car.height) > 1.3) continue;
    if (other === player && crash.ghost) continue;
    const gap = other.s - car.s;
    const closing = (other.v - car.v) * 0.65;
    if (gap > 6.4 || gap < -7.3 - clamp(closing, 0, 24)) continue;
    const dx = other.x - car.x;
    if (abs(dx) < 1.6 && abs(gap) > 5) continue;
    if (dx > 0) right = min(right, other.x - 2.48);
    else left = max(left, other.x + 2.48);
  }
  return left <= right ? clamp(target, left, right) : car.x;
}
