(() => {
  "use strict";

  const intervalMs = 8000;
  const wide = matchMedia("(min-width: 1500px) and (pointer: fine)");
  const panoramic = matchMedia("(min-width: 1000px) and (pointer: fine)");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const overlay = document.getElementById("game-overlay");

  const photos = {
    serious: ["serious.webp", "67% 46%"],
    beach: ["beach.webp", "48% 45%"],
    throwback: ["throwback.webp", "48% 41%"],
    thinking: ["thinking.webp", "58% 39%"],
    karaoke: ["karaoke.webp", "63% 45%"],
    camp: ["camp.webp", "68% 53%"],
    sofa: ["sofa.webp", "71% 53%"],
    watch: ["watch.webp", "36% 41%"],
  };
  const lineups = {
    hero: [["serious", "throwback", "watch"], ["beach", "camp", "karaoke"]],
    profile: [["throwback", "thinking", "beach"], ["beach", "serious", "watch"]],
    story: [["camp", "watch", "sofa"], ["karaoke", "beach", "thinking"]],
    memories: [["watch", "camp", "throwback"], ["sofa", "beach", "karaoke"]],
    quotes: [[["watch.webp", "50% 32%"], ["sofa.webp", "50% 45%"], ["karaoke.webp", "50% 31%"]]],
    arena: [["thinking", "serious", "camp"], ["watch", "throwback", "karaoke"]],
  };
  const scenes = new Map(Array.from(document.querySelectorAll("[data-photo-scene]"), section => {
    const name = section.dataset.photoScene;
    return [section, {
      section, name,
      layout: name === "quotes" ? "panorama" : "rails",
      visible: false,
      timer: 0,
      moving: false,
    }];
  }));

  function makeImage() {
    const image = document.createElement("img");
    image.alt = "";
    image.decoding = "async";
    image.fetchPriority = "low";
    image.className = "photo-backdrop-image";
    return image;
  }

  function setPhoto(image, entry) {
    const [file, position] = Array.isArray(entry) ? entry : photos[entry];
    image.style.objectPosition = position;
    image.src = `./assets/${file}`;
  }

  function makeSlot(lineup, side) {
    const rail = document.createElement("div");
    rail.className = `photo-backdrop-rail photo-backdrop-${side}`;
    const frame = document.createElement("div");
    frame.className = "photo-backdrop-frame";
    const crop = document.createElement("div");
    crop.className = "photo-backdrop-crop";
    const images = [makeImage(), makeImage()];
    images[0].classList.add("photo-backdrop-current");
    setPhoto(images[0], lineup[0]);
    crop.append(...images);
    frame.append(crop);
    rail.append(frame);
    return { rail, frame, images, lineup, index: 0, front: 0, loading: false };
  }

  function build(scene) {
    const backdrop = document.createElement("div");
    backdrop.className = `photo-backdrop photo-backdrop-${scene.layout}`;
    backdrop.setAttribute("aria-hidden", "true");
    const sides = scene.layout === "panorama" ? ["full"] : ["left", "right"];
    scene.slots = lineups[scene.name].map((lineup, index) => makeSlot(lineup, sides[index]));
    backdrop.append(...scene.slots.map(slot => slot.rail));
    scene.section.prepend(backdrop);
    scene.backdrop = backdrop;
  }

  async function advance(scene, slot) {
    if (!scene.moving || overlay.hidden || slot.loading) return;
    const next = (slot.index + 1) % slot.lineup.length;
    const back = 1 - slot.front;
    const image = slot.images[back];
    slot.loading = true;
    setPhoto(image, slot.lineup[next]);
    try {
      await image.decode();
      if (!scene.moving || overlay.hidden) return;
      slot.images[slot.front].classList.remove("photo-backdrop-current");
      image.classList.add("photo-backdrop-current");
      slot.front = back;
      slot.index = next;
    } catch {
      // Keep the current photograph if the incoming file cannot be decoded.
    } finally {
      slot.loading = false;
    }
  }

  function refresh(scene) {
    const fits = scene.layout === "panorama" ? panoramic.matches : wide.matches;
    const visible = fits && scene.visible && !document.hidden;
    if (visible && !overlay.hidden && !scene.backdrop) build(scene);
    scene.moving = visible && !overlay.hidden && !reducedMotion.matches
      && "IntersectionObserver" in window;
    scene.backdrop?.classList.toggle("photo-backdrop-moving", scene.moving);
    if (scene.moving && !scene.timer) {
      scene.timer = setInterval(() => scene.slots.forEach(slot => advance(scene, slot)), intervalMs);
    } else if (!scene.moving && scene.timer) {
      clearInterval(scene.timer);
      scene.timer = 0;
    }
  }

  const refreshAll = () => scenes.forEach(refresh);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const scene = scenes.get(entry.target);
        scene.visible = entry.isIntersecting;
        refresh(scene);
      }
    });
    scenes.forEach(({ section }) => observer.observe(section));
  } else {
    // The existing background remains in place on browsers without visibility tracking.
    return;
  }

  for (const query of [wide, panoramic, reducedMotion]) {
    if (query.addEventListener) query.addEventListener("change", refreshAll);
    else query.addListener(refreshAll);
  }
  document.addEventListener("visibilitychange", refreshAll);
  new MutationObserver(refreshAll).observe(overlay, { attributes: true, attributeFilter: ["hidden"] });

  let driftFrame = 0;
  addEventListener("scroll", () => {
    if (driftFrame || overlay.hidden || reducedMotion.matches || !wide.matches) return;
    driftFrame = requestAnimationFrame(() => {
      driftFrame = 0;
      if (overlay.hidden) return;
      for (const scene of scenes.values()) {
        if (!scene.moving || scene.layout !== "rails") continue;
        const top = scene.section.getBoundingClientRect().top;
        const offset = Math.min(20, Math.max(-20, top * .052));
        scene.backdrop.style.setProperty("--photo-drift", `${offset}px`);
      }
    });
  }, { passive: true });
})();
