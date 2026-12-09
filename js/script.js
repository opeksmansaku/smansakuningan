document.addEventListener("DOMContentLoaded", () => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Tahun footer
  const year = $("#year");
  if (year) year.textContent = new Date().getFullYear();

  // Navigasi mobile (top menu)
  const navToggle = $("#navToggle");
  const nav = $(".nav-inner nav");
  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");
      navToggle.textContent = open ? "×" : "☰";
    });
    $$("#navLinks a").forEach(link => link.addEventListener("click", () => {
      nav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
      navToggle.textContent = "☰";
    }));
  }

  // =========================================================
  // SWITCHER KARTU HERO (S-PECTRA '26 <-> GUEST STAR)
  // =========================================================
  const heroSwitchBtns = $$(".hero-switch-btn");
  const heroPanes = $$(".hero-pane");

  function switchHeroTab(target) {
    heroSwitchBtns.forEach(b => {
      const active = b.dataset.heroTab === target;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });
    heroPanes.forEach(pane => {
      pane.hidden = pane.dataset.heroPane !== target;
    });
  }

  // Otomatis berpindah 1x ke tab Guest Star setelah 4,5 detik
  let autoSwitchTimer = null;
  if (!prefersReducedMotion && heroSwitchBtns.length) {
    autoSwitchTimer = window.setTimeout(() => {
      switchHeroTab("guest");
    }, 4500);
  }

  heroSwitchBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      if (autoSwitchTimer) {
        clearTimeout(autoSwitchTimer);
        autoSwitchTimer = null;
      }
      const target = btn.dataset.heroTab;
      if (target) switchHeroTab(target);
    });
  });

  // =========================================================
  // TOP NAVBAR <-> CENTERED FLOATING LIQUID GLASS DOCK
  // =========================================================
  const navbar = $("#navbar");
  const bottomDock = $("#bottomDock");
  const dockTrack = $("#bottomDockTrack");
  const dockPill = $("#dockGlassPill");
  const topNavLinks = $$("#navLinks a");
  const dockItems = $$(".dock-item");
  const sections = dockItems
    .map(item => $(item.getAttribute("href")))
    .filter(Boolean);

  let activeSectionId = sections[0]?.id || "beranda";
  let manualNavLockUntil = 0;

  function positionDockPill(targetItem, { centerInView = true } = {}) {
    if (!dockTrack || !dockPill || !targetItem) return;
    const left = targetItem.offsetLeft;
    const width = targetItem.offsetWidth;
    dockPill.style.width = `${width}px`;
    dockPill.style.transform = `translate3d(${left}px, 0, 0)`;

    if (centerInView) {
      const desiredScroll = left - (dockTrack.clientWidth - width) / 2;
      dockTrack.scrollTo({
        left: Math.max(0, desiredScroll),
        behavior: prefersReducedMotion ? "auto" : "smooth"
      });
    }
  }

  function setActiveMenu(id, { centerDock = true } = {}) {
    if (!id) return;
    activeSectionId = id;

    topNavLinks.forEach(link => {
      link.classList.toggle("is-active", link.getAttribute("href") === `#${id}`);
    });

    let activeDockItem = null;
    dockItems.forEach(item => {
      const match = item.dataset.target === id;
      item.classList.toggle("is-active", match);
      if (match) activeDockItem = item;
    });

    if (activeDockItem) {
      positionDockPill(activeDockItem, { centerInView: centerDock });
    }
  }

  function scrollToSection(id) {
    const target = document.getElementById(id);
    if (!target) return;
    manualNavLockUntil = Date.now() + 750;
    setActiveMenu(id, { centerDock: true });
    const topOffset = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 36);
    window.scrollTo({
      top: topOffset,
      behavior: prefersReducedMotion ? "auto" : "smooth"
    });
  }

  function handleScrollState() {
    const scrollY = window.scrollY;
    const showBottomDock = scrollY > 240;

    navbar?.classList.toggle("is-docked-bottom", showBottomDock);
    if (showBottomDock && nav?.classList.contains("is-open")) {
      nav.classList.remove("is-open");
      navToggle?.setAttribute("aria-expanded", "false");
      if (navToggle) navToggle.textContent = "☰";
    }

    if (bottomDock) {
      const wasVisible = bottomDock.classList.contains("is-visible");
      bottomDock.classList.toggle("is-visible", showBottomDock);
      bottomDock.setAttribute("aria-hidden", String(!showBottomDock));
      if (showBottomDock && !wasVisible) {
        const currentItem = dockItems.find(i => i.dataset.target === activeSectionId) || dockItems[0];
        requestAnimationFrame(() => positionDockPill(currentItem, { centerInView: true }));
      }
    }

    const backToTop = $("#backToTop");
    backToTop?.classList.toggle("visible", scrollY > 500);

    if (Date.now() < manualNavLockUntil) return;
    let currentId = sections[0]?.id || "beranda";
    const checkLine = scrollY + window.innerHeight * 0.32;
    for (const sec of sections) {
      if (checkLine >= sec.offsetTop) currentId = sec.id;
    }
    if (currentId !== activeSectionId) {
      setActiveMenu(currentId, { centerDock: true });
    }
  }

  window.addEventListener("scroll", handleScrollState, { passive: true });
  window.addEventListener("resize", () => {
    const currentItem = dockItems.find(i => i.dataset.target === activeSectionId) || dockItems[0];
    positionDockPill(currentItem, { centerInView: true });
  });

  // =========================================================
  // GESER MENU DI DALAM CENTERED DOCK (TOUCH + MOUSE DRAG + WHEEL)
  // =========================================================
  if (dockTrack && dockPill) {
    let isMouseDown = false;
    let hasDragged = false;
    let startX = 0;
    let startScrollLeft = 0;

    dockTrack.addEventListener("mousedown", event => {
      if (event.button !== 0) return;
      isMouseDown = true;
      hasDragged = false;
      startX = event.clientX;
      startScrollLeft = dockTrack.scrollLeft;
      dockTrack.classList.add("is-dragging");
    });

    window.addEventListener("mousemove", event => {
      if (!isMouseDown) return;
      const dx = event.clientX - startX;
      if (Math.abs(dx) > 5) {
        hasDragged = true;
        dockTrack.scrollLeft = startScrollLeft - dx;
      }
    });

    window.addEventListener("mouseup", () => {
      if (!isMouseDown) return;
      isMouseDown = false;
      dockTrack.classList.remove("is-dragging");
      window.setTimeout(() => { hasDragged = false; }, 50);
    });

    dockItems.forEach(item => {
      item.addEventListener("click", event => {
        event.preventDefault();
        if (hasDragged) return;
        const targetId = item.dataset.target;
        if (targetId) scrollToSection(targetId);
      });
    });

    dockTrack.addEventListener("wheel", event => {
      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        dockTrack.scrollLeft += event.deltaY;
        event.preventDefault();
      }
    }, { passive: false });
  }

  requestAnimationFrame(() => {
    const initialItem = dockItems.find(i => i.dataset.target === activeSectionId) || dockItems[0];
    positionDockPill(initialItem, { centerInView: true });
    handleScrollState();
  });

  // =========================================================
  // KILAU CAHAYA LIQUID GLASS MENGIKUTI KURSOR
  // =========================================================
  if (!prefersReducedMotion) {
    $$(".glint-card").forEach(card => {
      card.addEventListener("pointermove", event => {
        const rect = card.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        card.style.setProperty("--mx", `${x}px`);
        card.style.setProperty("--my", `${y}px`);
      }, { passive: true });
    });
  }

  // Countdown menuju hari pertama, zona waktu lokal perangkat
  const targetDate = new Date(2026, 11, 14, 0, 0, 0).getTime();
  const countdownTitle = $("#countdownTitle");
  const countdownMessage = $("#countdownMessage");
  function updateCountdown() {
    const now = Date.now();
    const distance = targetDate - now;
    if (distance <= 0) {
      if (countdownTitle) countdownTitle.textContent = "S-PECTRA 2026";
      if (countdownMessage) countdownMessage.textContent = "Selamat menikmati rangkaian Gebyar Smansa!";
      ["days", "hours", "minutes", "seconds"].forEach(id => {
        const el = $("#" + id);
        if (el) el.textContent = "00";
      });
      return;
    }
    const values = {
      days: Math.floor(distance / 86400000),
      hours: Math.floor((distance % 86400000) / 3600000),
      minutes: Math.floor((distance % 3600000) / 60000),
      seconds: Math.floor((distance % 60000) / 1000)
    };
    Object.entries(values).forEach(([id, value]) => {
      const el = $("#" + id);
      if (el) el.textContent = String(value).padStart(2, "0");
    });
  }
  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  // Animasi masuk layar halus dengan staggered delay
  const revealItems = $$(".reveal");
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    let batchIndex = 0;
    let batchTimer = null;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.setProperty("--reveal-delay", `${Math.min(batchIndex * 65, 320)}ms`);
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
          batchIndex++;
          clearTimeout(batchTimer);
          batchTimer = setTimeout(() => { batchIndex = 0; }, 180);
        }
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -30px 0px" });
    revealItems.forEach(item => observer.observe(item));
  } else {
    revealItems.forEach(item => item.classList.add("is-visible"));
  }

  // Tombol kembali ke atas
  $("#backToTop")?.addEventListener("click", () => {
    manualNavLockUntil = Date.now() + 750;
    setActiveMenu("beranda", { centerDock: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Filter kegiatan
  const search = $("#eventSearch");
  const eventCards = $$(".event-card");
  const eventCount = $("#eventCount");
  search?.addEventListener("input", () => {
    const query = search.value.trim().toLocaleLowerCase("id");
    let visible = 0;
    eventCards.forEach(card => {
      const match = card.textContent.toLocaleLowerCase("id").includes(query);
      card.hidden = !match;
      if (match) visible++;
    });
    if (eventCount) eventCount.textContent = `${String(visible).padStart(2, "0")} KEGIATAN`;
  });

  // Pop-up ringkasan kegiatan
  const modal = $("#eventModal");
  const modalTitle = $("#modalTitle");
  const modalDescription = $("#modalDescription");
  let lastFocused = null;
  function closeModal() {
    modal?.classList.remove("is-open");
    modal?.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    lastFocused?.focus();
  }
  eventCards.forEach(card => {
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `Lihat ringkasan ${$("h3", card)?.textContent || "kegiatan"}`);
    const open = () => {
      lastFocused = card;
      if (modalTitle) modalTitle.textContent = $("h3", card)?.textContent || "Kegiatan S-PECTRA";
      if (modalDescription) modalDescription.textContent = $("p", card)?.textContent || "";
      const driveLink = $("#modalDriveLink");
      const driveUrl = (card.dataset.juklak || "").trim();
      const validDriveUrl = /^https:\/\/drive\.google\.com\//i.test(driveUrl);
      if (driveLink) {
        driveLink.hidden = !validDriveUrl;
        if (validDriveUrl) driveLink.href = driveUrl;
        else driveLink.removeAttribute("href");
      }
      modal?.classList.add("is-open");
      modal?.setAttribute("aria-hidden", "false");
      document.body.classList.add("modal-open");
      $("[data-close-modal]", modal)?.focus();
    };
    card.addEventListener("click", open);
    card.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open();
      }
    });
  });
  $$("[data-close-modal]").forEach(button => button.addEventListener("click", closeModal));

  // Tab jadwal 14–16 Desember dengan transisi halus
  const scheduleTabs = $$(".schedule-tab");
  const schedulePanel = $("#schedulePanel");
  const scheduleDays = [
    { overline: "SENIN · HARI PERTAMA", title: "Pembukaan & Kompetisi", description: "Pembukaan, Fashion Show, Futsal, Battle of Minds, dan Esport sesuai rundown panitia." },
    { overline: "SELASA · HARI KEDUA", title: "Rangkaian Kegiatan", description: "Pelaksanaan lanjutan kegiatan sesuai susunan acara resmi. Rincian kegiatan menunggu rundown final." },
    { overline: "RABU · HARI KETIGA", title: "Rangkaian & Penutupan", description: "Kegiatan hari terakhir dan penutupan mengikuti rundown final panitia." }
  ];
  scheduleTabs.forEach(tab => tab.addEventListener("click", () => {
    if (tab.classList.contains("is-active")) return;
    scheduleTabs.forEach(item => {
      const active = item === tab;
      item.classList.toggle("is-active", active);
      item.setAttribute("aria-selected", String(active));
    });
    const day = scheduleDays[Number(tab.dataset.day)] || scheduleDays[0];
    if (schedulePanel) {
      schedulePanel.classList.add("is-switching");
      window.setTimeout(() => {
        schedulePanel.innerHTML = `<span class="schedule-overline">${day.overline}</span><h3>${day.title}</h3><p>${day.description}</p>`;
        schedulePanel.classList.remove("is-switching");
      }, 170);
    }
  }));

  // Galeri lightbox
  const lightbox = $("#lightbox");
  const lightboxImage = $("#lightboxImage");
  const lightboxCaption = $("#lightboxCaption");
  const galleryImages = $$(".gallery-item img");
  let currentImage = 0;
  function showImage(index) {
    if (!galleryImages.length || !lightboxImage) return;
    currentImage = (index + galleryImages.length) % galleryImages.length;
    const image = galleryImages[currentImage];
    lightboxImage.src = image.currentSrc || image.src;
    lightboxImage.alt = image.alt;
    lightboxCaption.textContent = $(".gallery-caption", image.closest(".gallery-item"))?.textContent || image.alt;
  }
  function openLightbox(index) {
    showImage(index);
    lightbox?.classList.add("is-open");
    lightbox?.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
  }
  function closeLightbox() {
    lightbox?.classList.remove("is-open");
    lightbox?.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
  }
  galleryImages.forEach((image, index) => {
    image.closest(".gallery-item")?.addEventListener("click", () => openLightbox(index));
  });
  $(".lightbox-close")?.addEventListener("click", closeLightbox);
  $(".lightbox-prev")?.addEventListener("click", () => showImage(currentImage - 1));
  $(".lightbox-next")?.addEventListener("click", () => showImage(currentImage + 1));

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") { closeModal(); closeLightbox(); }
    if (lightbox?.classList.contains("is-open") && event.key === "ArrowRight") showImage(currentImage + 1);
    if (lightbox?.classList.contains("is-open") && event.key === "ArrowLeft") showImage(currentImage - 1);
  });
});
