(() => {
  "use strict";

  const { field } = globalThis.SadoXIII;

  const { width, height, left, right, top, bottom, centerX, centerY, goalTop, goalBottom } = field;

  function oval(ctx, x, y, rx, ry, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function line(ctx, x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function net(ctx, x, direction) {
    const outerX = x - direction * 24;
    const netX = Math.min(x, outerX);
    ctx.fillStyle = "#baf3cb24";
    ctx.fillRect(netX, goalTop, 24, goalBottom - goalTop);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#d9edca75";
    for (let y = goalTop; y <= goalBottom; y += 7) line(ctx, outerX, y, x, y);
    for (let offset = 0; offset < 24; offset += 6) line(ctx, netX + offset, goalTop, netX + offset, goalBottom);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#e0f6dc";
    ctx.strokeRect(netX, goalTop, 24, goalBottom - goalTop);
    oval(ctx, x, goalTop, 3.5, 3.5, "#fcfff5");
    oval(ctx, x, goalBottom, 3.5, 3.5, "#fcfff5");
  }

  function stadium(ctx) {
    let seed = 13;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    ctx.fillStyle = "#14211c";
    ctx.fillRect(0, 0, width, height);
    for (const [y, color] of [[4, "#293a32"], [11, "#26342d"], [418, "#314338"], [425, "#26342d"]]) {
      ctx.fillStyle = color;
      ctx.fillRect(0, y - 2, width, 5);
      for (let x = 7; x < width; x += 7) {
        const shade = ["#9a9568", "#878d7b", "#bb645a", "#638b7a", "#c5b790"][Math.floor(random() * 5)];
        const radius = 1 + random() * 1.2;
        oval(ctx, x + random() * 4, y, radius, radius, shade);
      }
    }
    const grass = ctx.createLinearGradient(0, top, 0, bottom);
    grass.addColorStop(0, "#28553a");
    grass.addColorStop(.52, "#3c7050");
    grass.addColorStop(1, "#25563e");
    ctx.fillStyle = grass;
    ctx.fillRect(13, 23, width - 26, height - 46);
    const stride = (right - left) / 10;
    ctx.fillStyle = "#0c352c2b";
    for (let stripe = 0; stripe < 10; stripe += 2) {
      ctx.fillRect(left + stripe * stride, top, stride, bottom - top);
    }
    for (let i = 0; i < 3800; i += 1) {
      ctx.fillStyle = random() > .5 ? "#e4fbb327" : "#00291f36";
      ctx.fillRect(16 + random() * (width - 32), 25 + random() * (height - 50), 1 + random() * 3, 1);
    }
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = "#d0e6bd96";
    ctx.strokeRect(left, top, right - left, bottom - top);
    line(ctx, centerX, top, centerX, bottom);
    ctx.beginPath();
    ctx.arc(centerX, centerY, 53, 0, 2 * Math.PI);
    ctx.stroke();
    for (const x of [centerX, left + 93, right - 93]) oval(ctx, x, centerY, 3, 3, "#e1edcbba");
    ctx.strokeRect(left, centerY - 103, 113, 206);
    ctx.strokeRect(right - 113, centerY - 103, 113, 206);
    ctx.strokeRect(left, centerY - 67, 45, 134);
    ctx.strokeRect(right - 45, centerY - 67, 45, 134);
    for (const [x, start] of [[left + 93, -.95], [right - 93, Math.PI - .95]]) {
      ctx.beginPath();
      ctx.arc(x, centerY, 35, start, start + 1.9);
      ctx.stroke();
    }
    ctx.font = "700 14px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#b4cfaa91";
    ctx.fillText("S A D O   X I I I", centerX, bottom + 12);
    net(ctx, left, 1);
    net(ctx, right, -1);
  }

  function sprite(ctx, player, kit, number, t, isHome = false, goalie = false) {
    const { x, y } = player;
    if (isHome) {
      const glow = ctx.createRadialGradient(x, y + 5, 9, x, y + 5, 27);
      glow.addColorStop(0, "#ffca4820");
      glow.addColorStop(1, "#ffca4800");
      oval(ctx, x, y + 5, 27, 24, glow);
      ctx.strokeStyle = "#ffd479";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(x, y + 4, 21, 17, 0, 0, 2 * Math.PI);
      ctx.stroke();
    }
    oval(ctx, x + 3, y + 10, 15, 8, "#0b2019a6");
    ctx.save();
    const stride = Math.sin(t * (goalie ? 10 : 19)) * (goalie ? 1 : 2);
    ctx.translate(x, y);
    ctx.scale(1.13, 1.13);
    oval(ctx, -5, 11 + stride, 4.5, 5.5, "#172624");
    oval(ctx, 5, 11 - stride, 4.5, 5.5, "#172624");
    oval(ctx, -10, 0, 5, 7, "#ecbb89");
    oval(ctx, 10, 0, 5, 7, "#ecbb89");
    oval(ctx, 0, 1, 13, 11, "#162a26");
    oval(ctx, 0, 0, 11.6, 9.5, kit);
    oval(ctx, -1, -8, 6.7, 6.3, "#724739");
    oval(ctx, -1, -7, 5.4, 5, "#e2af85");
    const textColor = isHome || goalie ? "#231f15" : "#102923";
    ctx.font = "900 9px system-ui";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = textColor;
    ctx.fillText(number, 0, 3);
    if (isHome) {
      ctx.fillStyle = "#ffe49a";
      ctx.beginPath();
      ctx.moveTo(-5, -24);
      ctx.lineTo(5, -24);
      ctx.lineTo(0, -18);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function ball(ctx, { x, y, vx, vy }) {
    if (Math.hypot(vx, vy) > 220) {
      ctx.strokeStyle = "#f4e3a58c";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      line(ctx, x, y, x - vx * .038, y - vy * .038);
      ctx.lineCap = "butt";
    }
    oval(ctx, x + 2, y + 4, 7, 4, "#0a1a14a9");
    oval(ctx, x, y, 6.5, 6.5, "#fbf5d7");
    oval(ctx, x - .5, y, 2.2, 2.2, "#223035");
    oval(ctx, x + 3.5, y + 2.6, 1.2, 1.2, "#42524b");
    oval(ctx, x - 3.7, y - 2.2, 1.2, 1.2, "#42524b");
  }

  function makePitch(canvas) {
    const scale = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.scale(scale, scale);
    const staticCanvas = document.createElement("canvas");
    staticCanvas.width = canvas.width;
    staticCanvas.height = canvas.height;
    const staticCtx = staticCanvas.getContext("2d");
    if (!staticCtx) return null;
    staticCtx.scale(scale, scale);
    stadium(staticCtx);
    return (match, opponent) => {
      ctx.drawImage(staticCanvas, 0, 0, width, height);
      if (!match) return;
      if (match.ball.owner === "home" && match.phase === "play") {
        const aim = match.aim("home");
        const { x, y } = match.ball;
        const angle = Math.atan2(aim.y - y, aim.x - x);
        ctx.strokeStyle = "#ffe7a99e";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 4]);
        line(ctx, x + Math.cos(angle) * 11, y + Math.sin(angle) * 11, x + Math.cos(angle) * 46, y + Math.sin(angle) * 46);
        ctx.setLineDash([]);
      }
      const t = match.phase === "play" ? match.elapsed : 0;
      sprite(ctx, match.keepers.home, "#fcd172", "1", t, false, true);
      sprite(ctx, match.keepers.away, "#caadf2", "1", t, false, true);
      sprite(ctx, match.players.away, opponent.color, "9", t);
      sprite(ctx, match.players.home, "#ff7569", "13", t, true);
      ball(ctx, match.ball);
    };
  }

  globalThis.SadoXIII.makePitch = makePitch;
})();
