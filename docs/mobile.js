"use strict";

function installPhoneMenu() {
  const button = document.getElementById("phone-menu-toggle");
  const menu = document.getElementById("site-navigation");
  const mast = button?.closest?.(".site-mast");
  if (!menu || !mast || !window.matchMedia) return;
  const phone = window.matchMedia("(max-width: 760px)");

  function setOpen(open) {
    button.setAttribute("aria-expanded", String(open));
    mast.classList.toggle("phone-menu-open", open);
  }
  mast.classList.add("phone-menu-ready");
  button.addEventListener("click", () => setOpen(button.getAttribute("aria-expanded") !== "true"));
  menu.addEventListener("click", event => {
    if (event.target.closest("a")) setOpen(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && mast.contains(document.activeElement) &&
        button.getAttribute("aria-expanded") === "true") {
      event.preventDefault();
      setOpen(false);
      button.focus();
    }
  });
  document.addEventListener("pointerdown", event => {
    if (!mast.contains(event.target) && !document.querySelector("dialog[open]")) setOpen(false);
  });
  window.addEventListener("hashchange", () => setOpen(false));
  phone.addEventListener("change", () => setOpen(false));
}

function phoneTradeTicket() {
  if (uiPage === "execution") return {page:"execution", input:"v2Qty", label:"Order ticket",
    desk:document.getElementById("v2Desk").value === "sell" ? "Dealer desk" : "Portfolio desk"};
  const dealer = uiPage === "sell" || (uiPage !== "buy" && reviewDesk === "sell");
  return dealer ? {page:"sell", input:"quoteBid", label:"Quote ticket", desk:"Dealer desk"} :
    {page:"buy", input:"buyQty", label:"Order ticket", desk:"Portfolio desk"};
}

function installPhoneDeskBar() {
  const bar = document.querySelector?.(".layout > #phone-deskbar");
  if (!bar) return;
  bar.innerHTML = '<span class="phone-desk-line"><strong id="phone-desk-name"></strong><span id="phone-desk-status"></span></span>' +
    '<span id="phone-desk-time" aria-label="Session clock"></span>' +
    '<div class="phone-desk-actions"><button type="button" id="phone-clock-toggle"></button>' +
    '<button type="button" id="phone-clock-step" aria-label="Advance ten simulated seconds">+10 sec</button>' +
    '<button type="button" id="phone-order-jump"></button></div>';
  bar.closest(".layout").classList.add("phone-desk-ready");
  document.getElementById("phone-clock-toggle").addEventListener("click", () => document.getElementById("toggle").click());
  document.getElementById("phone-clock-step").addEventListener("click", () => document.getElementById("step").click());
  document.getElementById("phone-order-jump").addEventListener("click", () => {
    const ticket = phoneTradeTicket();
    if (uiPage !== ticket.page) showPage(ticket.page);
    const input = document.getElementById(ticket.input);
    if (typeof revealTicket === "function") revealTicket(input);
    // Use a non-editing focus target so a single tap reveals the form without opening the keyboard.
    const target = input?.closest(".formrow") || input;
    if (target) {
      target.classList.add("phone-ticket-target");
      if (target !== input) target.setAttribute("tabindex", "-1");
      target.focus({preventScroll:true});
      target.scrollIntoView({block:"start"});
    }
  });
  document.getElementById("v2Desk")?.addEventListener("change", mobileDeskRender);
  mobileDeskRender();
}

function mobileDeskRender() {
  const name = document.getElementById("phone-desk-name");
  const bar = name?.closest?.("#phone-deskbar");
  if (!bar || typeof s === "undefined" || !s) return;
  bar.hidden = uiPage === "weekly";
  // In weekly mode the challenge owns its own turn controls.
  bar.closest(".layout").classList.toggle("phone-weekly", bar.hidden);
  if (bar.hidden) return;
  const ticket = phoneTradeTicket();
  name.textContent = ticket.desk;
  document.getElementById("phone-desk-time").textContent = document.getElementById("clock").textContent;
  document.getElementById("phone-desk-status").textContent = s.done ? "Closed" : s.run ? "Running" : "Paused";
  const toggleButton = document.getElementById("phone-clock-toggle");
  toggleButton.textContent = s.run ? "Pause" : "Start";
  toggleButton.disabled = document.getElementById("toggle").disabled;
  document.getElementById("phone-clock-step").disabled = s.run || document.getElementById("step").disabled;
  const jump = document.getElementById("phone-order-jump");
  jump.textContent = ticket.label;
  jump.disabled = s.done;
}

installPhoneMenu();
installPhoneDeskBar();
