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

  // Printed sheets: slide out on hover, tap or Enter, and back in afterwards.
  const steps = document.querySelectorAll(".step");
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
    if (!event.target.closest(".step")) closeOthers(null);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeOthers(null);
  });

  // Close the phone menu after a link is chosen.
  const menu = document.getElementById("site-menu");
  if (!menu) return;
  menu.addEventListener("click", (event) => {
    if (event.target.closest("a") && menu.classList.contains("show")) {
      bootstrap.Collapse.getOrCreateInstance(menu).hide();
    }
  });
})();
