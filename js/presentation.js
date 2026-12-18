(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const quotes = [
    "GABOR GABOR GABOR!!",
    "Gábor to je naša špica, chvost má ako vretenica.",
    "37 centimetrov, to je hádam jasné.",
    "Celkom rád odpisujem vodomery.",
    "O chvíľu príde McGonagalova a vysvetľuje študentom: „Ja som vám len prišla povedať, že večeru budete žrať rukami, lebo niekto ujebal strieborný príbor.“",
    "Ide vozík s jedlom, zasuňte si kokoty.",
    "To sú mongolské oslavné róby. Budeš za kokota!",
    "To on ti nahonil do tekutého mydla.",
    "V krbe sa mi zjavil Robo Kazík.",
    "Teší ma, Fekete, nemáš 5 euro požičať, Danko?",
    "Noooo, pozrem sa.",
    "Výborne, synak.",
    "Jebem ti egreše.",
    "MAROOOOOOOOOŠ! CHOĎ GRCAŤ INDEEE! MAROOOOOOOOOOOOŠ!",
    "Neraď mi, ty piča!",
    "JOŽKOVAJDA!!!!",
  ];

  function choose(items, except) {
    const options = items.filter(item => item !== except);
    return options[Math.floor(Math.random() * options.length)];
  }

  function bounce(element) {
    if (reducedMotion.matches || !element.animate) return;
    element.getAnimations().forEach(animation => animation.cancel());
    element.animate([
      { opacity: .4, transform: "translateY(4px)" },
      { opacity: 1, transform: "none" },
    ], { duration: 280, easing: "cubic-bezier(.16,.76,.35,1)" });
  }

  const quoteOutput = $("quote-output");
  $("quote-run").addEventListener("click", () => {
    quoteOutput.textContent = choose(quotes, quoteOutput.textContent);
    bounce(quoteOutput);
  });

  const track = $("chant-track");
  const trackCopy = track.firstElementChild.cloneNode(true);
  const toggle = $("chant-toggle");
  trackCopy.setAttribute("aria-hidden", "true");
  track.append(trackCopy);
  track.classList.add("is-moving");
  toggle.hidden = reducedMotion.matches;
  toggle.addEventListener("click", () => {
    const paused = track.classList.toggle("is-paused");
    toggle.setAttribute("aria-pressed", String(paused));
    toggle.setAttribute("aria-label", paused ? "Spustiť pás s hláškami" : "Pozastaviť pás s hláškami");
    toggle.textContent = paused ? "▶" : "Ⅱ";
  });

  const secrets = {
    tram: "Vitaj späť, Samuel. Tvoje obvyklé miesto je pripravené.",
    car: "Vozidlo sa stále nachádza iba v Sadovej predstavivosti.",
    jakub: "Systémová chyba. Zavolajte Sadovi.",
  };
  const toast = $("secret-toast");
  const message = $("secret-message");
  let toastTimer;
  function showSecret(text, special = false) {
    clearTimeout(toastTimer);
    toast.classList.toggle("is-special", special);
    toast.hidden = false;
    message.textContent = text;
    bounce(message);
    toastTimer = setTimeout(() => { toast.hidden = true; }, special ? 6500 : 5100);
  }
  $("secret-close").addEventListener("click", () => {
    clearTimeout(toastTimer);
    toast.hidden = true;
  });
  document.querySelectorAll("[data-secret]").forEach(button => {
    button.addEventListener("click", () => showSecret(secrets[button.dataset.secret]));
  });
  let taps = 0;
  $("number-secret").addEventListener("click", () => {
    taps += 1;
    if (taps === 5) {
      taps = 0;
      showSecret("GABOR GABOR GABOR!", true);
    } else {
      showSecret(choose(quotes, message.textContent));
    }
  });

  if ("IntersectionObserver" in window && !reducedMotion.matches) {
    const countObserver = new IntersectionObserver((entries, observer) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        const total = Number(target.dataset.count);
        const start = performance.now();
        function count(now) {
          const progress = Math.min(1, (now - start) / 610);
          target.textContent = Math.round(total * (1 - (1 - progress) ** 3));
          if (progress < 1) requestAnimationFrame(count);
        }
        requestAnimationFrame(count);
      }
    }, { threshold: .6 });
    document.querySelectorAll("[data-count]").forEach(element => countObserver.observe(element));

    if (matchMedia("(pointer: fine) and (min-width: 760px)").matches) {
      const hero = $("uvod");
      let heroVisible = true;
      let scheduled = false;
      new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; }).observe(hero);
      addEventListener("scroll", () => {
        if (scheduled || !heroVisible) return;
        scheduled = true;
        requestAnimationFrame(() => {
          const offset = Math.max(0, Math.min(28, -hero.getBoundingClientRect().top * .08));
          hero.style.setProperty("--hero-parallax", `${offset}px`);
          scheduled = false;
        });
      }, { passive: true });
    }
  }

  // Read the existing UI after it updates. The presentation never writes match state or storage.
  const flash = $("goal-flash");
  const homeComments = ["Toto by v Arsenale brali.", "Trinástka posiela pozdrav.", "Aj šofér šaliny tlieska."];
  const awayComments = ["Ešte sa hrá. Nedávaj výpoveď.", "To bol len reklamný blok."];
  new MutationObserver(() => {
    if (flash.hidden) return;
    const options = flash.textContent.includes("SADO XIII") ? homeComments : awayComments;
    flash.dataset.comment = choose(options, flash.dataset.comment);
  }).observe(flash, { attributes: true, attributeFilter: ["hidden"] });

  const title = $("match-title");
  const scoreboardComment = $("match-comment");
  const winComments = ["Takto sa to robí, synak.", "Za túto výhru jeden Indián navyše.", "Ďalší súper bude potrebovať odvoz domov."];
  new MutationObserver(() => {
    let text = "";
    if (title.textContent === "Výhra pre Sada!") {
      text = $("wins").textContent === "9"
        ? "Ešte jeden zápas a možno dostaneš aj vodičský preukaz."
        : choose(winComments);
    } else if (title.textContent === "Tesne vedľa") {
      text = "Sado, prestaň frflať a skús to znova.";
    } else if (title.textContent === "Víťaz turnaja!") {
      text = "Desať výhier. Na odvoz sa hlási celá tribúna.";
    }
    scoreboardComment.textContent = text;
    scoreboardComment.hidden = !text;
  }).observe(title, { childList: true });
})();
