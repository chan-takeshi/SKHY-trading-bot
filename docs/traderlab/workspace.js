"use strict";

// Keep section switches local. The market and both desk books continue to use the same session.
function selectWorkPane(view, key) {
  for (const pane of view.querySelectorAll("[data-pane]")) pane.hidden = pane.dataset.pane !== key;
  for (const button of view.querySelectorAll("[data-section]")) {
    button.setAttribute("aria-pressed", String(button.dataset.section === key));
  }
}

function revealTicket(input) {
  const pane = input?.closest("[data-pane]");
  if (pane?.hidden) {
    selectWorkPane(pane.closest(".content"), pane.dataset.pane);
    updateUI();
  }
}

function selectScoreView(key) {
  document.getElementById("matchBody").dataset.section = key;
  for (const button of document.querySelectorAll("[data-match-section]")) {
    button.setAttribute("aria-pressed", String(button.dataset.matchSection === key));
  }
}

function openWorkPage(page) {
  const layout = document.getElementById("lab-layout");
  layout.dataset.screen = page;
  document.getElementById("workspace-menu").open = false;
  layout.querySelector(".session-menu").open = false;
  const view = document.getElementById("view-"+page);
  const first = view.querySelector("button[data-section]");
  if (first) selectWorkPane(view, first.dataset.section);
  if (page === "match") selectScoreView("score");
  const heading = view.querySelector("h1");
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
  }
  window.scrollTo(0,0);
}

document.addEventListener("click", event => {
  const section = event.target.closest("button[data-section]");
  if (section) {
    selectWorkPane(section.closest(".content"), section.dataset.section);
    // Draw canvases at their new visible dimensions.
    updateUI();
  }
  const score = event.target.closest("[data-match-section]");
  if (score) selectScoreView(score.dataset.matchSection);
  for (const menu of document.querySelectorAll(".workspace-menu[open],.session-menu[open]")) {
    if (!menu.contains(event.target)) menu.open = false;
  }
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  const menu = event.target.closest(".workspace-menu[open],.session-menu[open]");
  if (menu) {
    menu.open = false;
    menu.querySelector("summary").focus();
  }
});
