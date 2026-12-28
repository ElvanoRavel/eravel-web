const menuToggle = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");
const navShell = document.querySelector(".nav-shell");
const page = document.querySelector(".page-one");
const walker = document.querySelector(".walker");
const bubble = document.querySelector(".speech-bubble");
const workCard = document.querySelector(".card-dark");
const callCard = document.querySelector(".card-light");
let activeMovement;
let patrolVersion = 0;

menuToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  navShell.classList.toggle("menu-open", isOpen);
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    navShell.classList.remove("menu-open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

function getPatrolPositions() {
  const pageRect = page.getBoundingClientRect();
  const walkerHalf = walker.offsetWidth / 2;
  const workRect = workCard.getBoundingClientRect();
  const callRect = callCard.getBoundingClientRect();
  const bubbleWidth = bubble.getBoundingClientRect().width;
  const bubbleOffset = (walker.offsetWidth - bubbleWidth) / 2;
  const minPosition = Math.max(0, 12 - bubbleOffset);
  const maxPosition = Math.max(
    minPosition,
    pageRect.width - 12 - walker.offsetWidth - bubbleOffset,
  );
  const clampPosition = (position) => Math.min(maxPosition, Math.max(minPosition, position));
  const workPosition = clampPosition(
    workRect.left + workRect.width / 2 - pageRect.left - walkerHalf,
  );
  const callPosition = clampPosition(
    callRect.left + callRect.width / 2 - pageRect.left - walkerHalf,
  );
  const mobile = window.matchMedia("(max-width: 640px)").matches;
  const leftStop = clampPosition(
    mobile ? 80 : Math.min(320, Math.max(150, pageRect.width * 0.235)),
  );
  const rightStop = clampPosition(pageRect.width - leftStop - walker.offsetWidth);

  return {
    work: workPosition,
    call: callPosition,
    leftStop,
    rightStop,
    minPosition,
    maxPosition,
  };
}

function wait(duration) {
  return new Promise((resolve) => window.setTimeout(resolve, duration));
}

async function moveWalker(target, facingLeft, version) {
  walker.classList.remove("is-idle");
  walker.classList.toggle("is-facing-left", facingLeft);

  const start = Number.parseFloat(walker.style.left);
  const distance = Math.abs(target - start);
  if (distance < 1) {
    walker.style.left = `${target}px`;
    return version === patrolVersion;
  }

  const movement = walker.animate(
    [{ left: `${start}px` }, { left: `${target}px` }],
    { duration: Math.max(450, distance * 8), easing: "linear" },
  );
  activeMovement = movement;
  try {
    await movement.finished;
  } catch (error) {
    if (error.name === "AbortError") return false;
    throw error;
  }
  if (version !== patrolVersion) {
    movement.cancel();
    if (activeMovement === movement) activeMovement = undefined;
    return false;
  }

  walker.style.left = `${target}px`;
  movement.cancel();
  activeMovement = undefined;
  return true;
}

async function patrolBetweenCards() {
  let positions = getPatrolPositions();
  walker.style.left = `${positions.rightStop}px`;
  walker.classList.add("is-facing-left");

  while (true) {
    const version = patrolVersion;
    positions = getPatrolPositions();
    if (!(await moveWalker(positions.call, true, version))) continue;
    walker.classList.add("is-idle");
    await wait(2600);
    if (version !== patrolVersion) continue;

    if (!(await moveWalker(positions.leftStop, true, version))) continue;
    if (!(await moveWalker(positions.work, false, version))) continue;
    walker.classList.add("is-idle");
    await wait(2600);
    if (version !== patrolVersion) continue;

    await moveWalker(positions.rightStop, false, version);
  }
}

if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  walker.classList.add("is-idle");
} else {
  let previousPageWidth = page.clientWidth;

  window.addEventListener("resize", () => {
    const pageWidth = page.clientWidth;
    if (pageWidth === previousPageWidth) return;
    previousPageWidth = pageWidth;

    patrolVersion += 1;
    walker.getAnimations().forEach((movement) => movement.cancel());
    activeMovement = undefined;
    const positions = getPatrolPositions();
    walker.style.left = `${positions.rightStop}px`;
    walker.classList.add("is-facing-left");
  });

  document.fonts.ready.then(patrolBetweenCards);
}
