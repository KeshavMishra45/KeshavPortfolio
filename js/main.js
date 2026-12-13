/* ==========================================================================
   Keshav Mishra — portfolio interactions
   Vanilla JS, no dependencies. Everything degrades gracefully.
   ========================================================================== */
(() => {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ------------------------------------------------------------------ *
   * 1. Loader
   * ------------------------------------------------------------------ */
  const loader = $("#loader");
  const loaderBar = $("#loaderBar");
  const loaderPct = $("#loaderPct");

  if (loader && loaderBar && loaderPct) {
    document.body.classList.add("is-locked");
    let progress = 0;
    let finished = false;

    const paint = () => {
      loaderBar.style.transform = `scaleX(${progress / 100})`;
      loaderPct.textContent = `${Math.round(progress)}%`;
    };

    const interval = window.setInterval(() => {
      if (finished) return;
      progress = Math.min(progress + Math.random() * 16 + 5, 94);
      paint();
    }, 130);

    const finish = () => {
      if (finished) return;
      finished = true;
      window.clearInterval(interval);
      progress = 100;
      paint();
      window.setTimeout(() => {
        loader.classList.add("is-done");
        document.body.classList.remove("is-locked");
      }, reduceMotion ? 60 : 380);
    };

    paint();
    window.addEventListener("load", () => window.setTimeout(finish, reduceMotion ? 50 : 450));
    window.setTimeout(finish, 4000);

    if (document.readyState === "complete") {
      window.setTimeout(finish, 400);
    }
  } else {
    document.body.classList.remove("is-locked");
  }

  /* ------------------------------------------------------------------ *
   * 2. Custom cursor + magnetic buttons
   * ------------------------------------------------------------------ */
  const cursor = $("#cursor");
  if (cursor && finePointer && !reduceMotion) {
    document.documentElement.classList.add("has-custom-cursor");
    const dot = $(".cursor__dot", cursor);
    const ring = $(".cursor__ring", cursor);
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    let raf = null;

    const render = () => {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%)`;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;
      raf = window.requestAnimationFrame(render);
    };

    window.addEventListener(
      "mousemove",
      (event) => {
        mx = event.clientX;
        my = event.clientY;
        document.documentElement.classList.add("is-cursor-active");
        if (!raf) raf = window.requestAnimationFrame(render);
      },
      { passive: true }
    );

    document.addEventListener("mouseover", (event) => {
      const target = event.target.closest("a, button, [data-tilt], input, textarea, .shot");
      cursor.classList.toggle("is-hover", Boolean(target));
    });
    document.addEventListener("mouseout", (event) => {
      if (!event.relatedTarget) cursor.classList.remove("is-hover");
    });
    window.addEventListener("mousedown", () => cursor.classList.add("is-down"));
    window.addEventListener("mouseup", () => cursor.classList.remove("is-down"));
    document.addEventListener("mouseleave", () => {
      document.documentElement.classList.remove("is-cursor-active");
    });
    document.addEventListener("mouseenter", () => {
      if (mx && my) document.documentElement.classList.add("is-cursor-active");
    });

    if (!reduceMotion) {
      $$(".magnetic").forEach((el) => {
        el.addEventListener("mousemove", (event) => {
          const rect = el.getBoundingClientRect();
          const x = (event.clientX - rect.left - rect.width / 2) * 0.16;
          const y = (event.clientY - rect.top - rect.height / 2) * 0.22;
          el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
        });
        el.addEventListener("mouseleave", () => {
          el.style.transform = "";
        });
      });
    }
  }

  /* ------------------------------------------------------------------ *
   * 3. Starfield
   * ------------------------------------------------------------------ */
  const canvas = $("#stars");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    let dpr = 1;
    let stars = [];
    let shooting = [];
    let raf = null;
    let last = 0;
    let spawnTimer = 0;

    const build = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(170, Math.floor((width * height) / 11000));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.25 + 0.25,
        base: Math.random() * 0.45 + 0.12,
        amp: Math.random() * 0.35 + 0.1,
        speed: Math.random() * 0.0012 + 0.0004,
        phase: Math.random() * Math.PI * 2,
        tint: Math.random(),
      }));
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      stars.forEach((star) => {
        const color =
          star.tint > 0.82 ? "167, 139, 250" : star.tint > 0.64 ? "125, 211, 252" : "226, 232, 240";
        ctx.beginPath();
        ctx.fillStyle = `rgba(${color}, ${star.base + 0.15})`;
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      });
    };

    const spawn = () => {
      const fromLeft = Math.random() > 0.4;
      shooting.push({
        x: fromLeft ? Math.random() * width * 0.5 : width * (0.55 + Math.random() * 0.4),
        y: Math.random() * height * 0.45,
        vx: (fromLeft ? 1 : -1) * (2.4 + Math.random() * 2),
        vy: 1.6 + Math.random() * 1.4,
        life: 1,
        len: 90 + Math.random() * 90,
      });
    };

    const render = (time) => {
      const dt = Math.min((time - last) / 1000, 0.05);
      last = time;
      ctx.clearRect(0, 0, width, height);

      stars.forEach((star) => {
        const twinkle = star.base + Math.sin(time * star.speed + star.phase) * star.amp;
        const alpha = Math.max(0.04, Math.min(0.95, twinkle));
        const color =
          star.tint > 0.82 ? "167, 139, 250" : star.tint > 0.64 ? "125, 211, 252" : "226, 232, 240";
        ctx.beginPath();
        ctx.fillStyle = `rgba(${color}, ${alpha})`;
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      });

      spawnTimer += dt;
      if (spawnTimer > 7 + Math.random() * 5) {
        spawnTimer = 0;
        spawn();
      }

      shooting = shooting.filter((shot) => shot.life > 0);
      shooting.forEach((shot) => {
        const speed = Math.hypot(shot.vx, shot.vy);
        const tailX = shot.x - (shot.vx / speed) * shot.len;
        const tailY = shot.y - (shot.vy / speed) * shot.len;
        const gradient = ctx.createLinearGradient(shot.x, shot.y, tailX, tailY);
        gradient.addColorStop(0, `rgba(190, 242, 255, ${0.85 * shot.life})`);
        gradient.addColorStop(1, "rgba(167, 139, 250, 0)");
        ctx.beginPath();
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1.2;
        ctx.moveTo(shot.x, shot.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        shot.x += shot.vx;
        shot.y += shot.vy;
        shot.life -= dt * 0.55;
      });

      raf = window.requestAnimationFrame(render);
    };

    const start = () => {
      if (reduceMotion) {
        build();
        drawStatic();
        return;
      }
      if (!raf) {
        last = performance.now();
        raf = window.requestAnimationFrame(render);
      }
    };
    const stop = () => {
      if (raf) window.cancelAnimationFrame(raf);
      raf = null;
    };

    build();
    start();

    let resizeTimer;
    window.addEventListener("resize", () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        build();
        if (reduceMotion) drawStatic();
      }, 160);
    });

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else start();
    });
  }

  /* ------------------------------------------------------------------ *
   * 4. Typewriter
   * ------------------------------------------------------------------ */
  const typewriter = $("#typewriter");
  if (typewriter) {
    const roles = [
      "Full-Stack Developer",
      "Data Science & ML Enthusiast",
      "React Developer",
      "Problem Solver",
    ];
    if (reduceMotion) {
      typewriter.textContent = roles[0];
    } else {
      let roleIndex = 0;
      let charIndex = roles[0].length;
      let deleting = false;

      const tick = () => {
        const role = roles[roleIndex];
        if (!deleting) {
          charIndex += 1;
          if (charIndex >= role.length) {
            charIndex = role.length;
            deleting = true;
            typewriter.textContent = role;
            window.setTimeout(tick, 1900);
            return;
          }
        } else {
          charIndex -= 1;
          if (charIndex <= 0) {
            charIndex = 0;
            deleting = false;
            roleIndex = (roleIndex + 1) % roles.length;
            typewriter.textContent = "";
            window.setTimeout(tick, 320);
            return;
          }
        }
        typewriter.textContent = role.slice(0, charIndex);
        window.setTimeout(tick, deleting ? 34 : 52 + Math.random() * 45);
      };

      typewriter.textContent = "";
      window.setTimeout(tick, 900);
    }
  }

  /* ------------------------------------------------------------------ *
   * 5. Scroll UI: progress, header, top button
   * ------------------------------------------------------------------ */
  const header = $("#siteHeader");
  const progressBar = $("#scrollBar");
  const toTop = $("#toTop");
  let scrollQueued = false;

  const onScroll = () => {
    const y = window.scrollY || window.pageYOffset;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar) progressBar.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
    if (header) header.classList.toggle("is-scrolled", y > 20);
    if (toTop) toTop.classList.toggle("is-visible", y > 720);
    scrollQueued = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!scrollQueued) {
        scrollQueued = true;
        window.requestAnimationFrame(onScroll);
      }
    },
    { passive: true }
  );
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* ------------------------------------------------------------------ *
   * 6. Mobile menu
   * ------------------------------------------------------------------ */
  const menuBtn = $("#menuBtn");
  const mobileMenu = $("#mobileMenu");

  const closeMenu = () => {
    if (!menuBtn || !mobileMenu) return;
    menuBtn.classList.remove("is-open");
    menuBtn.setAttribute("aria-expanded", "false");
    menuBtn.setAttribute("aria-label", "Open menu");
    mobileMenu.classList.remove("is-open");
    mobileMenu.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-locked");
  };

  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", () => {
      const isOpen = menuBtn.classList.toggle("is-open");
      menuBtn.setAttribute("aria-expanded", String(isOpen));
      menuBtn.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
      mobileMenu.classList.toggle("is-open", isOpen);
      mobileMenu.setAttribute("aria-hidden", String(!isOpen));
      document.body.classList.toggle("is-locked", isOpen);
    });

    $$("a", mobileMenu).forEach((link) => link.addEventListener("click", closeMenu));

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 960) closeMenu();
    });
  }

  /* ------------------------------------------------------------------ *
   * 7. Active navigation
   * ------------------------------------------------------------------ */
  const navLinks = $$("[data-nav]");
  const sections = ["about", "work", "experience", "skills", "credentials"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if (navLinks.length && "IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((link) => {
            link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`);
          });
        });
      },
      { rootMargin: "-42% 0px -52% 0px", threshold: 0 }
    );
    sections.forEach((section) => navObserver.observe(section));
  }

  /* ------------------------------------------------------------------ *
   * 8. Reveal on scroll
   * ------------------------------------------------------------------ */
  const revealItems = $$("[data-reveal]");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -6% 0px" }
    );
    revealItems.forEach((item) => revealObserver.observe(item));

    // Safety net: reveal anything that has already entered (or passed above)
    // the viewport, even during very fast jumps or smooth-scroll anchoring.
    let revealQueued = false;
    const catchUpReveals = () => {
      const limit = window.innerHeight * 0.94;
      $$("[data-reveal]:not(.in)").forEach((item) => {
        if (item.getBoundingClientRect().top < limit) item.classList.add("in");
      });
      revealQueued = false;
    };
    window.addEventListener(
      "scroll",
      () => {
        if (revealQueued) return;
        revealQueued = true;
        window.requestAnimationFrame(catchUpReveals);
      },
      { passive: true }
    );
    window.addEventListener("load", catchUpReveals);
  } else {
    revealItems.forEach((item) => item.classList.add("in"));
  }

  /* ------------------------------------------------------------------ *
   * 9. Counters
   * ------------------------------------------------------------------ */
  const counters = $$("[data-count]");

  const animateCounter = (el) => {
    if (el.dataset.done) return;
    el.dataset.done = "true";
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    if (Number.isNaN(target)) return;

    if (reduceMotion) {
      el.textContent = target.toFixed(decimals);
      return;
    }

    const duration = 1500;
    const start = performance.now();
    const frame = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = (target * eased).toFixed(decimals);
      if (t < 1) window.requestAnimationFrame(frame);
      else el.textContent = target.toFixed(decimals);
    };
    window.requestAnimationFrame(frame);
  };

  if (counters.length) {
    if ("IntersectionObserver" in window) {
      const countObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            animateCounter(entry.target);
            observer.unobserve(entry.target);
          });
        },
        { threshold: 0.5 }
      );
      counters.forEach((counter) => countObserver.observe(counter));
    } else {
      counters.forEach(animateCounter);
    }
  }

  /* ------------------------------------------------------------------ *
   * 10. Tilt cards
   * ------------------------------------------------------------------ */
  if (finePointer && !reduceMotion) {
    $$("[data-tilt]").forEach((card) => {
      const max = parseFloat(card.dataset.tiltMax || "6");
      card.addEventListener("pointermove", (event) => {
        if (event.pointerType === "touch") return;
        const rect = card.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width;
        const py = (event.clientY - rect.top) / rect.height;
        const rx = (0.5 - py) * max;
        const ry = (px - 0.5) * max;
        card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        card.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
        card.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
      });
      card.addEventListener("pointerleave", () => {
        card.style.transform = "";
      });
    });
  }

  /* ------------------------------------------------------------------ *
   * 11. Project carousels
   * ------------------------------------------------------------------ */
  $$("[data-carousel]").forEach((root) => {
    const track = $(".shot__track", root);
    if (!track) return;
    const slides = $$("img", track);
    const prev = $(".shot__nav--prev", root);
    const next = $(".shot__nav--next", root);
    const dotsWrap = $(".shot__dots-nav", root);
    const count = slides.length;

    root.dataset.slides = String(count);
    if (count < 2) {
      if (prev) prev.hidden = true;
      if (next) next.hidden = true;
      return;
    }

    let index = 0;

    if (dotsWrap) {
      slides.forEach((_, i) => {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.className = "shot__dot";
        dot.setAttribute("aria-label", `Go to screenshot ${i + 1} of ${count}`);
        dot.addEventListener("click", () => go(i));
        dotsWrap.appendChild(dot);
      });
    }

    const dots = dotsWrap ? $$(".shot__dot", dotsWrap) : [];

    function go(nextIndex) {
      index = (nextIndex + count) % count;
      track.style.transform = `translateX(-${index * 100}%)`;
      dots.forEach((dot, i) => {
        dot.classList.toggle("is-active", i === index);
        dot.setAttribute("aria-current", i === index ? "true" : "false");
      });
      slides.forEach((img, i) => img.setAttribute("aria-hidden", i === index ? "false" : "true"));
    }

    if (prev) prev.addEventListener("click", () => go(index - 1));
    if (next) next.addEventListener("click", () => go(index + 1));

    root.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        go(index + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        go(index - 1);
      }
    });

    let startX = 0;
    let startY = 0;
    let tracking = false;
    root.addEventListener(
      "touchstart",
      (event) => {
        const touch = event.touches[0];
        startX = touch.clientX;
        startY = touch.clientY;
        tracking = true;
      },
      { passive: true }
    );
    root.addEventListener(
      "touchend",
      (event) => {
        if (!tracking) return;
        tracking = false;
        const touch = event.changedTouches[0];
        const dx = touch.clientX - startX;
        const dy = touch.clientY - startY;
        if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          go(dx < 0 ? index + 1 : index - 1);
        }
      },
      { passive: true }
    );

    go(0);
  });

  /* ------------------------------------------------------------------ *
   * 12. Project filters
   * ------------------------------------------------------------------ */
  const filterButtons = $$("[data-filter]");
  const projects = $$(".project");
  let filterTimer = null;

  if (filterButtons.length && projects.length) {
    filterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const filter = button.dataset.filter;
        filterButtons.forEach((btn) => {
          const active = btn === button;
          btn.classList.toggle("is-active", active);
          btn.setAttribute("aria-pressed", String(active));
        });

        window.clearTimeout(filterTimer);
        projects.forEach((project) => project.classList.add("is-filtering"));

        filterTimer = window.setTimeout(() => {
          projects.forEach((project) => {
            const cats = (project.dataset.cats || "").split(/\s+/);
            const show = filter === "all" || cats.includes(filter);
            project.classList.toggle("is-hidden", !show);
            project.classList.remove("is-filtering");
          });
        }, reduceMotion ? 0 : 170);
      });
    });
  }

  /* ------------------------------------------------------------------ *
   * 13. Copy email + toast
   * ------------------------------------------------------------------ */
  const toast = $("#toast");
  let toastTimer = null;

  const showToast = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2600);
  };

  const copyButton = $("#copyEmail");
  if (copyButton) {
    copyButton.addEventListener("click", async () => {
      const email = copyButton.dataset.email || "keshavmishradeoghar2021@gmail.com";
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(email);
          showToast("Email copied to clipboard ✓");
        } else {
          const area = document.createElement("textarea");
          area.value = email;
          area.setAttribute("readonly", "");
          area.style.position = "fixed";
          area.style.opacity = "0";
          document.body.appendChild(area);
          area.select();
          document.execCommand("copy");
          area.remove();
          showToast("Email copied to clipboard ✓");
        }
      } catch (error) {
        window.location.href = `mailto:${email}`;
      }
    });
  }

  /* ------------------------------------------------------------------ *
   * 14. Contact form (mailto)
   * ------------------------------------------------------------------ */
  const form = $("#contactForm");
  if (form) {
    const formError = $("#formError");
    const requiredFields = $$("[required]", form);

    const markInvalid = (field, invalid) => {
      field.classList.toggle("is-invalid", invalid);
      field.setAttribute("aria-invalid", String(invalid));
    };

    requiredFields.forEach((field) => {
      field.addEventListener("input", () => markInvalid(field, false));
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      let invalidField = null;

      requiredFields.forEach((field) => {
        const empty = !field.value.trim();
        const badEmail =
          field.type === "email" && field.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim());
        const invalid = empty || badEmail;
        markInvalid(field, Boolean(invalid));
        if (invalid && !invalidField) invalidField = field;
      });

      if (invalidField) {
        if (formError) {
          formError.textContent =
            invalidField.type === "email"
              ? "Please enter a valid email address."
              : "Please fill in the required fields.";
          formError.hidden = false;
        }
        invalidField.focus();
        return;
      }

      if (formError) formError.hidden = true;
      const data = new FormData(form);
      const name = String(data.get("name") || "").trim();
      const email = String(data.get("email") || "").trim();
      const subject = String(data.get("subject") || "").trim();
      const message = String(data.get("message") || "").trim();
      const mailSubject = subject || `Portfolio enquiry from ${name}`;
      const body = `Hi Keshav,\n\n${message}\n\n— ${name}\n${email}`;
      const mailto = `mailto:keshavmishradeoghar2021@gmail.com?subject=${encodeURIComponent(
        mailSubject
      )}&body=${encodeURIComponent(body)}`;

      showToast("Opening your email app…");
      window.location.href = mailto;
    });
  }

  /* ------------------------------------------------------------------ *
   * 15. Footer year
   * ------------------------------------------------------------------ */
  const year = $("#year");
  if (year) year.textContent = String(new Date().getFullYear());

  /* ------------------------------------------------------------------ *
   * 16. Warm the carousel images after the page settles
   * ------------------------------------------------------------------ */
  window.addEventListener("load", () => {
    window.setTimeout(() => {
      $$("[data-carousel] img").forEach((img) => {
        const src = img.getAttribute("src");
        if (!src) return;
        const preload = new Image();
        preload.src = src;
      });
    }, 1400);
  });
})();
