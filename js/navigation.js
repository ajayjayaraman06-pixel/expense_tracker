"use strict";

// Navigation module: sidebar page switching and URL hash synchronization

const NAV_ITEMS = [
  { linkId: "nav-overview", targetId: "overview" },
  { linkId: "nav-transactions", targetId: "transactions" },
  { linkId: "nav-analytics", targetId: "analytics" },
  { linkId: "nav-reports", targetId: "reports" }
];

let activeNavLinkId = null;
let isNavBound = false;

function setActiveNavLink(activeLinkId) {
  for (let i = 0; i < NAV_ITEMS.length; i += 1) {
    const linkEl = document.getElementById(NAV_ITEMS[i].linkId);
    if (!linkEl) {
      continue;
    }
    linkEl.classList.remove("active");
    if (typeof linkEl.removeAttribute === "function") {
      linkEl.removeAttribute("aria-current");
    }
  }

  const activeEl = activeLinkId ? document.getElementById(activeLinkId) : null;
  if (activeEl) {
    activeEl.classList.add("active");
    activeEl.setAttribute("aria-current", "page");
    activeNavLinkId = activeLinkId;
  } else {
    activeNavLinkId = null;
  }
}

function getNavItemByHash(hash) {
  if (typeof hash !== "string" || hash === "") {
    return null;
  }
  const targetId = hash.charAt(0) === "#" ? hash.slice(1) : hash;
  for (let i = 0; i < NAV_ITEMS.length; i += 1) {
    if (NAV_ITEMS[i].targetId === targetId) {
      return NAV_ITEMS[i];
    }
  }
  return null;
}

function showPage(targetId) {
  let activeItem = NAV_ITEMS[0];
  for (let i = 0; i < NAV_ITEMS.length; i += 1) {
    if (NAV_ITEMS[i].targetId === targetId) {
      activeItem = NAV_ITEMS[i];
      break;
    }
  }

  for (let i = 0; i < NAV_ITEMS.length; i += 1) {
    const sectionEl = document.getElementById(NAV_ITEMS[i].targetId);
    if (!sectionEl) {
      continue;
    }
    const isVisible = NAV_ITEMS[i].targetId === activeItem.targetId;
    sectionEl.hidden = !isVisible;
    if (isVisible && typeof sectionEl.removeAttribute === "function") {
      sectionEl.removeAttribute("hidden");
    } else if (!isVisible && typeof sectionEl.setAttribute === "function") {
      sectionEl.setAttribute("hidden", "");
    }
  }

  setActiveNavLink(activeItem.linkId);

  if (activeItem.targetId === "analytics") {
    updateChart();
  }

  if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
    window.scrollTo({ top: 0, behavior: "auto" });
  }
}

function syncNavWithHash() {
  const hash = typeof window !== "undefined" && window.location ? window.location.hash : "";
  const matchedItem = getNavItemByHash(hash);
  showPage(matchedItem ? matchedItem.targetId : NAV_ITEMS[0].targetId);
  return Boolean(matchedItem);
}

function setupNavigation() {
  if (isNavBound) {
    return;
  }
  isNavBound = true;

  for (let i = 0; i < NAV_ITEMS.length; i += 1) {
    const item = NAV_ITEMS[i];
    const linkEl = document.getElementById(item.linkId);
    if (!linkEl) {
      continue;
    }

    linkEl.addEventListener("click", function (event) {
      event.preventDefault();
      showPage(item.targetId);

      if (typeof history !== "undefined" && typeof history.replaceState === "function") {
        try {
          history.replaceState(null, "", "#" + item.targetId);
        } catch (err) {
          // Ignore SecurityError in restricted environments
        }
      }
    });
  }

  if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
    window.addEventListener("hashchange", syncNavWithHash);
  }

  syncNavWithHash();
}
