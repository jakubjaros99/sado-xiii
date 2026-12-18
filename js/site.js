(() => {
  "use strict";

  const { config, makeAudio, setupTournament } = globalThis.SadoXIII;

  const $ = (id) => document.getElementById(id);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  for (const joke of document.querySelectorAll("[data-private]")) {
    joke.hidden = config.privateJokes[joke.dataset.private] !== true;
  }

  if ("IntersectionObserver" in window && !reducedMotion.matches) {
    const reveal = new IntersectionObserver((entries, observer) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      }
    }, { threshold: .08 });
    document.querySelectorAll(".reveal").forEach(element => reveal.observe(element));
    document.documentElement.classList.add("reveal-ready");
  }

  function setupSequence(button, output, lines, delays, append = false) {
    let timers = [];
    button.addEventListener("click", () => {
      timers.forEach(clearTimeout);
      output.textContent = lines[0];
      timers = lines.slice(1).map((line, i) => setTimeout(() => {
        output.textContent = append ? `${output.textContent}\n${line}` : line;
        if (!append && !reducedMotion.matches) {
          output.animate([{ opacity: .20, transform: "translateY(3px)" }, { opacity: 1, transform: "none" }], 280);
        }
      }, reducedMotion.matches ? delays[i] * .6 : delays[i]));
    });
  }

  setupSequence($("terminal-run"), $("terminal-output"), [
    "> Spúšťam Jakuba…",
    "> Hľadám mozgové bunky…",
    "> Bez výsledku.",
    "> Volám Sada…",
    "✓ Problém vyriešený. Jakub už otvoril aj správnu kartu.",
  ], [340, 800, 1270, 1870], true);

  setupSequence($("lobby-run"), $("lobby-status"), [
    "Sado dnes hrá singleplayer.",
    "Sado sa pripája do lobby.",
    "VAC systém začal byť podozrievavý.",
  ], [800, 2200]);

  const lightbox = $("lightbox");
  const photos = [...$("gallery").querySelectorAll("button")];
  let currentPhoto = 0;
  function showPhoto(index) {
    currentPhoto = (index + photos.length) % photos.length;
    const button = photos[currentPhoto];
    const img = button.querySelector("img");
    $("lightbox-image").src = img.currentSrc || img.src;
    $("lightbox-image").alt = img.alt;
    $("lightbox-caption").textContent = button.dataset.caption;
  }
  photos.forEach((button, index) => {
    button.addEventListener("click", () => {
      showPhoto(index);
      lightbox.showModal();
    });
  });
  $("prev-photo").addEventListener("click", () => showPhoto(currentPhoto - 1));
  $("next-photo").addEventListener("click", () => showPhoto(currentPhoto + 1));
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });
  lightbox.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      showPhoto(currentPhoto + (event.key === "ArrowLeft" ? -1 : 1));
    }
  });

  const SOUND_KEY = "sado-xiii-sound-v1";
  const soundMenu = document.querySelector(".sound-menu");
  let savedSound;
  try { savedSound = JSON.parse(localStorage.getItem(SOUND_KEY)); } catch {}
  const initialSound = { sound: savedSound?.sound !== false, music: savedSound?.music === true };
  const audio = makeAudio(initialSound, (settings) => {
    soundMenu.classList.toggle("enabled", settings.sound || settings.music);
    try { localStorage.setItem(SOUND_KEY, JSON.stringify(settings)); } catch {}
  });
  for (const type of ["sound", "music"]) {
    $(type).checked = initialSound[type];
    $(type).addEventListener("change", (event) => audio.set(type, event.target.checked));
  }
  soundMenu.classList.toggle("enabled", initialSound.sound || initialSound.music);
  document.addEventListener("pointerdown", (event) => {
    if (soundMenu.open && !soundMenu.contains(event.target)) soundMenu.open = false;
  });
  soundMenu.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && soundMenu.open) {
      soundMenu.open = false;
      soundMenu.querySelector("summary").focus();
    }
  });

  function showGift(wins) {
    $("gift-wins").textContent = `${wins} / 10`;
    if (wins !== 10 || !$("gift-open").hidden) return;
    const qr = document.createElement("img");
    qr.src = "./assets/gift-qr.png";
    qr.alt = "QR kód na otvorenie narodeninového darčeka";
    qr.width = 441;
    qr.height = 441;
    const link = document.createElement("a");
    link.className = "button";
    link.href = config.giftUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer nofollow";
    link.textContent = "Otvoriť narodeninový darček ↗";
    $("gift-link").append(qr, link);
    $("gift-locked").hidden = true;
    $("gift-open").hidden = false;
    $("darcek").setAttribute("aria-labelledby", "gift-open-title");
  }

  function celebrate() {
    audio.effect("champion", "home");
    if (reducedMotion.matches) return;
    const canvas = $("celebration");
    const ctx = canvas.getContext("2d");
    const w = canvas.width = window.innerWidth;
    const h = canvas.height = window.innerHeight;
    const colors = ["#f3bb5a", "#ffe4a8", "#fff4d8", "#ee6f58", "#92ceab"];
    const sparks = [];
    const start = performance.now();
    const fireworks = [
      { time: 0, x: .20, y: .33 }, { time: 380, x: .79, y: .24 },
      { time: 700, x: .54, y: .42 }, { time: 1075, x: .32, y: .22 },
      { time: 1470, x: .74, y: .49 },
    ];
    const color = () => colors[Math.floor(Math.random() * colors.length)];
    for (let i = 0; i < 95; i += 1) {
      sparks.push({ x: Math.random() * w, y: -Math.random() * h * .65, vx: (Math.random() - .5) * 55, vy: 90 + Math.random() * 145, size: 3 + Math.random() * 6, color: color(), life: 4.3 });
    }
    canvas.hidden = false;
    let previous = start;
    function frame(time) {
      const dt = Math.min(.035, (time - previous) / 1000);
      previous = time;
      ctx.clearRect(0, 0, w, h);
      while (fireworks.length && time - start >= fireworks[0].time) {
        const { x, y } = fireworks.shift();
        for (let i = 0; i < 42; i += 1) {
          const angle = Math.random() * Math.PI * 2;
          const velocity = 37 + Math.random() * 195;
          sparks.push({ x: x * w, y: y * h, vx: Math.cos(angle) * velocity, vy: Math.sin(angle) * velocity, size: 1 + Math.random() * 3, color: color(), life: .65 + Math.random() });
        }
      }
      for (const spark of sparks) {
        spark.life -= dt;
        if (spark.life <= 0) continue;
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        spark.vy += 93 * dt;
        ctx.globalAlpha = Math.min(1, spark.life * 1.5);
        ctx.fillStyle = spark.color;
        ctx.fillRect(spark.x, spark.y, spark.size, spark.size * (.65 + .35 * Math.sin(spark.life * 8)));
      }
      if (time - start < 4500 && !document.hidden) requestAnimationFrame(frame);
      else canvas.hidden = true;
    }
    requestAnimationFrame(frame);
  }

  setupTournament(audio, showGift, celebrate);
})();
