(() => {
  "use strict";

  const field = {
    width: 720, height: 430, left: 44, right: 676, top: 44, bottom: 386,
    centerX: 360, centerY: 215, goalTop: 153, goalBottom: 277,
  };

  const PLAYER_RADIUS = 14;
  const BALL_RADIUS = 6;
  const SETBACK = 30;
  const STEAL_DISTANCE = 27;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const direction = (x, y) => {
    const length = Math.hypot(x, y);
    return length ? { x: x / length, y: y / length } : { x: 0, y: 0 };
  };
  const move = (body, target, amount) => body + clamp(target - body, -amount, amount);

  function outfielder(x, y, sign) {
    return { x, y, aim: { x: sign, y: 0 }, blocked: 0 };
  }

  function keeper(x, sign) {
    return { x, y: field.centerY, sign, target: field.centerY, wait: 0 };
  }

  class Match {
    constructor({ round = 0, losses = 0, onEvent = () => {}, random = Math.random } = {}) {
      this.onEvent = onEvent;
      this.random = random;
      this.level = clamp(round / 9 - Math.min(losses, 5) * .145, 0, 1);
      this.speed = { home: 217, away: 127 + 63 * this.level };
      this.route = round % 2 ? -1 : 1;
      this.score = { home: 0, away: 0 };
      this.elapsed = 0;
      this.phase = "play";
      this.kickoff("home", true);
    }

    kickoff(side, first = false) {
      const { centerX: x, centerY: y, left, right } = field;
      this.players = {
        home: outfielder(side === "home" ? x - 79 : x - 124, y, 1),
        away: outfielder(side === "away" ? x + 49 : x + 103, y, -1),
      };
      this.keepers = { home: keeper(left + 15, 1), away: keeper(right - 15, -1) };
      this.ball = { x, y, vx: 0, vy: 0, owner: null, shield: 0, shotBy: null };
      if (!first) this.giveBall(side, .41);
      this.phase = "play";
      this.timer = 0;
      this.aiTime = 0;
    }

    giveBall(side, shield = .34) {
      const { ball } = this;
      ball.owner = side;
      ball.shield = shield;
      ball.shotBy = null;
      ball.vx = 0;
      ball.vy = 0;
      this.placeBall();
      if (side === "away") this.aiTime = 0;
    }

    placeBall() {
      const { ball } = this;
      const player = this.players[ball.owner];
      ball.x = clamp(player.x + player.aim.x * 17, field.left + BALL_RADIUS, field.right - BALL_RADIUS);
      ball.y = clamp(player.y + player.aim.y * 17, field.top + BALL_RADIUS, field.bottom - BALL_RADIUS);
    }

    aim(side) {
      const { goalTop, goalBottom, centerY, left, right } = field;
      const { aim } = this.players[side];
      const other = side === "home" ? "away" : "home";
      const keeperY = this.keepers[other].y;
      const farSide = keeperY > centerY ? -1 : 1;
      const offset = side === "home" && Math.abs(aim.y) > .27 ? Math.sign(aim.y) : farSide;
      return {
        x: side === "home" ? right + 12 : left - 12,
        y: clamp(centerY + offset * 46, goalTop + 10, goalBottom - 10),
      };
    }

    shoot(side) {
      const { ball } = this;
      if (ball.owner !== side) return false;
      const target = this.aim(side);
      if (side === "away") target.y += (this.random() - .5) * (92 - 53 * this.level);
      const shot = direction(target.x - ball.x, target.y - ball.y);
      const power = clamp((ball.x - field.centerX + 40) / 210, 0, 1);
      const speed = side === "home" ? 345 + 250 * power : 395 + 151 * this.level;
      ball.owner = null;
      ball.shield = .085;
      ball.shotBy = side;
      ball.vx = shot.x * speed;
      ball.vy = shot.y * speed;
      this.players[side].blocked = .34;
      this.onEvent("kick", side);
      return true;
    }

    movePlayer(player, x, y, dt, speed) {
      if (!x && !y) return;
      const ratio = Math.min(1, Math.hypot(x, y));
      const aim = direction(x, y);
      player.aim = aim;
      player.x = clamp(player.x + aim.x * dt * speed * ratio, field.left + 18, field.right - 18);
      player.y = clamp(player.y + aim.y * dt * speed * ratio, field.top + 17, field.bottom - 17);
    }

    moveOpponent(dt) {
      const { ball } = this;
      const { away, home } = this.players;
      if (ball.owner === "away") {
        this.aiTime += dt;
        const evading = distance(away, home) < 70 && home.x < away.x;
        const targetY = field.centerY + (evading ? (home.y < away.y ? 98 : -98) : this.route * 53);
        this.movePlayer(away, -1, clamp((targetY - away.y) / 75, -.9, .9), dt, this.speed.away * .95);
        if (away.x < field.left + 134 + this.level * 58 && this.aiTime > .69) this.shoot("away");
      } else {
        const chase = direction(ball.x + (ball.owner === "home" ? 4 : ball.vx * .10) - away.x, ball.y - away.y);
        this.movePlayer(away, chase.x, chase.y, dt, this.speed.away);
      }
    }

    moveKeepers(dt) {
      const { ball } = this;
      for (const [side, goalie] of Object.entries(this.keepers)) {
        const incoming = ball.vx * goalie.sign < -110 && !ball.owner;
        const close = Math.abs(ball.x - goalie.x) < (side === "away" ? 235 + this.level * 95 : 240);
        goalie.wait -= dt;
        if (goalie.wait <= 0) {
          const prediction = incoming && close ? clamp((goalie.x - ball.x) / ball.vx, 0, .22) : 0;
          const lead = incoming && close ? 1 : .40;
          goalie.target = clamp(field.centerY + (ball.y - field.centerY) * lead + ball.vy * prediction, field.goalTop + 15, field.goalBottom - 15);
          goalie.wait = side === "away" ? .19 - this.level * .055 : .13;
        }
        const speed = side === "home" ? 116 : 80 + this.level * 41;
        goalie.y = move(goalie.y, goalie.target, dt * speed);
      }
    }

    contest() {
      const { ball } = this;
      if (ball.shield > 0) return;
      const { home, away } = this.players;
      if (ball.owner) {
        const taker = ball.owner === "home" ? "away" : "home";
        const challenger = this.players[taker];
        if (distance(challenger, ball) < STEAL_DISTANCE && distance(challenger, this.players[ball.owner]) < 36) {
          this.giveBall(taker, taker === "home" ? .6 : .30);
          this.onEvent("steal", taker);
        }
        return;
      }
      const first = distance(home, ball) <= distance(away, ball) ? "home" : "away";
      for (const side of [first, first === "home" ? "away" : "home"]) {
        const player = this.players[side];
        const movingQuickly = Math.hypot(ball.vx, ball.vy) > (side === "home" ? 420 : 290);
        if (!movingQuickly && player.blocked <= 0 && distance(player, ball) <= PLAYER_RADIUS + BALL_RADIUS + 3) {
          this.giveBall(side);
          return;
        }
      }
    }

    moveBall(dt) {
      const { ball } = this;
      const { left, right, top, bottom, goalTop, goalBottom } = field;
      if (ball.owner) {
        this.placeBall();
        return;
      }
      const priorX = ball.x;
      const priorY = ball.y;
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      const friction = Math.pow(.72, dt);
      ball.vx *= friction;
      ball.vy *= friction;
      if (ball.y < top + BALL_RADIUS || ball.y > bottom - BALL_RADIUS) {
        ball.y = clamp(ball.y, top + BALL_RADIUS, bottom - BALL_RADIUS);
        ball.vy *= -.8;
      }

      for (const goalie of Object.values(this.keepers)) {
        const towardGoal = ball.vx * goalie.sign < 0;
        if (towardGoal && distance(goalie, ball) < 18) {
          ball.vx = goalie.sign * (330 + this.random() * 40);
          ball.vy = clamp((ball.y - goalie.y) * 13 + (this.random() - .5) * 100, -245, 245);
          ball.x = goalie.x + goalie.sign * 19;
          ball.shotBy = null;
          ball.shield = .12;
          this.onEvent("save", goalie.sign === 1 ? "home" : "away");
        }
      }
      const edge = ball.x < left ? left : ball.x > right ? right : null;
      if (edge !== null) {
        const crossing = ball.x === priorX ? 1 : clamp((edge - priorX) / (ball.x - priorX), 0, 1);
        const crossingY = priorY + (ball.y - priorY) * crossing;
        if (crossingY >= goalTop + BALL_RADIUS && crossingY <= goalBottom - BALL_RADIUS) {
          this.goal(edge === right ? "home" : "away");
        } else {
          ball.x = edge === right ? right - BALL_RADIUS : left + BALL_RADIUS;
          ball.vx *= -.82;
        }
      }
    }

    goal(side) {
      const { ball, score } = this;
      ball.vx = 0;
      ball.vy = 0;
      ball.owner = null;
      score[side] += 1;
      this.lastGoal = side;
      this.phase = "goal";
      this.timer = score[side] === 3 ? 1.25 : 1.50;
      this.onEvent("goal", side);
    }

    tick(dt, input = {}) {
      if (this.phase === "goal") {
        this.timer -= dt;
        if (this.timer <= 0) {
          if (this.score[this.lastGoal] === 3) {
            this.phase = "done";
            this.onEvent("finish", this.lastGoal);
          } else {
            this.kickoff(this.lastGoal === "home" ? "away" : "home");
            this.onEvent("kickoff");
          }
        }
        return;
      }
      if (this.phase !== "play") return;
      this.elapsed += dt;
      this.ball.shield -= dt;
      for (const player of Object.values(this.players)) player.blocked -= dt;
      this.movePlayer(this.players.home, input.x || 0, input.y || 0, dt, this.speed.home);
      this.moveOpponent(dt);
      this.separatePlayers();
      this.moveKeepers(dt);
      this.moveBall(dt);
      if (this.phase !== "play") return;
      this.contest();
      if (input.shoot) this.shoot("home");
    }

    separatePlayers() {
      const { home, away } = this.players;
      const gap = distance(home, away);
      if (gap >= SETBACK) return;
      const axis = gap ? direction(home.x - away.x, home.y - away.y) : { x: 1, y: 0 };
      const push = (SETBACK - gap) * .5;
      for (const [player, sign] of [[home, 1], [away, -1]]) {
        player.x = clamp(player.x + axis.x * push * sign, field.left + 18, field.right - 18);
        player.y = clamp(player.y + axis.y * push * sign, field.top + 17, field.bottom - 17);
      }
    }
  }

  Object.assign(globalThis.SadoXIII, { field, Match });
})();
