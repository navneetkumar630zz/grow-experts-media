/* GrowExperts Media — site interactions (no dependencies) */
(function () {
  "use strict";

  var root = document.documentElement;
  root.classList.add("js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Header shadow on scroll */
  var header = document.querySelector(".site-header");
  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* Mobile menu */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  function setMenu(open) {
    if (!toggle || !nav) return;
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        toggle.focus();
      }
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".site-header")) setMenu(false);
    });
    window.addEventListener("resize", function () {
      if (window.innerWidth > 920) setMenu(false);
    });
  }

  /* Count-up numbers */
  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count"));
    if (isNaN(target)) return;
    if (reduceMotion) { el.textContent = String(target); return; }
    var duration = 1600;
    var start = null;
    function tick(now) {
      if (start === null) start = now;
      var p = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) window.requestAnimationFrame(tick);
    }
    el.textContent = "0";
    window.requestAnimationFrame(tick);
  }

  /* Reveal on scroll */
  var revealEls = document.querySelectorAll(".reveal");
  var countEls = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { revealObserver.observe(el); });

    var countObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        animateCount(entry.target);
        countObserver.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    countEls.forEach(function (el) { countObserver.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* FAQ: keep one answer open at a time */
  var faqItems = document.querySelectorAll(".faq-item");
  faqItems.forEach(function (item) {
    item.addEventListener("toggle", function () {
      if (!item.open) return;
      var group = item.closest(".faq-list");
      faqItems.forEach(function (other) {
        if (other !== item && other.closest(".faq-list") === group) other.open = false;
      });
    });
  });

  /* Services page: highlight the service being read in the side list */
  var spyNav = document.querySelector(".svc-nav");
  var spyLinks = document.querySelectorAll(".svc-nav a");
  if (spyNav && spyLinks.length && "IntersectionObserver" in window) {
    var spyMap = {};
    spyLinks.forEach(function (a) { spyMap[a.getAttribute("href").slice(1)] = a; });
    var setActive = function (id) {
      var link = spyMap[id];
      if (!link || link.getAttribute("aria-current") === "true") return;
      spyLinks.forEach(function (a) { a.removeAttribute("aria-current"); });
      link.setAttribute("aria-current", "true");
      spyNav.scrollTo({
        left: link.offsetLeft - (spyNav.clientWidth - link.offsetWidth) / 2,
        top: link.offsetTop - (spyNav.clientHeight - link.offsetHeight) / 2,
        behavior: reduceMotion ? "auto" : "smooth"
      });
    };
    var spyObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: "-30% 0px -65% 0px" });
    document.querySelectorAll(".svc").forEach(function (el) { spyObserver.observe(el); });
  }

  /* Contact page: send the enquiry form through Web3Forms without leaving the page */
  var form = document.getElementById("enquiry-form");
  var statusEl = document.getElementById("form-status");
  if (form && statusEl && window.fetch && window.FormData) {
    var submitBtn = form.querySelector('button[type="submit"]');
    var showStatus = function (kind, text) {
      statusEl.hidden = false;
      statusEl.className = "form-status is-" + kind;
      statusEl.textContent = text;
    };
    form.setAttribute("novalidate", "");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      ["name", "phone", "email", "message"].forEach(function (n) {
        var field = form.elements[n];
        if (field) field.value = field.value.trim();
      });
      form.classList.add("was-validated");
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      var payload = {};
      new FormData(form).forEach(function (value, key) { payload[key] = value; });
      submitBtn.disabled = true;
      statusEl.hidden = true;
      fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (res) { return res.json().catch(function () { return {}; }).then(function (data) { return { ok: res.ok, data: data }; }); })
        .then(function (r) {
          if (!r.ok || !r.data.success) throw new Error("send failed");
          form.reset();
          form.classList.remove("was-validated");
          showStatus("success", "Thank you! Your enquiry has been sent. Our team will get in touch with you.");
        })
        .catch(function () {
          showStatus("error", "Sorry, your enquiry could not be sent. Please try again, or call us on +91 96082 47355.");
        })
        .then(function () { submitBtn.disabled = false; });
    });
  }

  /* Floating WhatsApp contact button */
  var whatsappButton = document.createElement("a");
  whatsappButton.className = "whatsapp-button";
  whatsappButton.href = "https://wa.me/919608247355?text=" + encodeURIComponent(
    "Hello GrowExperts Media, I am interested in your digital marketing services. Can I get a free consultation?"
  );
  whatsappButton.target = "_blank";
  whatsappButton.rel = "noopener noreferrer";
  whatsappButton.setAttribute("aria-label", "Chat with GrowExperts Media on WhatsApp");

  var whatsappIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  whatsappIcon.setAttribute("viewBox", "0 0 24 24");
  whatsappIcon.setAttribute("aria-hidden", "true");
  whatsappIcon.setAttribute("focusable", "false");
  var whatsappPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
  whatsappPath.setAttribute("d", "M20.52 3.48A11.86 11.86 0 0 0 12.08 0C5.5 0 .15 5.35.15 11.93c0 2.1.55 4.15 1.6 5.96L0 24l6.27-1.64a11.92 11.92 0 0 0 5.8 1.48h.01c6.58 0 11.93-5.35 11.93-11.93a11.86 11.86 0 0 0-3.49-8.43ZM12.08 21.8a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.72.98.99-3.63-.24-.37a9.86 9.86 0 0 1-1.52-5.26c0-5.46 4.44-9.9 9.9-9.9a9.84 9.84 0 0 1 7 2.9 9.84 9.84 0 0 1 2.9 7c0 5.46-4.44 9.9-9.91 9.9Zm5.43-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.46-.9-.8-1.5-1.77-1.67-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.38-.02-.53-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.28.3-1.05 1.02-1.05 2.49s1.08 2.89 1.23 3.09c.15.2 2.12 3.23 5.14 4.53.72.31 1.28.5 1.72.64.72.23 1.37.2 1.89.12.58-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.18-1.42-.08-.13-.28-.2-.58-.35Z");
  whatsappIcon.appendChild(whatsappPath);
  whatsappButton.appendChild(whatsappIcon);
  document.body.appendChild(whatsappButton);

  /* Footer year */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
