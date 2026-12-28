(function () {
  // Fade each block up once, the first time it enters the screen.
  const blocks = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.15 });
    blocks.forEach((block) => observer.observe(block));
  } else {
    blocks.forEach((block) => block.classList.add("is-visible"));
  }

  // What we do cards: a printed sheet slides out on hover, tap or Enter, and back in afterwards.
  const steps = document.querySelectorAll(".paper");
  const setOpen = (step, open) => {
    step.classList.toggle("is-open", open);
    step.querySelector(".step-button").setAttribute("aria-expanded", String(open));
  };
  const closeOthers = (current) => {
    steps.forEach((step) => step !== current && setOpen(step, false));
  };
  steps.forEach((step) => {
    let pressedWith = "keyboard";
    step.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "mouse") return;
      closeOthers(step);
      setOpen(step, true);
    });
    step.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse") setOpen(step, false);
    });
    step.addEventListener("pointerdown", (event) => { pressedWith = event.pointerType; });
    step.addEventListener("click", () => {
      // A mouse already opens the sheet by hovering, so its clicks do nothing.
      if (pressedWith !== "mouse") {
        closeOthers(step);
        setOpen(step, !step.classList.contains("is-open"));
      }
      pressedWith = "keyboard";
    });
    step.addEventListener("focusout", (event) => {
      if (!step.contains(event.relatedTarget) && !step.matches(":hover")) setOpen(step, false);
    });
  });
  document.addEventListener("pointerdown", (event) => {
    if (!event.target.closest(".paper")) closeOthers(null);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeOthers(null);
  });

  // Document steps: a click anywhere on a step opens or closes its details.
  // The button inside keeps it reachable by keyboard; a click on it bubbles up to the step.
  document.querySelectorAll(".steps li").forEach((step) => {
    const button = step.querySelector(".step-button");
    if (!button) return;
    const more = document.getElementById(button.getAttribute("aria-controls"));
    step.addEventListener("click", () => {
      // Leave it alone when someone is selecting text to copy.
      if (String(window.getSelection())) return;
      const open = button.getAttribute("aria-expanded") !== "true";
      button.setAttribute("aria-expanded", String(open));
      more.classList.toggle("is-open", open);
    });
  });

  // Regional map: stays on Doral until it reaches mid-screen, then widens to the Caribbean
  // and Suriname in step with the scroll, held on screen with the text under it. It opens once and stays open, also when scrolling back up. With reduced motion it simply shows the full region.
  const panel = document.querySelector(".map-panel");
  if (panel) {
    const find = (selector) => panel.querySelector(selector);
    const stacked = window.matchMedia("(max-width: 767.98px)");
    const section = document.getElementById("location");
    const track = section.querySelector(".map-track");
    const stage = section.querySelector(".map-stage");
    const hold = section.querySelector(".map-hold");
    const note = section.querySelector(".map-note");
    const camera = find("#map-camera");
    const mapWindow = find("#map-window");
    const south = find("#map-south");
    const pin = find("#map-pin");
    const doral = find("#map-doral");
    const miami = find("#map-miami");
    const labels = panel.querySelectorAll(".map-place");
    const outlines = panel.querySelectorAll(".map-place-outline");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const clamp = (n) => Math.max(0, Math.min(1, n));
    const mix = (a, b, t) => a + (b - a) * t;
    const ease = (n) => { const t = clamp(n); return t * t * (3 - 2 * t); };
    // Same order as the labels and outlines: St. Martin, Aruba, Curaçao, Suriname.
    const places = [
      { x: 700, y: 204, dx: 10, dy: -5, start: 0.48 },
      { x: 568, y: 243, dx: -7, dy: -5, start: 0.55 },
      { x: 592, y: 248, dx: 8, dy: -10, start: 0.62 },
      { x: 815, y: 369, dx: 0, dy: 17, start: 0.71 },
    ];
    const position = (element, x, y) => {
      element.setAttribute("x", x);
      element.setAttribute("y", y);
    };

    let holdTop = 0;
    let lead = 0;
    let reached = 0;

    const draw = () => {
      const distance = track.offsetHeight - hold.offsetHeight;
      const travelled = holdTop - track.getBoundingClientRect().top;
      if (reached < 1) reached = Math.max(reached, clamp((travelled + lead) / (distance + lead)));
      const motion = reducedMotion.matches ? 1 : reached;
      const zoom = ease(motion / 0.88);

      // Beside the title (wider screens) the map has half the stage; on phones it runs full width.
      const sideBySide = !stacked.matches;
      const width = panel.clientWidth;
      const height = panel.clientHeight;
      const phone = width <= 540;
      // Narrow screens crop the empty edges so the islands stay readable.
      const regionalScale = Math.min(width / (width < 900 ? 690 : 1020), height / 485);
      const scale = mix(Math.min(width / 410, height / 190), regionalScale, zoom);
      // Beside the title, Doral sits toward the map's right edge with the Keys trailing left.
      const x = mix(width * (sideBySide ? 0.68 : 0.407), width * 0.49 - 145 * regionalScale, zoom);
      const y = mix(height * 0.4, height * 0.44 - 123 * regionalScale, zoom);
      const left = x - 396 * scale;
      const top = y - 91 * scale;

      camera.setAttribute("transform", `translate(${left} ${top}) scale(${scale})`);
      mapWindow.setAttribute("width", width);
      mapWindow.setAttribute("height", height);

      pin.setAttribute("cx", x);
      pin.setAttribute("cy", y);
      pin.setAttribute("r", mix(phone ? 4.5 : 7, 4, zoom));
      doral.setAttribute("font-size", phone ? 13 : mix(20, 16, zoom));
      miami.setAttribute("font-size", phone ? 12 : 16);
      position(doral, x + 14, y + 3);
      position(miami, x + 14, y + 23);
      miami.style.opacity = 1 - ease(motion / 0.23);
      south.setAttribute("y", y + 4);
      const southX = sideBySide ? x - 118 * scale : width * 0.205;
      Array.from(south.children).forEach((line) => line.setAttribute("x", southX));
      south.style.opacity = phone ? 0 : 1 - ease(motion / 0.2);

      note.style.opacity = ease((motion - 0.2) / 0.2);

      places.forEach((place, index) => {
        const opacity = ease((motion - place.start) / 0.15);
        position(labels[index], left + place.x * scale + place.dx, top + place.y * scale + place.dy);
        labels[index].setAttribute("font-size", phone ? 12 : 15);
        labels[index].style.opacity = opacity;
        outlines[index].style.opacity = opacity;
      });
    };

    // Once the map is open the held stretch has no job left, and scrolling back up through it would
    // feel stuck. Remove it when scrolling pauses, and shift the scroll by the same amount.
    const release = () => {
      const top = hold.getBoundingClientRect().top;
      if (reached < 0.9 || top > holdTop + 1 || reducedMotion.matches || track.classList.contains("is-open")) return;
      const root = document.documentElement;
      reached = 1;
      root.style.overflowAnchor = "none";
      track.classList.add("is-open");
      window.scrollBy({ top: hold.getBoundingClientRect().top - top, behavior: "instant" });
      requestAnimationFrame(() => { root.style.overflowAnchor = ""; });
    };

    let pause;
    window.addEventListener("scroll", () => {
      draw();
      if ("onscrollend" in window) return;
      clearTimeout(pause);
      pause = setTimeout(release, 150);
    }, { passive: true });
    window.addEventListener("scrollend", release);
    const measure = () => {
      section.style.setProperty("--hold-rest", `${hold.offsetHeight - panel.offsetHeight}px`);
      section.style.setProperty("--hold-height", `${hold.offsetHeight}px`);
      holdTop = parseFloat(getComputedStyle(hold).top) || 0;
      // The text below puts the held map a little above mid-screen, so the zoom starts
      // that much before the hold: as the map itself crosses the middle.
      const mapCenter = stage.offsetTop + panel.offsetTop + panel.offsetHeight / 2;
      lead = Math.max(0, window.innerHeight / 2 - holdTop - mapCenter);
      draw();
    };

    window.addEventListener("resize", measure);
    reducedMotion.addEventListener("change", measure);
    new ResizeObserver(measure).observe(hold);
    measure();
  }

  // Nav bar: dark text while a light section is behind it, white text everywhere else.
  const nav = document.querySelector(".site-nav");
  const menu = document.getElementById("site-menu");
  if (!nav || !menu) return;
  const tile = nav.querySelector(".nav-tile");
  const lightSections = document.querySelectorAll(".light");
  let menuOpen = false;
  const matchSection = () => {
    const middle = tile.getBoundingClientRect().top + tile.offsetHeight / 2;
    const overLight = Array.from(lightSections).some((section) => {
      const box = section.getBoundingClientRect();
      return box.top <= middle && box.bottom > middle;
    });
    nav.classList.toggle("is-menu", menuOpen);
    nav.classList.toggle("on-light", overLight && !menuOpen);
  };
  const setMenu = (open) => () => { menuOpen = open; matchSection(); };
  menu.addEventListener("show.bs.collapse", setMenu(true));
  menu.addEventListener("hidden.bs.collapse", setMenu(false));
  window.addEventListener("scroll", matchSection, { passive: true });
  window.addEventListener("resize", matchSection);
  window.addEventListener("pageshow", matchSection);
  matchSection();

  // Close the phone menu after a link is chosen.
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a") && menu.classList.contains("show")) {
      bootstrap.Collapse.getOrCreateInstance(menu).hide();
    }
  });
})();
