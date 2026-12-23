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

  /* Footer year */
  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
