(() => {
  "use strict";

  function node(tag, className = "", text = "") {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  }
  function action(text, className = "lab-option", handler) {
    const btn = node("button", className, text);
    btn.type = "button";
    if (handler) btn.addEventListener("click", handler);
    return btn;
  }
  function mark(btn, pressed) {
    btn.setAttribute("aria-pressed", String(pressed));
  }

  function objects(task, host, context) {
    const controls = new Map();
    const chosen = new Set();
    const rack = node("div", "lab-objects");
    const remark = node("div", "lab-object-remark");
    remark.setAttribute("aria-live", "polite");
    function update() { controls.forEach((btn, id) => mark(btn, chosen.has(id))); }
    for (const [id, glyph, label] of task.options) {
      const b = action("", "lab-object", () => {
        if (chosen.has(id)) chosen.delete(id);
        else {
          if (task.answer.length === 1) chosen.clear();
          chosen.add(id);
        }
        update();
        context.edit();
        if (id === "wardrobe" && chosen.has(id)) {
          const monster = node("span", "closet-monster");
          monster.setAttribute("aria-hidden", "true");
          monster.append(node("i"), node("i"), node("b"));
          remark.replaceChildren(monster, node("span", "", "Šatníková príšera. Vraj iba hľadá druhú ponožku."));
          context.effect("puzzle-miss");
        }
      });
      b.dataset.value = id;
      const icon = node("span", "lab-object-icon", glyph);
      icon.setAttribute("aria-hidden", "true");
      b.append(icon, node("span", "", label));
      controls.set(id, b);
      rack.append(b);
    }
    update();
    host.append(rack, remark);
    return { read: () => [...chosen], fill: () => { chosen.clear(); task.answer.forEach(id => chosen.add(id)); update(); } };
  }

  function textEntry(task, host, context, withLetters = false) {
    const input = node("input", "lab-input");
    input.autocomplete = "off";
    input.spellcheck = false;
    input.maxLength = withLetters ? 12 : 32;
    input.placeholder = task.placeholder || "Tajné heslo";
    input.setAttribute("aria-label", input.placeholder);
    host.append(input);
    if (withLetters) {
      const row = node("div", "lab-letter-tools");
      const letters = ["R","Š","C","A","T","K"];
      const buttons = letters.map(letter => {
        const b = action(letter, "lab-key", () => {
          if (input.value.length < letters.length) input.value += letter;
          update();
          context.edit();
        });
        row.append(b);
        return b;
      });
      function update() { buttons.forEach((btn, i) => { btn.disabled = input.value.toUpperCase().includes(letters[i]); }); }
      row.append(action("⌫", "lab-key", () => { input.value = input.value.slice(0, -1); update(); context.edit(); }));
      input.addEventListener("input", update);
      host.append(row);
    }
    return { read: () => input.value, fill: () => {
      input.value = task.solution;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    } };
  }

  function order(task, host, context) {
    const sorted = [];
    const target = node("div", "lab-word-answer");
    target.setAttribute("aria-label", "Zostavená veta");
    const pool = node("div", "lab-word-pool");
    const names = new Map(task.options);
    function paint(focus) {
      target.replaceChildren();
      pool.replaceChildren();
      if (!sorted.length) target.append(node("span", "", "Veta sa objaví tu."));
      sorted.forEach(id => target.append(word(id, true)));
      task.options.filter(([id]) => !sorted.includes(id)).forEach(([id]) => pool.append(word(id, false)));
      if (focus) host.querySelector(`[data-value="${focus}"]`)?.focus({ preventScroll: true });
    }
    function word(id, selected) {
      const b = action(names.get(id), "lab-word", () => {
        if (selected) sorted.splice(sorted.indexOf(id), 1);
        else sorted.push(id);
        paint(id);
        context.edit();
      });
      b.dataset.value = id;
      mark(b, selected);
      return b;
    }
    host.append(target, pool);
    paint();
    return { read: () => [...sorted], fill: () => { sorted.splice(0, sorted.length, ...task.answer); paint(); } };
  }

  function parking(task, host, context) {
    const parked = ["", ""];
    let active = "";
    const cars = new Map(task.options);
    const rack = node("div", "lab-cars");
    const street = node("div", "lab-parking");
    const choices = new Map();
    const bays = task.spots.map((label, index) => {
      const place = action("", "lab-bay", () => {
        if (active) park(index, active);
        else if (parked[index]) {
          parked[index] = "";
          update();
          context.edit();
        }
      });
      place.dataset.bay = String(index);
      place.addEventListener("dragover", event => event.preventDefault());
      place.addEventListener("drop", event => {
        event.preventDefault();
        const id = event.dataTransfer.getData("text/plain");
        if (cars.has(id)) park(index, id);
      });
      street.append(place);
      return { place, label };
    });
    function update() {
      choices.forEach((btn, id) => mark(btn, active === id));
      bays.forEach(({ place, label }, index) => {
        place.replaceChildren(node("strong", "", label), node("span", "", cars.get(parked[index]) || "Voľné miesto"));
      });
    }
    function park(index, id) {
      const prior = parked.indexOf(id);
      if (prior >= 0) parked[prior] = "";
      parked[index] = id;
      active = "";
      update();
      context.edit();
    }
    task.options.forEach(([id, name]) => {
      const car = action(name, "lab-car", () => { active = active === id ? "" : id; update(); });
      car.dataset.value = id;
      car.draggable = true;
      car.addEventListener("dragstart", event => event.dataTransfer.setData("text/plain", id));
      choices.set(id, car);
      rack.append(car);
    });
    host.append(rack, street);
    update();
    return { read: () => [...parked], fill: () => { parked.splice(0, parked.length, ...task.answer); active = ""; update(); } };
  }

  function keypad(task, host, context) {
    const safe = node("div", "lab-safe");
    const display = node("input", "lab-safe-display");
    display.inputMode = "numeric";
    display.autocomplete = "off";
    display.maxLength = task.answer.length;
    display.placeholder = "—".repeat(task.answer.length);
    display.setAttribute("aria-label", "Numerický kód");
    display.addEventListener("input", () => { display.value = display.value.replace(/\D/g, "").slice(0, task.answer.length); });
    const keys = node("div", "lab-keys");
    for (const key of ["1","2","3","4","5","6","7","8","9","C","0","⌫"]) {
      const b = action(key, "lab-key", () => {
        if (key === "C") display.value = "";
        else if (key === "⌫") display.value = display.value.slice(0, -1);
        else if (display.value.length < task.answer.length) display.value += key;
        context.edit();
      });
      if (key === "C") b.setAttribute("aria-label", "Vymazať kód");
      if (key === "⌫") b.setAttribute("aria-label", "Zmazať číslicu");
      keys.append(b);
    }
    safe.append(display, keys);
    host.append(safe);
    return { read: () => display.value, fill: () => { display.value = task.answer; } };
  }

  function queue(task, host, context) {
    const removed = new Set();
    const player = node("div", "lab-player");
    const errors = node("pre", "lab-player-errors", "ERROR 404: JAKUB_BRAIN_NOT_FOUND\nERROR 013: AUTO_NOT_FOUND\nSAMUEL EMERGENCY SUPPORT ACTIVATED");
    const list = node("div", "lab-player-list");
    list.hidden = true;
    const switches = node("div", "lab-player-actions");
    const toggle = action("Poradie prehrávania", "lab-compact", () => {
      list.hidden = !list.hidden;
      toggle.setAttribute("aria-expanded", String(!list.hidden));
    });
    toggle.setAttribute("aria-expanded", "false");
    const reset = action("Obnoviť poradie", "lab-compact", () => { removed.clear(); paint(); context.edit(); });
    switches.append(toggle, reset);
    const fixes = node("details", "lab-false-fixes");
    fixes.append(node("summary", "", "Ďalšie možnosti podpory"));
    ["Preinštalovať operačný systém", "Vymeniť procesor", "Kontaktovať Cisco", "Vyhodiť počítač z okna"].forEach(label =>
      fixes.append(action(label, "lab-compact", () => context.notice("Tento zásah netreba. Prehrávač iba poslúcha poradie."))));
    function paint() {
      list.replaceChildren();
      task.options.filter(([id]) => !removed.has(id)).forEach(([id, label, detail]) => {
        const line = node("div", "lab-track");
        const meta = node("span", "");
        meta.append(node("strong", "", label), node("small", "", detail));
        const remove = action("×", "lab-compact", () => { removed.add(id); paint(); toggle.focus(); context.edit(); });
        remove.dataset.value = id;
        remove.setAttribute("aria-label", `Odstrániť skladbu ${label}`);
        line.append(meta, remove);
        list.append(line);
      });
      if (!list.childElementCount) list.append(node("p", "", "Rad je prázdny. Pôvodný výber vieš obnoviť."));
    }
    paint();
    player.append(errors, switches, list, fixes);
    host.append(player);
    return { read: () => [...removed], fill: () => {
      removed.clear();
      task.answer.forEach(id => removed.add(id));
      list.hidden = false;
      toggle.setAttribute("aria-expanded", "true");
      paint();
    } };
  }

  function discover(task, host, context) {
    let found = "";
    let open = "";
    const cabinets = node("div", "lab-objects lab-cabinets");
    const inside = node("div", "lab-cabinet-inside");
    const controls = new Map();
    function paint(focus) {
      controls.forEach((btn, id) => btn.setAttribute("aria-expanded", String(id === open)));
      inside.replaceChildren();
      const place = task.places.find(([id]) => id === open);
      if (!place) return;
      place[2].forEach(([id, label]) => {
        const b = action(label, "lab-option", () => choose(id));
        b.dataset.value = id;
        mark(b, found === id);
        inside.append(b);
      });
      if (found === task.answer) {
        const bottle = node("span", "lab-bottle", "Braník");
        bottle.setAttribute("aria-hidden", "true");
        inside.append(bottle);
      }
      if (focus) inside.querySelector(`[data-value="${focus}"]`)?.focus({ preventScroll: true });
    }
    function choose(id) {
      found = id;
      paint(id);
      if (id === task.answer) context.artifact();
      else context.notice("Archeológovia pokrčili plecami. Hľadaj niečo, na čo sa už sadá prach.");
      context.edit();
    }
    task.places.forEach(([id, label]) => {
      const b = action(label, "lab-object", () => { open = open === id ? "" : id; paint(); });
      b.dataset.place = id;
      b.setAttribute("aria-expanded", "false");
      controls.set(id, b);
      cabinets.append(b);
    });
    host.append(cabinets, inside);
    return { read: () => found, fill: () => { open = "cupboard"; choose(task.answer); } };
  }

  function identity(task, host, context) {
    const values = {};
    const controls = new Map();
    for (const [id, label, items] of task.fields) {
      const group = node("fieldset", "lab-id-group");
      group.append(node("legend", "", label));
      if (!items) {
        const input = node("input", "lab-input");
        input.name = id;
        input.autocomplete = "off";
        input.setAttribute("aria-label", label);
        input.addEventListener("input", () => { values[id] = input.value; });
        controls.set(id, value => { input.value = value; values[id] = value; });
        group.append(input);
      } else {
        const row = node("div", "lab-id-options");
        const buttons = new Map();
        const select = value => {
          values[id] = value;
          buttons.forEach((b, key) => mark(b, key === value));
        };
        items.forEach(([value, name]) => {
          const b = action(name, "lab-option", () => { select(value); context.edit(); });
          b.dataset.field = id;
          b.dataset.value = value;
          mark(b, false);
          buttons.set(value, b);
          row.append(b);
        });
        controls.set(id, select);
        group.append(row);
      }
      host.append(group);
    }
    return { read: () => values, fill: () => Object.entries(task.answer).forEach(([id, value]) => controls.get(id)(value)) };
  }

  const editors = { objects, text: textEntry, order, parking, keypad, queue, discover, identity,
    password: (task, host, context) => textEntry(task, host, context, true) };
  globalThis.SadoXIII.labViews = { node, action, edit: (task, host, context) => editors[task.kind](task, host, context) };
})();
