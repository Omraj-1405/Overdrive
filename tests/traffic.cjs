// The same car, track and controls must produce a repeatable race at 120 Hz.
const vm = require('node:vm');
const createGame = require('./test.cjs');

function checkTraffic() {
  const start = (event, skill) => {
    cleanProfile({});
    config.skill = skill;
    save.unlocked = save.event = event;
    goHome();
    startHeat();
    countdown = 0;
    switchState('race');
  };

  start(0, 1);
  const car = rivals[0];
  const other = rivals[1];
  Object.assign(car, { s: 100, x: 0, v: 50, lane: 0, passUntil: 0 });
  Object.assign(other, { s: 112, x: 0, v: 35, vx: 0 });
  const overtaker = Object.assign({}, rivals[2], { s: 91, x: 3.5, v: 67, vx: 0 });
  const traffic = [car, other, overtaker];
  assert(!clearPass(car, 3.5, traffic), 'Fast approaching car occupies the right lane');
  assert(clearPass(car, -3.5, traffic));
  assert(chooseLine(car, traffic, 0) < 0, 'Pass on the clear side');
  assert(car.followSpeed < car.v, 'Slow before drawing alongside');
  assert(car.passUntil > raceClock);
  overtaker.s = 100;
  assert(protectSpace(car, traffic, 4) <= 1.03, 'Leave room beside a rival');
  assert(protectSpace(car, traffic, -3.5) === -3.5);
  // The driver can pull off a wall at low speed even with no stored nitro.
  player.x = roadWidth - 1.15;
  player.v = 1;
  player.fuel = 0;
  for (let i = 0; i < 120; i++) tick(STEP, { steer: 0, gas: true });
  assert(player.v > 6, 'The guardrail cannot trap a slow car');

  // A held accelerator is not enough for a podium. A steered win is checked
  // independently by the opening race in drive-test.js.
  for (const event of [0, 1, 4]) {
    for (const skill of [0, 1, 2]) {
      start(event, skill);
      let overlaps = 0;
      for (let frame = 0; frame < 180 * 120 && state === 'race'; frame++) {
        tick(STEP, { steer: 0, gas: true });
        for (let i = 0; i < rivals.length; i++) {
          const a = rivals[i];
          for (let j = 0; j < i; j++) {
            const b = rivals[j];
            if (!a.finish && !b.finish && abs(a.s - b.s) < 4 &&
                abs(a.x - b.x) < 1.85 && abs(a.height - b.height) < 1.1) overlaps++;
          }
        }
      }
      const label = theme.name.join(' ') + ' / ' + ['Rookie', 'Sport', 'Pro'][skill];
      assert.equal(state, 'finish', label + ' stalled');
      assert(position > 3, label + ' throttle-only podium');
      assert.equal(overlaps, 0, label + ' overlapping rivals');
      log('PASS', label, 'W only', 'P' + position, timeStr(finishTime));
    }
  }
}

vm.runInContext('(' + checkTraffic.toString() + ')()', createGame(), { timeout: 180000 });
