const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
const pops = [];

function reduced() {
  return motion.matches;
}

function shapeFor(placeId) {
  if (!placeId) return null;
  const nodes = document.querySelectorAll("#map .land[data-id]");
  let fallback = null;
  for (const node of nodes) {
    if (node.getAttribute("data-id") !== placeId) continue;
    fallback = node;
    if (!node.classList.contains("land-extra") && !node.classList.contains("is-faint")) return node;
  }
  return fallback;
}

function dropPops() {
  for (const node of pops) node.remove();
  pops.length = 0;
}

function finish(node, anim) {
  const done = () => {
    node.remove();
    const index = pops.indexOf(node);
    if (index >= 0) pops.splice(index, 1);
  };
  anim.onfinish = done;
  anim.oncancel = done;
}

function placePop(shape, kind) {
  const rect = shape.getBoundingClientRect();
  if (rect.width < 1 && rect.height < 1) return;
  const size = Math.max(36, Math.min(Math.max(rect.width, rect.height), 220));
  const node = document.createElement("div");
  node.className = `fx-pop fx-pop-${kind}`;
  node.setAttribute("aria-hidden", "true");
  node.style.left = `${rect.left + rect.width / 2}px`;
  node.style.top = `${rect.top + rect.height / 2}px`;
  node.style.width = `${size}px`;
  node.style.height = `${size}px`;
  document.body.append(node);
  pops.push(node);
  const wrong = kind === "wrong";
  const anim = node.animate(
    wrong
      ? [
          { transform: "translate(-50%, -50%) translateX(0)", opacity: 1 },
          { transform: "translate(-50%, -50%) translateX(-8px)", opacity: 1, offset: 0.2 },
          { transform: "translate(-50%, -50%) translateX(8px)", opacity: 1, offset: 0.4 },
          { transform: "translate(-50%, -50%) translateX(-5px)", opacity: 0.85, offset: 0.62 },
          { transform: "translate(-50%, -50%) translateX(0)", opacity: 0 },
        ]
      : [
          { transform: "translate(-50%, -50%) scale(0.86)", opacity: 0.95 },
          { transform: "translate(-50%, -50%) scale(1.06)", opacity: 0.6, offset: 0.42 },
          { transform: "translate(-50%, -50%) scale(1.2)", opacity: 0 },
        ],
    { duration: wrong ? 460 : 560, easing: "ease-out" }
  );
  finish(node, anim);
}

function flashShape(shape, kind) {
  shape.classList.add(kind === "wrong" ? "fx-miss" : "fx-hit");
  const anim = shape.animate(
    kind === "wrong"
      ? [
          { opacity: 1 },
          { opacity: 0.45, offset: 0.22 },
          { opacity: 1, offset: 0.48 },
          { opacity: 0.6, offset: 0.72 },
          { opacity: 1 },
        ]
      : [
          { strokeWidth: "1.75px" },
          { strokeWidth: "3.25px", offset: 0.32 },
          { strokeWidth: "1.75px" },
        ],
    { duration: kind === "wrong" ? 420 : 520, easing: "ease-out" }
  );
  anim.onfinish = () => shape.classList.remove("fx-hit", "fx-miss");
  anim.oncancel = () => shape.classList.remove("fx-hit", "fx-miss");
}

function markPlace(placeId, kind) {
  const shape = shapeFor(placeId);
  if (!shape) return;
  placePop(shape, kind);
  flashShape(shape, kind);
}

function arrive(correct) {
  const card = document.querySelector(correct ? ".feedback.is-correct" : ".feedback.is-wrong");
  if (!card) return;
  card.classList.add("fx-arrive");
  const anim = card.animate(
    [
      { transform: "translateY(10px) scale(0.98)", opacity: 0 },
      { transform: "translateY(0) scale(1)", opacity: 1 },
    ],
    { duration: 280, easing: "cubic-bezier(.2, .8, .2, 1)" }
  );
  const done = () => card.classList.remove("fx-arrive");
  anim.onfinish = done;
  anim.oncancel = done;
}

export function playCorrect(placeId) {
  if (reduced()) return;
  dropPops();
  markPlace(placeId, "correct");
  arrive(true);
}

export function playWrong(placeId, rightId) {
  if (reduced()) return;
  dropPops();
  if (placeId && placeId !== rightId) markPlace(placeId, "wrong");
  markPlace(rightId, "reveal");
  arrive(false);
}

export function playStreak(n) {
  if (reduced() || !(n >= 2)) return;
  const node = document.querySelector(".score-streak");
  if (!node) return;
  node.classList.add("fx-streak");
  const anim = node.animate(
    [
      { transform: "scale(1)" },
      { transform: "scale(1.22)", offset: 0.42 },
      { transform: "scale(1)" },
    ],
    { duration: 420, easing: "cubic-bezier(.2, 1.4, .4, 1)" }
  );
  const done = () => node.classList.remove("fx-streak");
  anim.onfinish = done;
  anim.oncancel = done;
}
