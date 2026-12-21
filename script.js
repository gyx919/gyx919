(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* =======================================================
     移动端菜单
     ======================================================= */
  var toggle = document.getElementById("navToggle");
  var menu = document.getElementById("mobileMenu");

  function closeMobileMenu() {
    if (!menu.classList.contains("open")) return;
    menu.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  }

  toggle.addEventListener("click", function () {
    var isOpen = menu.classList.toggle("open");
    toggle.setAttribute("aria-expanded", String(isOpen));
  });

  menu.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", closeMobileMenu);
  });

  document.addEventListener("click", function (event) {
    if (!menu.classList.contains("open")) return;
    if (menu.contains(event.target) || toggle.contains(event.target)) return;
    closeMobileMenu();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && menu.classList.contains("open")) {
      closeMobileMenu();
      toggle.focus();
    }
  });

  window.addEventListener("resize", function () {
    if (window.innerWidth > 859) closeMobileMenu();
  });

  /* =======================================================
     滚动进入视口后显示内容
     ======================================================= */
  var reveals = document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("show");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -1% 0px" }
    );

    reveals.forEach(function (element) {
      observer.observe(element);
    });
  } else {
    reveals.forEach(function (element) {
      element.classList.add("show");
    });
  }

  /* =======================================================
     数字滚动
     ======================================================= */
  var counters = document.querySelectorAll("[data-count]");

  if (!reduceMotion) {
    counters.forEach(function (el) {
      el.textContent = "0";
    });
  }

  function animateCount(el) {
    var target = parseFloat(el.getAttribute("data-count")) || 0;
    if (reduceMotion) {
      el.textContent = String(target);
      return;
    }
    var start = null;
    var duration = 1400;

    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min(1, (ts - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
  }

  if ("IntersectionObserver" in window) {
    var countObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCount(entry.target);
            countObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.6 }
    );

    counters.forEach(function (el) {
      countObserver.observe(el);
    });
  } else {
    counters.forEach(function (el) {
      el.textContent = el.getAttribute("data-count");
    });
  }

  /* =======================================================
     首屏打字机
     ======================================================= */
  var typedEl = document.getElementById("typed");
  var phrases = ["网络攻防实战", "Web 漏洞分析", "等级保护测评", "安全运营实践"];

  if (typedEl) {
    if (reduceMotion) {
      typedEl.textContent = phrases[0];
    } else {
      var phraseIdx = 0;
      var charIdx = 0;
      var deleting = false;

      (function typeLoop() {
        var word = phrases[phraseIdx];
        if (!deleting) {
          charIdx++;
          typedEl.textContent = word.slice(0, charIdx);
          if (charIdx >= word.length) {
            deleting = true;
            setTimeout(typeLoop, 1500);
            return;
          }
          setTimeout(typeLoop, 95);
        } else {
          charIdx--;
          typedEl.textContent = word.slice(0, charIdx);
          if (charIdx <= 0) {
            deleting = false;
            phraseIdx = (phraseIdx + 1) % phrases.length;
            setTimeout(typeLoop, 320);
            return;
          }
          setTimeout(typeLoop, 45);
        }
      })();
    }
  }

  /* =======================================================
     导航高亮
     ======================================================= */
  var sectionIds = ["hero", "about", "skills", "stats", "quiz", "contact"];
  var sections = sectionIds.map(function (id) {
    return document.getElementById(id);
  });

  var navLinks = document.querySelectorAll(".nav-links a, .mobile-menu a");
  var railLinks = document.querySelectorAll(".section-rail a");

  function highlightNavigation() {
    var position = window.scrollY + 140;
    var currentId = "hero";

    sections.forEach(function (section) {
      if (section && section.getBoundingClientRect().top + window.scrollY <= position) {
        currentId = section.id;
      }
    });

    navLinks.forEach(function (link) {
      var isCurrent = link.getAttribute("href") === "#" + currentId;
      link.classList.toggle("active", isCurrent);
      if (isCurrent) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });

    railLinks.forEach(function (link) {
      var isCurrent = link.getAttribute("href") === "#" + currentId;
      link.classList.toggle("is-active", isCurrent);
      if (isCurrent) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }

  window.addEventListener("scroll", highlightNavigation, { passive: true });
  highlightNavigation();

  /* =======================================================
     趣味挑战 · 小盾喵的安全密室
     ======================================================= */
  (function initQuiz() {
    var root = document.getElementById("quiz");
    if (!root) return;

    var order = ["cipher", "logic", "log"];
    var QUIZ_STORAGE_KEY = "yh-quiz-progress-v1";
    var restoring = false;
    var gates = {
      cipher: { el: root.querySelector('[data-gate="cipher"]'), solved: false },
      logic: { el: root.querySelector('[data-gate="logic"]'), solved: false },
      log: { el: root.querySelector('[data-gate="log"]'), solved: false }
    };
    var progressNum = document.getElementById("quizProgressNum");
    var progressBar = document.getElementById("quizProgressBar");
    var progressTrack = document.getElementById("quizProgressTrack");
    var win = document.getElementById("quizWin");
    var mascotCard = root.querySelector(".quiz-mascot-card");
    var fragEls = root.querySelectorAll(".frag");

    function setMsg(key, text, type) {
      var el = root.querySelector('[data-msg="' + key + '"]');
      if (!el) return;
      el.textContent = text;
      el.classList.toggle("is-ok", type === "ok");
      el.classList.toggle("is-err", type === "err");
    }

    function shake(gate) {
      if (!gate || reduceMotion) return;
      var el = gate.el;
      el.classList.remove("is-shake");
      void el.offsetWidth;
      el.classList.add("is-shake");
      setTimeout(function () {
        el.classList.remove("is-shake");
      }, 430);
    }

    function updateProgress() {
      var count = order.filter(function (key) {
        return gates[key].solved;
      }).length;

      if (progressNum) progressNum.textContent = String(count);
      if (progressBar) progressBar.style.width = Math.round((count / order.length) * 100) + "%";
      if (progressTrack) progressTrack.setAttribute("aria-valuenow", String(count));

      order.forEach(function (key, idx) {
        if (fragEls[idx]) fragEls[idx].classList.toggle("is-on", gates[key].solved);
      });

      if (count === order.length) {
        if (mascotCard) mascotCard.classList.add("is-complete");
        if (win && !win.classList.contains("show")) {
          win.classList.add("show");
          if (!reduceMotion && !restoring) {
            setTimeout(function () {
              win.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }, 140);
          }
        }
      }
    }

    function saveProgress() {
      try {
        var solved = order.filter(function (key) {
          return gates[key].solved;
        });
        if (solved.length) window.localStorage.setItem(QUIZ_STORAGE_KEY, JSON.stringify(solved));
        else window.localStorage.removeItem(QUIZ_STORAGE_KEY);
      } catch (err) {
        /* 本地存储不可用时保持当前会话进度 */
      }
    }

    function markSolved(key, msg) {
      var gate = gates[key];
      if (!gate || gate.solved) return;
      gate.solved = true;
      gate.el.classList.add("is-solved");
      var state = gate.el.querySelector(".gate-state");
      if (state) state.textContent = "已解锁";
      setMsg(key, msg, "ok");
      saveProgress();
      updateProgress();
    }

    function fail(key, msg) {
      var gate = gates[key];
      if (!gate) return;
      setMsg(key, msg, "err");
      shake(gate);
    }

    /* 第一关：凯撒密码 VDIH → SAFE */
    var cipherInput = document.getElementById("cipherAnswer");
    var cipherBtn = root.querySelector('[data-submit="cipher"]');

    function checkCipher() {
      if (!cipherInput || gates.cipher.solved) return;
      var value = cipherInput.value.trim().toUpperCase().replace(/[^A-Z]/g, "");
      if (!value) {
        fail("cipher", "先写下你的答案再解锁哦～");
        return;
      }
      if (value === "SAFE") {
        cipherInput.disabled = true;
        if (cipherBtn) cipherBtn.disabled = true;
        markSolved("cipher", "解锁成功！获得「观察之钥」。");
      } else if (value === "VDIH") {
        fail("cipher", "这是密文本身～ 要把它每个字母向前推 3 位。");
      } else {
        fail("cipher", "还差一点，再核对一下每个字母的位置。");
      }
    }

    if (cipherInput) {
      cipherInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
          event.preventDefault();
          checkCipher();
        }
      });
      cipherInput.addEventListener("input", function () {
        if (!gates.cipher.solved) setMsg("cipher", "", "");
      });
    }
    if (cipherBtn) cipherBtn.addEventListener("click", checkCipher);

    /* 第二关：真假话逻辑，只有 1 号包带恶意载荷时恰好一句真话 */
    var logicBtns = root.querySelectorAll(".logic-opt");
    logicBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        if (gates.logic.solved) return;
        if (btn.getAttribute("data-answer") === "1") {
          logicBtns.forEach(function (item) {
            item.disabled = true;
            item.classList.remove("is-wrong");
            if (item === btn) item.classList.add("is-right");
          });
          markSolved("logic", "推理正确！获得「逻辑之钥」。");
        } else {
          btn.classList.add("is-wrong");
          fail("logic", "这个假设下不止一句真话，再逐一代入试试。");
          setTimeout(function () {
            btn.classList.remove("is-wrong");
          }, 900);
        }
      });
    });

    /* 第三关：日志追踪，可疑 IP 10.6.6.9 共触发 5 条 404 */
    var logInput = document.getElementById("logAnswer");
    var logBtn = root.querySelector('[data-submit="log"]');

    function normalizeNumber(value) {
      var half = value.replace(/[０-９]/g, function (ch) {
        return String.fromCharCode(ch.charCodeAt(0) - 0xFEE0);
      }).trim();
      if (half === "五") return "5";
      return half.replace(/\D/g, "");
    }

    function checkLog() {
      if (!logInput || gates.log.solved) return;
      var raw = logInput.value.trim();
      if (!raw) {
        fail("log", "先观察日志，再把数字填进来～");
        return;
      }
      var value = normalizeNumber(raw);
      if (value === "5") {
        logInput.disabled = true;
        if (logBtn) logBtn.disabled = true;
        markSolved("log", "追踪成功！获得「追踪之钥」。");
      } else if (value === "3" || value === "2") {
        fail("log", "差一点！只统计同一个可疑 IP 的 404 记录，别混入其他 IP。");
      } else {
        fail("log", "数字还不对，再逐行核对一下来源 IP 和状态码。");
      }
    }

    if (logInput) {
      logInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
          event.preventDefault();
          checkLog();
        }
      });
      logInput.addEventListener("input", function () {
        if (!gates.log.solved) setMsg("log", "", "");
      });
    }
    if (logBtn) logBtn.addEventListener("click", checkLog);

    /* 提示展开 / 收起 */
    root.querySelectorAll("[data-hint]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-hint");
        var box = root.querySelector('[data-hint-box="' + key + '"]');
        if (!box) return;
        var willShow = box.hasAttribute("hidden");
        if (willShow) box.removeAttribute("hidden");
        else box.setAttribute("hidden", "");
        btn.setAttribute("aria-expanded", String(willShow));
        btn.textContent = willShow ? "收起提示" : "需要一点提示？";
      });
    });

    /* 重置 */
    function resetQuiz() {
      order.forEach(function (key) {
        var gate = gates[key];
        gate.solved = false;
        gate.el.classList.remove("is-solved", "is-shake");
        var state = gate.el.querySelector(".gate-state");
        if (state) state.textContent = "待解锁";
        setMsg(key, "", "");

        var hintBox = root.querySelector('[data-hint-box="' + key + '"]');
        if (hintBox) hintBox.setAttribute("hidden", "");
        var hintBtn = root.querySelector('[data-hint="' + key + '"]');
        if (hintBtn) {
          hintBtn.setAttribute("aria-expanded", "false");
          hintBtn.textContent = "需要一点提示？";
        }
      });

      if (cipherInput) {
        cipherInput.disabled = false;
        cipherInput.value = "";
      }
      if (cipherBtn) cipherBtn.disabled = false;
      if (logInput) {
        logInput.disabled = false;
        logInput.value = "";
      }
      if (logBtn) logBtn.disabled = false;
      logicBtns.forEach(function (btn) {
        btn.disabled = false;
        btn.classList.remove("is-right", "is-wrong");
      });

      if (win) win.classList.remove("show");
      if (mascotCard) mascotCard.classList.remove("is-complete");
      try {
        window.localStorage.removeItem(QUIZ_STORAGE_KEY);
      } catch (err) {
        /* ignore */
      }
      updateProgress();
    }

    function restoreProgress() {
      var saved = [];
      try {
        var raw = window.localStorage.getItem(QUIZ_STORAGE_KEY);
        if (raw) saved = JSON.parse(raw);
      } catch (err) {
        return;
      }
      if (!Array.isArray(saved) || !saved.length) return;

      var has = function (key) {
        return saved.indexOf(key) !== -1;
      };

      restoring = true;
      if (has("cipher")) {
        if (cipherInput) {
          cipherInput.value = "SAFE";
          cipherInput.disabled = true;
        }
        if (cipherBtn) cipherBtn.disabled = true;
      }
      if (has("logic")) {
        logicBtns.forEach(function (btn) {
          btn.disabled = true;
          btn.classList.toggle("is-right", btn.getAttribute("data-answer") === "1");
        });
      }
      if (has("log")) {
        if (logInput) {
          logInput.value = "5";
          logInput.disabled = true;
        }
        if (logBtn) logBtn.disabled = true;
      }

      order.forEach(function (key) {
        if (!has(key)) return;
        var gate = gates[key];
        gate.solved = true;
        gate.el.classList.add("is-solved");
        var state = gate.el.querySelector(".gate-state");
        if (state) state.textContent = "已解锁";
        setMsg(key, "已解锁 · 进度已自动恢复", "ok");
      });

      updateProgress();
      restoring = false;
    }

    root.querySelectorAll("[data-quiz-reset]").forEach(function (btn) {
      btn.addEventListener("click", resetQuiz);
    });

    restoreProgress();
  })();

  /* =======================================================
     回到首页箭头
     ======================================================= */
  var backHome = document.getElementById("backHome");

  function toggleBackHome() {
    var showAfter = Math.max(300, window.innerHeight * 0.45);
    backHome.classList.toggle("show", window.scrollY > showAfter);
  }

  window.addEventListener("scroll", toggleBackHome, { passive: true });
  window.addEventListener("resize", toggleBackHome);

  backHome.addEventListener("click", function (event) {
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  });

  toggleBackHome();

  /* =======================================================
     3D 卡片：柔性跟随 + 触击内陷 + 涟漪
     ======================================================= */
  var tiltCards = Array.prototype.slice.call(document.querySelectorAll("[data-tilt]"));

  if (!reduceMotion && tiltCards.length) {
    var items = tiltCards.map(function (card) {
      return {
        card: card,
        max: parseFloat(card.getAttribute("data-tilt-max")) || 9,
        tx: 0, ty: 0, tz: 0, sc: 1,
        cx: 0, cy: 0, cz: 0, csc: 1,
        hover: false,
        press: false,
        touched: false
      };
    });

    items.forEach(function (it) {
      var card = it.card;

      card.addEventListener("pointermove", function (e) {
        if (e.pointerType === "touch") return;
        var r = card.getBoundingClientRect();
        var px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        var py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));

        it.ty = (px - 0.5) * 2 * it.max;
        it.tx = (0.5 - py) * 2 * it.max;
        it.hover = true;
        it.touched = true;

        card.classList.add("is-hover");
        card.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      });

      card.addEventListener("pointerenter", function (e) {
        if (e.pointerType === "touch") return;
        it.hover = true;
        it.touched = true;
        card.classList.add("is-hover");
      });

      card.addEventListener("pointerleave", function () {
        it.hover = false;
        it.press = false;
        it.tx = 0;
        it.ty = 0;
        card.classList.remove("is-hover", "is-pressed");
      });

      card.addEventListener("pointerdown", function (e) {
        it.press = true;
        it.touched = true;
        card.classList.add("is-pressed");

        var r = card.getBoundingClientRect();
        var rip = document.createElement("span");
        rip.className = "ripple";
        rip.style.setProperty("--cx", (e.clientX - r.left) + "px");
        rip.style.setProperty("--cy", (e.clientY - r.top) + "px");
        card.appendChild(rip);
        setTimeout(function () {
          if (rip.parentNode) rip.parentNode.removeChild(rip);
        }, 800);
      });

      function release() {
        it.press = false;
        card.classList.remove("is-pressed");
      }

      card.addEventListener("pointerup", release);
      card.addEventListener("pointercancel", release);
    });

    var tiltTick = function () {
      items.forEach(function (it) {
        if (!it.touched) return;

        var targetZ = it.hover ? (it.press ? -16 : 26) : 0;
        var targetS = it.press ? 0.975 : 1;

        it.cx += (it.tx - it.cx) * 0.13;
        it.cy += (it.ty - it.cy) * 0.13;
        it.cz += (targetZ - it.cz) * 0.16;
        it.csc += (targetS - it.csc) * 0.18;

        if (!it.hover && Math.abs(it.cx) < 0.05 && Math.abs(it.cy) < 0.05) {
          it.cx = 0; it.cy = 0;
        }
        if (!it.hover && Math.abs(it.cz) < 0.05) it.cz = 0;
        if (Math.abs(it.csc - 1) < 0.0005 && !it.press) it.csc = 1;

        it.card.style.setProperty("--rx", it.cx.toFixed(2) + "deg");
        it.card.style.setProperty("--ry", it.cy.toFixed(2) + "deg");
        it.card.style.setProperty("--tz", it.cz.toFixed(2) + "px");
        it.card.style.setProperty("--sc", it.csc.toFixed(4));

        if (!it.hover && !it.press && it.cx === 0 && it.cy === 0 && it.cz === 0 && it.csc === 1) {
          it.touched = false;
        }
      });
      requestAnimationFrame(tiltTick);
    };

    requestAnimationFrame(tiltTick);
  }

  /* =======================================================
     首屏终端 3D 视差
     ======================================================= */
  var heroVisual = document.getElementById("heroVisual");
  var stage3d = document.getElementById("stage3d");

  if (heroVisual && stage3d && !reduceMotion) {
    var stageTargetX = 0;
    var stageTargetY = 0;
    var stageX = 0;
    var stageY = 0;
    var stageActive = false;

    heroVisual.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      var r = heroVisual.getBoundingClientRect();
      var px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
      var py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      stageTargetY = (px - 0.5) * 16;
      stageTargetX = (0.5 - py) * 11;
      stageActive = true;
    });

    heroVisual.addEventListener("pointerleave", function () {
      stageTargetX = 0;
      stageTargetY = 0;
      stageActive = true;
    });

    var stageTick = function () {
      if (stageActive) {
        stageX += (stageTargetX - stageX) * 0.08;
        stageY += (stageTargetY - stageY) * 0.08;

        if (Math.abs(stageTargetX - stageX) < 0.01 && Math.abs(stageTargetY - stageY) < 0.01 &&
            stageTargetX === 0 && stageTargetY === 0) {
          stageX = 0;
          stageY = 0;
          stageActive = false;
        }

        stage3d.style.setProperty("--srx", stageX.toFixed(2) + "deg");
        stage3d.style.setProperty("--sry", stageY.toFixed(2) + "deg");
      }
      requestAnimationFrame(stageTick);
    };

    requestAnimationFrame(stageTick);
  }

  /* =======================================================
     首屏：天蝎座 3D 白色线条 + 发散粒子
     ======================================================= */
  var scorpioCanvas = document.getElementById("scorpioCanvas");

  if (scorpioCanvas) {
    (function () {
      var sctx = scorpioCanvas.getContext("2d");
      var scDPR = Math.min(window.devicePixelRatio || 1, 2);
      var scW = 0;
      var scH = 0;
      var FOCAL = 4.6;

      var SC_COLORS = [
        [255, 255, 255],  // 纯白
        [226, 244, 255],  // 冰白
        [150, 228, 255],  // 冰蓝
        [176, 158, 255],  // 柔紫
        [255, 126, 224]   // 霓虹粉
      ];
      var SC_MOTE_CI = [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 3, 4];

      function makeGlowSprite(rgb) {
        var spr = document.createElement("canvas");
        spr.width = spr.height = 36;
        var g = spr.getContext("2d");
        var grad = g.createRadialGradient(18, 18, 0, 18, 18, 18);
        grad.addColorStop(0, "rgba(255,255,255,0.96)");
        grad.addColorStop(0.24, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ",0.82)");
        grad.addColorStop(0.6, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ",0.24)");
        grad.addColorStop(1, "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + ",0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, 36, 36);
        return spr;
      }

      var scSprites = SC_COLORS.map(makeGlowSprite);

      var scLines = [];
      var scJoints = [];
      var scRings = [];
      var scStars = [];
      var scMotes = [];
      var scEmitList = [];
      var scEmitTotal = 0;
      var scMoteTotal = 460;

      function scAddLine(pts, width, glow, closed) {
        scLines.push({
          pts: pts,
          w: width || 1.3,
          glow: glow !== false,
          closed: !!closed
        });
      }

      function scAddJoint(x, y, z, r, emit, big) {
        scJoints.push({
          x: x, y: y, z: z || 0,
          r: r || 2.2,
          emit: emit == null ? 1 : emit,
          big: big ? 1 : 0,
          ph: Math.random() * Math.PI * 2
        });
      }

      function scEllipsePts(cx, cy, rx, ry, rot, steps) {
        var out = [];
        var cosR = Math.cos(rot || 0);
        var sinR = Math.sin(rot || 0);
        for (var i = 0; i < steps; i++) {
          var a = (i / steps) * Math.PI * 2;
          var lx = Math.cos(a) * rx;
          var ly = Math.sin(a) * ry;
          out.push([cx + lx * cosR - ly * sinR, cy + lx * sinR + ly * cosR, 0]);
        }
        return out;
      }

      function scQuadPts(x0, y0, x1, y1, x2, y2, steps) {
        var out = [];
        for (var i = 0; i <= steps; i++) {
          var t = i / steps;
          var mt = 1 - t;
          out.push([
            mt * mt * x0 + 2 * mt * t * x1 + t * t * x2,
            mt * mt * y0 + 2 * mt * t * y1 + t * t * y2,
            0
          ]);
        }
        return out;
      }

      function scSmooth(pts, seg) {
        if (pts.length < 3) return pts.slice();
        var out = [];
        for (var i = 0; i < pts.length - 1; i++) {
          var a = pts[Math.max(0, i - 1)];
          var b = pts[i];
          var c = pts[i + 1];
          var d = pts[Math.min(pts.length - 1, i + 2)];
          for (var j = 0; j < seg; j++) {
            var t = j / seg;
            var t2 = t * t;
            var t3 = t2 * t;
            out.push([
              0.5 * (2 * b[0] + (-a[0] + c[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (-a[0] + 3 * b[0] - 3 * c[0] + d[0]) * t3),
              0.5 * (2 * b[1] + (-a[1] + c[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (-a[1] + 3 * b[1] - 3 * c[1] + d[1]) * t3),
              0
            ]);
          }
        }
        out.push([pts[pts.length - 1][0], pts[pts.length - 1][1], 0]);
        return out;
      }

      /* 沿折线生成双侧轮廓线（用于蝎尾与钳臂） */
      function scAddRails(pts, radii, withJoints) {
        var n = pts.length;
        var normals = [];
        for (var i = 0; i < n; i++) {
          var ax = 0;
          var ay = 0;
          if (i > 0) {
            var dx = pts[i][0] - pts[i - 1][0];
            var dy = pts[i][1] - pts[i - 1][1];
            var l = Math.sqrt(dx * dx + dy * dy) || 1;
            ax += -dy / l;
            ay += dx / l;
          }
          if (i < n - 1) {
            var dx2 = pts[i + 1][0] - pts[i][0];
            var dy2 = pts[i + 1][1] - pts[i][1];
            var l2 = Math.sqrt(dx2 * dx2 + dy2 * dy2) || 1;
            ax += -dy2 / l2;
            ay += dy2 / l2;
          }
          var ln = Math.sqrt(ax * ax + ay * ay) || 1;
          normals.push([ax / ln, ay / ln]);
        }

        var left = [];
        var right = [];
        for (var i2 = 0; i2 < n; i2++) {
          var nx = normals[i2][0] * radii[i2];
          var ny = normals[i2][1] * radii[i2];
          left.push([pts[i2][0] + nx, pts[i2][1] + ny, 0]);
          right.push([pts[i2][0] - nx, pts[i2][1] - ny, 0]);
        }
        scAddLine(left, 1.35, true, false);
        scAddLine(right, 1.35, true, false);

        for (var i3 = 0; i3 < n; i3++) {
          scAddLine([left[i3], right[i3]], 0.9, false, false);
          if (withJoints) {
            scAddJoint(pts[i3][0], pts[i3][1], 0, 2.1, 1.0, false);
          }
        }
      }

      /* ---------- 构建天蝎座白色线框模型 ---------- */
      (function buildScorpio() {
        // 躯干轮廓
        scAddLine(scEllipsePts(0, -0.06, 0.19, 0.33, 0, 40), 1.5, true, true);

        // 躯干分节弧线
        var segsY = [0.15, 0.05, -0.05, -0.15, -0.25];
        for (var i = 0; i < segsY.length; i++) {
          var y = segsY[i];
          var half = 0.19 * Math.sqrt(Math.max(0, 1 - Math.pow((y + 0.06) / 0.33, 2)));
          scAddLine(scQuadPts(-half, y, 0, y - 0.035, half, y, 10), 1.0, false, false);
        }

        // 头前螯肢
        scAddLine(scQuadPts(-0.012, -0.385, -0.035, -0.45, -0.078, -0.488, 6), 1.2, true, false);
        scAddLine(scQuadPts(0.012, -0.385, 0.035, -0.45, 0.078, -0.488, 6), 1.2, true, false);

        // 躯干节点
        for (var bj = 0; bj < segsY.length; bj++) {
          scAddJoint(0, segsY[bj], 0, bj === 2 ? 2.9 : 2.1, 1.15, bj === 2);
        }
        scAddJoint(0, -0.36, 0, 2.0, 0.8, false);

        // 蝎尾
        var tailPts = [
          [0.00, 0.25],
          [0.02, 0.42],
          [0.02, 0.58],
          [0.08, 0.72],
          [0.20, 0.82],
          [0.34, 0.84],
          [0.46, 0.77],
          [0.54, 0.66],
          [0.57, 0.54],
          [0.55, 0.44]
        ];
        var tailRad = [0.088, 0.088, 0.084, 0.080, 0.076, 0.072, 0.066, 0.058, 0.050, 0.042];
        scAddRails(tailPts, tailRad, true);

        // 毒针囊与针尖
        scAddLine(scEllipsePts(0.495, 0.335, 0.05, 0.064, -0.55, 22), 1.35, true, true);
        scAddLine(scQuadPts(0.50, 0.285, 0.462, 0.25, 0.395, 0.155, 10), 1.45, true, false);
        scAddJoint(0.495, 0.335, 0, 2.7, 2.1, true);
        scAddJoint(0.395, 0.155, 0, 3.0, 4.6, true);

        // 双钳
        for (var side = -1; side <= 1; side += 2) {
          scAddRails(
            [[0.11 * side, -0.35], [0.27 * side, -0.44], [0.39 * side, -0.54]],
            [0.056, 0.05, 0.045],
            true
          );

          // 钳掌轮廓
          scAddLine(scEllipsePts(0.465 * side, -0.66, 0.125, 0.16, side * 0.34, 28), 1.5, true, true);
          scAddJoint(0.465 * side, -0.66, 0, 2.4, 1.7, true);

          // 固定指 / 活动指
          var fingerA = scSmooth([
            [0.415 * side, -0.765],
            [0.385 * side, -0.855],
            [0.375 * side, -0.93],
            [0.395 * side, -1.0]
          ], 7);
          var fingerB = scSmooth([
            [0.545 * side, -0.755],
            [0.585 * side, -0.85],
            [0.57 * side, -0.925],
            [0.52 * side, -0.982]
          ], 7);
          scAddLine(fingerA, 1.45, true, false);
          scAddLine(fingerB, 1.45, true, false);

          scAddJoint(0.415 * side, -0.765, 0, 2.0, 1.2, false);
          scAddJoint(0.545 * side, -0.755, 0, 2.0, 1.2, false);
          scAddJoint(0.395 * side, -1.0, 0, 2.4, 2.7, true);
          scAddJoint(0.52 * side, -0.982, 0, 2.4, 2.7, true);
        }

        // 四对步足
        var legY = [-0.26, -0.14, -0.02, 0.10];
        for (var li = 0; li < 4; li++) {
          for (var ls = -1; ls <= 1; ls += 2) {
            var y0 = legY[li];
            var spread = 1 + li * 0.03;
            var legRaw = [
              [0.15 * ls, y0],
              [0.34 * ls * spread, y0 + 0.045],
              [0.50 * ls * spread, y0 - 0.03],
              [0.60 * ls * spread, y0 - 0.15]
            ];
            scAddLine(scSmooth(legRaw, 6), 1.25, true, false);
            scAddJoint(legRaw[0][0], legRaw[0][1], 0, 1.8, 0.7, false);
            scAddJoint(legRaw[1][0], legRaw[1][1], 0, 2.0, 1.0, false);
            scAddJoint(legRaw[2][0], legRaw[2][1], 0, 1.9, 1.0, false);
            scAddJoint(legRaw[3][0], legRaw[3][1], 0, 2.1, 1.7, false);
          }
        }
      })();

      /* ---------- 轨道环 ---------- */
      function makeRing(radius, tiltX, tiltZ, segments) {
        var pts = [];
        var cxr = Math.cos(tiltX);
        var sxr = Math.sin(tiltX);
        var czr = Math.cos(tiltZ);
        var szr = Math.sin(tiltZ);
        for (var i = 0; i < segments; i++) {
          var a = (i / segments) * Math.PI * 2;
          var x0 = Math.cos(a) * radius;
          var y0 = 0;
          var z0 = Math.sin(a) * radius;
          var y1 = y0 * cxr - z0 * sxr;
          var z1 = y0 * sxr + z0 * cxr;
          var x2 = x0 * czr - y1 * szr;
          var y2 = x0 * szr + y1 * czr;
          pts.push([x2, y2, z1]);
        }
        return pts;
      }

      scRings = [
        { pts: makeRing(0.90, 0.42, 0.16, 72), color: "230,246,255", a: 0.20 },
        { pts: makeRing(0.78, -0.58, -0.30, 64), color: "150,228,255", a: 0.17 },
        { pts: makeRing(1.00, 0.10, 0.72, 80), color: "176,158,255", a: 0.14 }
      ];

      /* ---------- 背景星尘 ---------- */
      for (var si = 0; si < 78; si++) {
        scStars.push({
          x: Math.random(),
          y: Math.random(),
          r: 0.65 + Math.random() * 1.65,
          ci: [0, 0, 0, 1, 2, 3][(Math.random() * 6) | 0],
          ph: Math.random() * Math.PI * 2,
          tw: 0.5 + Math.random() * 1.4,
          depth: 0.4 + Math.random() * 0.8
        });
      }

      /* ---------- 关节发散粒子 ---------- */
      scEmitTotal = 0;
      for (var ji = 0; ji < scJoints.length; ji++) {
        scEmitTotal += scJoints[ji].emit;
        scEmitList.push({ joint: scJoints[ji], cum: scEmitTotal });
      }

      function scSpawnMote(m, initial) {
        var pick = Math.random() * scEmitTotal;
        var j = scEmitList[scEmitList.length - 1].joint;
        for (var k = 0; k < scEmitList.length; k++) {
          if (pick <= scEmitList[k].cum) {
            j = scEmitList[k].joint;
            break;
          }
        }
        var u = Math.random() * 2 - 1;
        var th = Math.random() * Math.PI * 2;
        var s = Math.sqrt(1 - u * u);

        m.jx = j.x;
        m.jy = j.y;
        m.jz = j.z;
        m.dx = Math.cos(th) * s;
        m.dy = Math.sin(th) * s;
        m.dz = u * 0.8;
        m.dist = 0.012 + Math.random() * 0.05;
        m.speed = 0.12 + Math.random() * 0.38;
        m.life = initial ? Math.random() : 1;
        m.decay = 0.32 + Math.random() * 0.56;
        m.size = 1.9 + Math.random() * 3.3;
        if (Math.random() < 0.1) m.size += 2.8;
        m.ci = SC_MOTE_CI[(Math.random() * SC_MOTE_CI.length) | 0];
        m.tw = 0.8 + Math.random() * 2.4;
        m.ph = Math.random() * Math.PI * 2;
      }

      for (var mi = 0; mi < scMoteTotal; mi++) {
        var mote = {};
        scSpawnMote(mote, true);
        scMotes.push(mote);
      }

      function updateMotes(dt) {
        for (var i = 0; i < scMotes.length; i++) {
          var m = scMotes[i];
          m.dist += m.speed * dt * (0.85 + m.life * 0.45);
          m.life -= m.decay * dt;
          if (m.life <= 0) {
            scSpawnMote(m, false);
          }
        }
      }

      /* ---------- 尺寸 ---------- */
      function resizeScorpio() {
        var rect = scorpioCanvas.getBoundingClientRect();
        var nextW = Math.max(1, rect.width);
        var nextH = Math.max(1, rect.height);
        if (Math.abs(nextW - scW) < 0.5 && Math.abs(nextH - scH) < 0.5 && scorpioCanvas.width > 1) return false;
        scW = nextW;
        scH = nextH;
        scorpioCanvas.width = Math.max(1, Math.round(scW * scDPR));
        scorpioCanvas.height = Math.max(1, Math.round(scH * scDPR));
        sctx.setTransform(scDPR, 0, 0, scDPR, 0, 0);
        return true;
      }

      var scYawOff = 0;
      var scPitchOff = 0;
      var scTargetYaw = 0;
      var scTargetPitch = 0;

      if (heroVisual && !reduceMotion) {
        heroVisual.addEventListener("pointermove", function (e) {
          if (e.pointerType === "touch") return;
          var r = heroVisual.getBoundingClientRect();
          var px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
          var py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
          scTargetYaw = (px - 0.5) * 0.95;
          scTargetPitch = (0.5 - py) * 0.42;
        });

        heroVisual.addEventListener("pointerleave", function () {
          scTargetYaw = 0;
          scTargetPitch = 0;
        });
      }

      /* ---------- 渲染 ---------- */
      var scProjX = [];
      var scProjY = [];
      var scPJ = { x: 0, y: 0, z: 0, p: 1 };

      function drawScorpio(now, dt) {
        var t = now / 1000;
        var cx = scW * 0.5;
        var cy = scH * 0.475;
        var S = Math.min(scW / 2.4, scH / 2.15);
        var scaleW = scW / 470;

        if (!reduceMotion) {
          scYawOff += (scTargetYaw - scYawOff) * 0.075;
          scPitchOff += (scTargetPitch - scPitchOff) * 0.075;
        }

        var yaw = -0.16 + Math.sin(t * 0.34) * 0.34 + scYawOff;
        var pitch = 0.07 + Math.sin(t * 0.22) * 0.05 + scPitchOff;
        var cyaw = Math.cos(yaw);
        var syaw = Math.sin(yaw);
        var cpit = Math.cos(pitch);
        var spit = Math.sin(pitch);

        function project(x, y, z) {
          var x1 = x * cyaw + z * syaw;
          var z1 = -x * syaw + z * cyaw;
          var y1 = y * cpit - z1 * spit;
          var z2 = y * spit + z1 * cpit;
          var persp = FOCAL / (FOCAL + z2);
          scPJ.x = cx + x1 * S * persp;
          scPJ.y = cy - y1 * S * persp;
          scPJ.z = z2;
          scPJ.p = persp;
          return scPJ;
        }

        if (dt && !reduceMotion) updateMotes(dt);

        sctx.clearRect(0, 0, scW, scH);
        sctx.globalCompositeOperation = "lighter";

        /* 冷白光晕 */
        var auraSize = S * 2.5;
        sctx.globalAlpha = 0.12;
        sctx.drawImage(scSprites[2], cx - auraSize, cy - auraSize, auraSize * 2, auraSize * 2);
        var auraSize2 = S * 1.7;
        sctx.globalAlpha = 0.08;
        sctx.drawImage(scSprites[0], cx - auraSize2, cy - auraSize2, auraSize2 * 2, auraSize2 * 2);

        /* 背景星尘 */
        for (var si2 = 0; si2 < scStars.length; si2++) {
          var st = scStars[si2];
          var sx = st.x * scW + scYawOff * 26 * st.depth;
          var sy = st.y * scH + scPitchOff * 18 * st.depth;
          var sa = (0.26 + 0.42 * Math.abs(Math.sin(t * st.tw + st.ph))) * (0.5 + st.depth * 0.4);
          var ssize = st.r * scaleW * 2.0;
          sctx.globalAlpha = sa;
          sctx.drawImage(scSprites[st.ci], sx - ssize, sy - ssize, ssize * 2, ssize * 2);
        }

        /* 轨道环（虚线） */
        sctx.setLineDash([2, 7]);
        sctx.lineDashOffset = -t * 9;
        for (var ri = 0; ri < scRings.length; ri++) {
          var ring = scRings[ri];
          var pts = ring.pts;
          sctx.beginPath();
          for (var pi = 0; pi < pts.length; pi++) {
            var p3 = pts[pi];
            var pj = project(p3[0], p3[1], p3[2]);
            if (pi === 0) sctx.moveTo(pj.x, pj.y);
            else sctx.lineTo(pj.x, pj.y);
          }
          sctx.closePath();
          sctx.lineWidth = 0.9 * scaleW;
          sctx.strokeStyle = "rgba(" + ring.color + "," + ring.a + ")";
          sctx.stroke();
        }
        sctx.setLineDash([]);

        /* 轨道卫星光点 */
        var ring0 = scRings[0].pts;
        var satIdx = ((Math.floor((t * 0.16 % 1) * ring0.length)) + ring0.length) % ring0.length;
        var sat = ring0[satIdx];
        var satP = project(sat[0], sat[1], sat[2]);
        var satSize = 6 * satP.p * scaleW;
        sctx.globalAlpha = 0.92;
        sctx.drawImage(scSprites[0], satP.x - satSize, satP.y - satSize, satSize * 2, satSize * 2);

        /* 关节发散粒子 */
        for (var mIdx = 0; mIdx < scMotes.length; mIdx++) {
          var m = scMotes[mIdx];
          var mp = project(
            m.jx + m.dx * m.dist,
            m.jy + m.dy * m.dist,
            m.jz + m.dz * m.dist
          );
          var mdepth = 0.68 - mp.z * 0.48;
          if (mdepth < 0.24) mdepth = 0.24;
          if (mdepth > 1) mdepth = 1;
          var mtw = 0.68 + 0.32 * Math.sin(t * m.tw + m.ph);
          var msize = m.size * mp.p * (0.62 + mdepth * 0.55) * scaleW;
          if (msize < 0.4) continue;
          sctx.globalAlpha = Math.min(1, mdepth * (0.34 + m.life * 0.86) * mtw);
          sctx.drawImage(scSprites[m.ci], mp.x - msize, mp.y - msize, msize * 2, msize * 2);
        }

        /* 白色线条：外层柔光 + 内层白线 */
        sctx.lineCap = "round";
        sctx.lineJoin = "round";
        for (var li2 = 0; li2 < scLines.length; li2++) {
          var ln = scLines[li2];
          var lp = ln.pts;
          var count = lp.length;
          var zSum = 0;
          for (var q = 0; q < count; q++) {
            var pr = project(lp[q][0], lp[q][1], lp[q][2]);
            scProjX[q] = pr.x;
            scProjY[q] = pr.y;
            zSum += pr.z;
          }
          var lz = zSum / count;
          var ldepth = 0.62 - lz * 0.5;
          if (ldepth < 0.3) ldepth = 0.3;
          if (ldepth > 1) ldepth = 1;

          if (ln.glow) {
            sctx.beginPath();
            for (var g = 0; g < count; g++) {
              if (g === 0) sctx.moveTo(scProjX[g], scProjY[g]);
              else sctx.lineTo(scProjX[g], scProjY[g]);
            }
            if (ln.closed) sctx.closePath();
            sctx.lineWidth = (ln.w * 3.2 + 2.4) * scaleW;
            sctx.strokeStyle = "rgba(150,225,255," + (ldepth * 0.15).toFixed(3) + ")";
            sctx.stroke();
          }

          sctx.beginPath();
          for (var c2 = 0; c2 < count; c2++) {
            if (c2 === 0) sctx.moveTo(scProjX[c2], scProjY[c2]);
            else sctx.lineTo(scProjX[c2], scProjY[c2]);
          }
          if (ln.closed) sctx.closePath();
          sctx.lineWidth = ln.w * scaleW;
          sctx.strokeStyle = "rgba(255,255,255," + (0.48 + ldepth * 0.48).toFixed(3) + ")";
          sctx.stroke();
        }

        /* 关节亮星 + 十字星芒 */
        for (var ni = 0; ni < scJoints.length; ni++) {
          var nd = scJoints[ni];
          var np = project(nd.x, nd.y, nd.z);
          var ndepth = 0.68 - np.z * 0.45;
          if (ndepth < 0.25) ndepth = 0.25;
          if (ndepth > 1) ndepth = 1;
          var pulse = 0.82 + 0.18 * Math.sin(t * 2.2 + nd.ph);
          var nsize = (nd.big ? 7.4 : 3.4) * np.p * (0.72 + ndepth * 0.48) * scaleW * pulse;

          sctx.globalAlpha = Math.min(1, ndepth * 1.05);
          sctx.drawImage(scSprites[0], np.x - nsize, np.y - nsize, nsize * 2, nsize * 2);

          if (nd.big) {
            sctx.beginPath();
            sctx.moveTo(np.x - nsize * 2.5, np.y);
            sctx.lineTo(np.x + nsize * 2.5, np.y);
            sctx.moveTo(np.x, np.y - nsize * 2.5);
            sctx.lineTo(np.x, np.y + nsize * 2.5);
            sctx.lineWidth = 0.85 * scaleW;
            sctx.strokeStyle = "rgba(255,255,255," + (ndepth * 0.62).toFixed(3) + ")";
            sctx.stroke();
          }
        }

        sctx.globalAlpha = 1;
        sctx.globalCompositeOperation = "source-over";
      }

      /* 预热粒子，使初始分布自然发散 */
      for (var warm = 0; warm < 90; warm++) updateMotes(1 / 30);

      resizeScorpio();
      var scResizeTimer = null;
      window.addEventListener("resize", function () {
        if (scResizeTimer) clearTimeout(scResizeTimer);
        scResizeTimer = setTimeout(function () {
          scResizeTimer = null;
          if (resizeScorpio() && reduceMotion) drawScorpio(0, 0);
        }, 120);
      });

      if (reduceMotion) {
        drawScorpio(0, 0);
      } else {
        var scVisible = true;
        if ("IntersectionObserver" in window) {
          var scObserver = new IntersectionObserver(
            function (entries) {
              entries.forEach(function (entry) {
                scVisible = entry.isIntersecting;
              });
            },
            { threshold: 0.02 }
          );
          scObserver.observe(scorpioCanvas);
        }

        var scLast = 0;
        var scClock = 0;
        var scLoop = function (now) {
          requestAnimationFrame(scLoop);
          if (!scVisible) return;
          var dtMs = scLast ? Math.min(48, now - scLast) : 16.667;
          scLast = now;
          scClock += dtMs;
          drawScorpio(scClock, dtMs / 1000);
        };
        requestAnimationFrame(scLoop);
      }
    })();
  }

  /* =======================================================
     3D 流体粒子背景 · 清透高级版
     ======================================================= */
  (function initFluidBackground() {
    var canvas = document.getElementById("fluidCanvas");
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;

    var W = 0;
    var H = 0;
    var DPR = 1;
    var RX = 1;
    var RY = 1;
    var cx = 0;
    var cy = 0;
    var TAU = Math.PI * 2;
    var t = 0;
    var lastTime = performance.now();
    var particles = [];
    var blooms = [];
    var streams = [];
    var mouse = { px: 0, py: 0, x: 0, y: 0, active: false, strength: 0 };

    /* 克制的冷色星空盘：冰白、冰青、湖蓝、钢蓝、少量靛紫 */
    var PALETTE = [
      { hue: 194, sat: 96, light: 92 },
      { hue: 184, sat: 82, light: 86 },
      { hue: 208, sat: 90, light: 90 },
      { hue: 224, sat: 74, light: 88 },
      { hue: 250, sat: 68, light: 88 }
    ];
    var HUE_PICK = [0, 0, 1, 1, 2, 2, 3, 4];
    var sprites = [];
    var glintSprites = [];
    var bloomSprites = [];

    function rand(a, b) {
      return a + Math.random() * (b - a);
    }

    /* 清透粒子：紧实的高亮核心 + 很窄的一圈光晕，避免糊成光斑 */
    function buildSprite(pal) {
      var size = 64;
      var c = document.createElement("canvas");
      c.width = c.height = size;
      var g = c.getContext("2d");
      var r = size / 2;
      var grd = g.createRadialGradient(r, r, 0, r, r, r);
      grd.addColorStop(0, "rgba(255,255,255,1)");
      grd.addColorStop(0.13, "hsla(" + pal.hue + ", " + pal.sat + "%, 92%, 0.98)");
      grd.addColorStop(0.24, "hsla(" + pal.hue + ", " + pal.sat + "%, 72%, 0.52)");
      grd.addColorStop(0.42, "hsla(" + pal.hue + ", " + pal.sat + "%, 62%, 0.11)");
      grd.addColorStop(1, "hsla(" + pal.hue + ", " + pal.sat + "%, 58%, 0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, size, size);
      return c;
    }

    /* 十字星芒：只给少量前景主星，作为清晰度与精致感的点睛 */
    function buildGlint(pal) {
      var size = 96;
      var c = document.createElement("canvas");
      c.width = c.height = size;
      var g = c.getContext("2d");
      var m = size / 2;

      function ray(horizontal) {
        var grad = horizontal
          ? g.createLinearGradient(4, 0, size - 4, 0)
          : g.createLinearGradient(0, 4, 0, size - 4);
        grad.addColorStop(0, "hsla(" + pal.hue + ", " + pal.sat + "%, 84%, 0)");
        grad.addColorStop(0.36, "hsla(" + pal.hue + ", " + pal.sat + "%, 88%, 0.26)");
        grad.addColorStop(0.5, "rgba(255,255,255,0.96)");
        grad.addColorStop(0.64, "hsla(" + pal.hue + ", " + pal.sat + "%, 88%, 0.26)");
        grad.addColorStop(1, "hsla(" + pal.hue + ", " + pal.sat + "%, 84%, 0)");
        g.fillStyle = grad;
        if (horizontal) g.fillRect(4, m - 0.8, size - 8, 1.6);
        else g.fillRect(m - 0.8, 4, 1.6, size - 8);
      }

      ray(true);
      ray(false);

      var core = g.createRadialGradient(m, m, 0, m, m, m * 0.42);
      core.addColorStop(0, "rgba(255,255,255,1)");
      core.addColorStop(0.16, "hsla(" + pal.hue + ", " + pal.sat + "%, 92%, 0.95)");
      core.addColorStop(0.36, "hsla(" + pal.hue + ", " + pal.sat + "%, 74%, 0.2)");
      core.addColorStop(1, "hsla(" + pal.hue + ", " + pal.sat + "%, 66%, 0)");
      g.fillStyle = core;
      g.fillRect(0, 0, size, size);
      return c;
    }

    function buildBloom(hue) {
      var size = 128;
      var c = document.createElement("canvas");
      c.width = c.height = size;
      var g = c.getContext("2d");
      var r = size / 2;
      var grd = g.createRadialGradient(r, r, 0, r, r, r);
      grd.addColorStop(0, "hsla(" + hue + ", 68%, 58%, 0.34)");
      grd.addColorStop(0.45, "hsla(" + hue + ", 68%, 54%, 0.13)");
      grd.addColorStop(1, "hsla(" + hue + ", 68%, 50%, 0)");
      g.fillStyle = grd;
      g.fillRect(0, 0, size, size);
      return c;
    }

    for (var hi = 0; hi < PALETTE.length; hi++) {
      sprites.push(buildSprite(PALETTE[hi]));
      glintSprites.push(buildGlint(PALETTE[hi]));
    }
    var bloomHues = [194, 212, 240];
    for (var bh = 0; bh < bloomHues.length; bh++) bloomSprites.push(buildBloom(bloomHues[bh]));

    /* 流函数势场：速度场 = 势函数的旋度，无散度，粒子沿流线顺滑流动 */
    function potential(x, y, time) {
      var p = 0;
      p += 0.52 * Math.sin(x * 1.55 + time * 0.34) * Math.cos(y * 1.32 - time * 0.27);
      p += 0.36 * Math.sin((x * 1.15 - y * 1.45) + time * 0.4);
      p += 0.26 * Math.cos((x + y) * 1.85 - time * 0.31);

      var c1x = Math.sin(time * 0.22) * 0.62;
      var c1y = Math.cos(time * 0.18 + 0.6) * 0.5;
      var dx1 = x - c1x;
      var dy1 = y - c1y;
      p += 0.7 * Math.exp(-(dx1 * dx1 + dy1 * dy1) * 2.1);

      var c2x = Math.cos(time * 0.16 + 1.7) * 0.78;
      var c2y = Math.sin(time * 0.24 + 0.3) * 0.58;
      var dx2 = x - c2x;
      var dy2 = y - c2y;
      p -= 0.55 * Math.exp(-(dx2 * dx2 + dy2 * dy2) * 2.6);

      if (mouse.strength > 0.01) {
        var dmx = x - mouse.x;
        var dmy = y - mouse.y;
        p -= 0.7 * mouse.strength * Math.exp(-(dmx * dmx + dmy * dmy) * 3.4);
      }
      return p;
    }

    function seedParticle(p) {
      p.x = rand(-1.12, 1.12);
      p.y = rand(-1.12, 1.12);
      p.z = rand(-0.82, 0.82);
      p.phase = rand(0, TAU);
      p.size = rand(0.8, 1.55);
      p.speed = rand(0.8, 1.4);
      p.hue = HUE_PICK[Math.floor(Math.random() * HUE_PICK.length)];
      p.glint = Math.random() < 0.1;
      return p;
    }

    function setup() {
      var nextW = window.innerWidth;
      var nextH = window.innerHeight;
      if (nextW === W && nextH === H && canvas.width > 1) return;
      W = nextW;
      H = nextH;
      DPR = Math.min(window.devicePixelRatio || 1, W < 768 ? 1.5 : 2);
      canvas.width = Math.max(1, Math.floor(W * DPR));
      canvas.height = Math.max(1, Math.floor(H * DPR));
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      RX = Math.max(W * 0.56, 320);
      RY = Math.max(H * 0.62, 300);
      cx = W * 0.5;
      cy = H * 0.47;

      var count = W < 768 ? 130 : 280;
      particles = [];
      for (var i = 0; i < count; i++) particles.push(seedParticle({}));

      blooms = [];
      var bloomCount = W < 768 ? 2 : 4;
      for (var b = 0; b < bloomCount; b++) {
        blooms.push({
          x: rand(-0.8, 0.8),
          y: rand(-0.8, 0.8),
          z: rand(-0.4, 0.4),
          phase: rand(0, TAU),
          speed: rand(0.5, 0.9),
          size: rand(0.8, 1.3),
          hue: b % bloomSprites.length
        });
      }

      streams = [];
      var streamCount = W < 768 ? 3 : 6;
      var streamHues = [190, 204, 220, 244];
      for (var s = 0; s < streamCount; s++) {
        var sx0 = rand(-0.9, 0.9);
        var sy0 = rand(-0.9, 0.9);
        streams.push({
          x: sx0, y: sy0, px: sx0, py: sy0,
          z: rand(-0.55, 0.55),
          phase: rand(0, TAU),
          speed: rand(2.0, 3.2),
          hue: streamHues[s % streamHues.length],
          pal: s % 3
        });
      }

      ctx.fillStyle = "#050812";
      ctx.fillRect(0, 0, W, H);
      if (reduceMotion) drawStatic();
    }

    function drawStatic() {
      ctx.fillStyle = "#050812";
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";

      for (var b = 0; b < blooms.length; b++) {
        var bl = blooms[b];
        var bproj = 1.55 / (1.55 - bl.z);
        var bpx = cx + bl.x * RX * 0.9 * bproj;
        var bpy = cy + bl.y * RY * 0.9 * bproj;
        var bs = (bl.size * 190 + 90) * (W < 768 ? 0.72 : 1) * bproj * 0.55;
        ctx.globalAlpha = 0.07;
        ctx.drawImage(bloomSprites[bl.hue], bpx - bs, bpy - bs, bs * 2, bs * 2);
      }

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var proj = 1.62 / (1.62 - p.z);
        var px = cx + p.x * RX * proj * 0.88;
        var py = cy + p.y * RY * proj * 0.88;
        var rr = Math.sqrt(p.x * p.x + p.y * p.y);
        var edge = Math.max(0, Math.min(1, (1.42 - rr) / 0.34));
        edge = edge * edge * (3 - 2 * edge);
        var depth = 0.42 + (p.z + 0.95) * 0.22;
        if (p.glint) {
          var gs = p.size * (5.0 + proj * 4.8) * (W < 768 ? 0.88 : 1);
          ctx.globalAlpha = Math.min(0.85, edge * depth * 0.8);
          ctx.drawImage(glintSprites[p.hue], px - gs, py - gs, gs * 2, gs * 2);
        } else {
          var size = p.size * (3.7 + proj * 3.2) * (W < 768 ? 0.9 : 1);
          ctx.globalAlpha = Math.min(0.95, edge * depth * 0.95);
          ctx.drawImage(sprites[p.hue], px - size, py - size, size * 2, size * 2);
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }

    function drawFrame(dt) {
      var step = Math.min(2.0, Math.max(0.25, dt));
      t += 0.0068 * step;

      mouse.tx = mouse.active ? (mouse.px - cx) / RX : 0;
      mouse.ty = mouse.active ? (mouse.py - cy) / RY : 0;
      mouse.x += (mouse.tx - mouse.x) * 0.07 * step;
      mouse.y += (mouse.ty - mouse.y) * 0.07 * step;
      mouse.strength += ((mouse.active ? 1 : 0) - mouse.strength) * 0.05 * step;

      /* 更快收尾的残影：保留流动轨迹，但不把星点糊成光斑 */
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "rgba(5, 8, 18, 0.24)";
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";

      /* 极淡的冷色体积雾，只负责空间层次 */
      for (var b = 0; b < blooms.length; b++) {
        var bl = blooms[b];
        var be = 0.02;
        var bu = (potential(bl.x, bl.y + be, t) - potential(bl.x, bl.y - be, t)) / (2 * be);
        var bv = -(potential(bl.x + be, bl.y, t) - potential(bl.x - be, bl.y, t)) / (2 * be);
        bl.x += bu * bl.speed * 0.00055 * step;
        bl.y += bv * bl.speed * 0.00055 * step;

        var bz = Math.max(-0.85, Math.min(0.85, bl.z + Math.sin(t * 1.25 + bl.phase) * 0.14));
        var bproj = 1.55 / (1.55 - bz);
        var bpx = cx + bl.x * RX * 0.9 * bproj + mouse.x * 26 * (0.3 + bz);
        var bpy = cy + bl.y * RY * 0.9 * bproj + mouse.y * 22 * (0.3 + bz);
        var bs = (bl.size * 190 + 90) * (W < 768 ? 0.72 : 1) * bproj * 0.55;
        var bfade = 0.046 + 0.014 * Math.sin(t * 1.2 + bl.phase);
        if (Math.abs(bl.x) < 1.25 && Math.abs(bl.y) < 1.25) {
          ctx.globalAlpha = bfade * Math.min(1, bproj * 0.7);
          ctx.drawImage(bloomSprites[bl.hue], bpx - bs, bpy - bs, bs * 2, bs * 2);
        }
      }

      /* 少量细流线：像长曝光拍到的流体轨迹，低亮度、冷色、细而利落 */
      var sEps = 0.024;
      for (var s = 0; s < streams.length; s++) {
        var st = streams[s];
        st.px = st.x;
        st.py = st.y;
        var su = (potential(st.x, st.y + sEps, t) - potential(st.x, st.y - sEps, t)) / (2 * sEps);
        var sv = -(potential(st.x + sEps, st.y, t) - potential(st.x - sEps, st.y, t)) / (2 * sEps);
        st.x += su * st.speed * 0.004 * step;
        st.y += sv * st.speed * 0.004 * step;

        var sR = Math.sqrt(st.x * st.x + st.y * st.y);
        if (sR > 1.22) {
          st.x = rand(-0.9, 0.9);
          st.y = rand(-0.9, 0.9);
          st.px = st.x;
          st.py = st.y;
          continue;
        }

        var sZ = Math.max(-0.9, Math.min(0.9, st.z + Math.sin(t * 1.4 + st.phase) * 0.18));
        var sProj = 1.62 / (1.62 - sZ);
        var sOx = mouse.x * 14 * (0.4 + sZ);
        var sOy = mouse.y * 11 * (0.4 + sZ);
        var sx1 = cx + st.x * RX * sProj * 0.88 + sOx;
        var sy1 = cy + st.y * RY * sProj * 0.88 + sOy;
        var sx0 = cx + st.px * RX * sProj * 0.88 + sOx;
        var sy0 = cy + st.py * RY * sProj * 0.88 + sOy;
        var sEdge = Math.max(0, Math.min(1, (1.4 - sR) / 0.38));
        sEdge = sEdge * sEdge * (3 - 2 * sEdge);

        var sAlpha = 0.15 * sEdge * (0.6 + sZ * 0.32);
        ctx.strokeStyle = "hsla(" + st.hue + ", 82%, 78%, " + sAlpha.toFixed(3) + ")";
        ctx.lineWidth = (0.65 + (sZ + 0.9) * 0.45) * (W < 768 ? 0.85 : 1);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(sx0, sy0);
        ctx.lineTo(sx1 + (sx1 - sx0) * 0.85, sy1 + (sy1 - sy0) * 0.85);
        ctx.stroke();

        var hs = 5.8 * sProj * (0.85 + sZ * 0.18);
        ctx.globalAlpha = Math.min(0.8, 0.62 * sEdge);
        ctx.drawImage(sprites[st.pal], sx1 - hs, sy1 - hs, hs * 2, hs * 2);
      }

      /* 清晰 3D 粒子 */
      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        var eps = 0.022;
        var u = (potential(p.x, p.y + eps, t) - potential(p.x, p.y - eps, t)) / (2 * eps);
        var v = -(potential(p.x + eps, p.y, t) - potential(p.x - eps, p.y, t)) / (2 * eps);
        p.x += u * p.speed * 0.0039 * step;
        p.y += v * p.speed * 0.0039 * step;

        var r2 = p.x * p.x + p.y * p.y;
        if (r2 > 2.05) {
          seedParticle(p);
          continue;
        }

        var z = Math.max(-0.95, Math.min(0.95, p.z + Math.sin(t * 1.6 + p.phase) * 0.12));
        var proj = 1.62 / (1.62 - z);
        var px = cx + p.x * RX * proj * 0.88 + mouse.x * 14 * (0.4 + z);
        var py = cy + p.y * RY * proj * 0.88 + mouse.y * 11 * (0.4 + z);

        var rr = Math.sqrt(r2);
        var edge = Math.max(0, Math.min(1, (1.42 - rr) / 0.34));
        edge = edge * edge * (3 - 2 * edge);
        var depth = 0.42 + (z + 0.95) * 0.22;
        var tw = 0.72 + 0.28 * Math.sin(t * 1.45 + p.phase);
        if (edge <= 0.004) continue;

        if (p.glint) {
          var glintTw = 0.58 + 0.42 * Math.sin(t * 1.15 + p.phase * 2.0);
          var gs = p.size * (5.0 + proj * 4.8) * (W < 768 ? 0.88 : 1);
          var gAlpha = edge * depth * (0.42 + 0.46 * glintTw);
          if (gAlpha <= 0.008) continue;
          ctx.globalAlpha = Math.min(0.88, gAlpha);
          ctx.drawImage(glintSprites[p.hue], px - gs, py - gs, gs * 2, gs * 2);
        } else {
          var size = p.size * (3.7 + proj * 3.2) * (W < 768 ? 0.9 : 1);
          var alpha = edge * depth * tw;
          if (alpha <= 0.008) continue;
          ctx.globalAlpha = Math.min(0.96, alpha);
          ctx.drawImage(sprites[p.hue], px - size, py - size, size * 2, size * 2);
        }
      }
      ctx.globalAlpha = 1;
    }

    var rafId = null;

    function loop(now) {
      var dt = (now - lastTime) / 16.667;
      lastTime = now;
      drawFrame(dt);
      rafId = requestAnimationFrame(loop);
    }

    function start() {
      if (reduceMotion || rafId !== null) return;
      lastTime = performance.now();
      rafId = requestAnimationFrame(loop);
    }

    function stop() {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
    }

    setup();

    var fluidResizeTimer = null;
    window.addEventListener("resize", function () {
      if (fluidResizeTimer) clearTimeout(fluidResizeTimer);
      fluidResizeTimer = setTimeout(function () {
        fluidResizeTimer = null;
        setup();
      }, 150);
    });

    window.addEventListener("pointermove", function (e) {
      if (e.pointerType === "touch") return;
      mouse.px = e.clientX;
      mouse.py = e.clientY;
      mouse.active = true;
    }, { passive: true });

    document.addEventListener("pointerleave", function () {
      mouse.active = false;
    });

    window.addEventListener("blur", function () {
      mouse.active = false;
    });

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) {
        stop();
      } else if (!reduceMotion) {
        lastTime = performance.now();
        start();
      }
    });

    start();
  })();

  /* =======================================================
     彩虹碎颗粒流光拖尾
     ======================================================= */
  var canvas = document.getElementById("trailCanvas");
  var aura = document.getElementById("cursorAura");

  if (canvas && !reduceMotion) {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0;
    var H = 0;

    function resizeCanvas() {
      var nextW = window.innerWidth;
      var nextH = window.innerHeight;
      if (nextW === W && nextH === H && canvas.width > 1) return;
      W = nextW;
      H = nextH;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resizeCanvas();
    var trailResizeTimer = null;
    window.addEventListener("resize", function () {
      if (trailResizeTimer) clearTimeout(trailResizeTimer);
      trailResizeTimer = setTimeout(function () {
        trailResizeTimer = null;
        resizeCanvas();
      }, 140);
    });

    var particles = [];
    var MAX_PARTICLES = 440;
    var ribbon = [];
    var hueBase = 0;

    var lastX = null;
    var lastY = null;

    var auraTargetX = 0;
    var auraTargetY = 0;
    var auraX = 0;
    var auraY = 0;
    var auraOn = false;
    var auraRot = 0;
    var auraTargetRot = 0;
    var auraIdleTimer = null;

    if (aura && window.matchMedia("(pointer: fine)").matches) {
      document.documentElement.classList.add("has-sword-cursor");
    }

    function rand(a, b) {
      return a + Math.random() * (b - a);
    }

    function spawnShard(x, y, vx, vy, boost) {
      var isSpark = Math.random() < 0.34;
      particles.push({
        x: x + rand(-4, 4),
        y: y + rand(-4, 4),
        vx: vx * 0.16 + rand(-1.25, 1.25),
        vy: vy * 0.16 + rand(-1.25, 1.25) - rand(0, 0.4),
        size: isSpark ? rand(2, 4.4) : rand(5, 11),
        rot: rand(0, Math.PI * 2),
        vr: rand(-0.22, 0.22),
        hue: (hueBase + rand(-38, 38) + 360) % 360,
        life: 1,
        decay: rand(0.013, 0.028),
        kind: isSpark ? 0 : 1,
        skew: rand(-0.8, 0.8),
        grav: rand(0.4, 1.2),
        boost: boost || 1
      });
      if (particles.length > MAX_PARTICLES) {
        particles.splice(0, particles.length - MAX_PARTICLES);
      }
    }

    function burst(x, y) {
      for (var i = 0; i < 30; i++) {
        var a = Math.random() * Math.PI * 2;
        var sp = rand(2, 9);
        spawnShard(x, y, Math.cos(a) * sp * 4, Math.sin(a) * sp * 4, 1.35);
      }
    }

    window.addEventListener("pointermove", function (e) {
      var x = e.clientX;
      var y = e.clientY;
      var now = performance.now();

      if (aura && e.pointerType !== "touch") {
        if (!auraOn) {
          auraX = x;
          auraY = y;
          auraOn = true;
          aura.classList.add("on");
        }
        auraTargetX = x;
        auraTargetY = y;
      }

      if (lastX === null) {
        lastX = x;
        lastY = y;
        return;
      }

      var dx = x - lastX;
      var dy = y - lastY;
      var dist = Math.hypot(dx, dy);

      if (dist < 1.2) return;

      if (aura && e.pointerType !== "touch") {
        var swordAngle = Math.atan2(dy, dx) * 180 / Math.PI + 45;
        while (swordAngle - auraRot > 180) swordAngle -= 360;
        while (swordAngle - auraRot < -180) swordAngle += 360;
        auraTargetRot = swordAngle;
        clearTimeout(auraIdleTimer);
        auraIdleTimer = setTimeout(function () {
          auraTargetRot = Math.round(auraRot / 360) * 360;
        }, 130);
      }

      var speed = Math.min(dist, 64);
      var count = Math.max(1, Math.min(5, Math.round(speed / 8)));

      for (var i = 0; i < count; i++) {
        var t = (i + 1) / count;
        spawnShard(lastX + dx * t, lastY + dy * t, dx, dy, 1);
      }

      ribbon.push({ x: x, y: y, t: now });
      if (ribbon.length > 26) ribbon.shift();

      lastX = x;
      lastY = y;
    }, { passive: true });

    window.addEventListener("pointerdown", function (e) {
      burst(e.clientX, e.clientY);
    }, { passive: true });

    document.addEventListener("pointerleave", function () {
      lastX = null;
      if (aura) {
        auraOn = false;
        aura.classList.remove("on");
      }
    });

    window.addEventListener("blur", function () {
      lastX = null;
      if (aura) {
        auraOn = false;
        aura.classList.remove("on");
      }
    });

    var lastFrame = performance.now();

    function frame(now) {
      var dt = Math.min(2.2, Math.max(0.2, (now - lastFrame) / 16.667));
      lastFrame = now;

      hueBase = (hueBase + 2.6 * dt) % 360;

      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";

      /* 流光丝带：沿指针轨迹的彩虹渐变细线 */
      while (ribbon.length && now - ribbon[0].t > 230) ribbon.shift();

      if (ribbon.length > 1) {
        for (var r = 1; r < ribbon.length; r++) {
          var p0 = ribbon[r - 1];
          var p1 = ribbon[r];
          var k = r / ribbon.length;
          var age = 1 - (now - p1.t) / 230;
          if (age <= 0) continue;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.lineWidth = 0.5 + k * 5.4 * Math.max(0.15, age);
          ctx.lineCap = "round";
          ctx.strokeStyle = "hsla(" + ((hueBase + r * 14) % 360).toFixed(1) + ",100%,72%," + (0.32 * k * age).toFixed(3) + ")";
          ctx.stroke();
        }
      }

      /* 彩虹碎颗粒 */
      for (var i = particles.length - 1; i >= 0; i--) {
        var p = particles[i];

        p.x += p.vx * dt;
        p.y += (p.vy + p.grav * 10 * (1 - p.life) * p.boost) * dt;
        p.vx *= Math.pow(0.965, dt);
        p.vy *= Math.pow(0.965, dt);
        p.rot += p.vr * dt;
        p.life -= p.decay * dt;

        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        var alpha = Math.pow(p.life, 1.35);
        var s = p.size * (0.45 + p.life * 0.95);
        var hue = (p.hue + (1 - p.life) * 45) % 360;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);

        if (p.kind === 1) {
          /* 菱形碎晶 */
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.lineTo(s * 0.62, 0);
          ctx.lineTo(0, s * (0.72 + p.skew * 0.3));
          ctx.lineTo(-s * 0.62, 0);
          ctx.closePath();
          ctx.fillStyle = "hsla(" + hue.toFixed(1) + ",100%,66%," + (alpha * 0.82).toFixed(3) + ")";
          ctx.fill();

          /* 晶面高光 */
          ctx.beginPath();
          ctx.moveTo(0, -s * 0.7);
          ctx.lineTo(s * 0.34, 0);
          ctx.lineTo(0, s * 0.16);
          ctx.lineTo(-s * 0.34, 0);
          ctx.closePath();
          ctx.fillStyle = "hsla(" + ((hue + 42) % 360).toFixed(1) + ",100%,88%," + (alpha * 0.88).toFixed(3) + ")";
          ctx.fill();
        } else {
          /* 星屑光点 */
          ctx.beginPath();
          ctx.arc(0, 0, s * 0.5, 0, Math.PI * 2);
          ctx.fillStyle = "hsla(" + hue.toFixed(1) + ",100%,80%," + (alpha * 0.92).toFixed(3) + ")";
          ctx.fill();

          ctx.beginPath();
          ctx.arc(0, 0, s * 1.4, 0, Math.PI * 2);
          ctx.fillStyle = "hsla(" + hue.toFixed(1) + ",100%,70%," + (alpha * 0.16).toFixed(3) + ")";
          ctx.fill();
        }

        ctx.restore();
      }

      ctx.globalCompositeOperation = "source-over";

      /* 蓝宝石小剑光标跟随并朝移动方向偏转 */
      if (aura && auraOn) {
        auraX += (auraTargetX - auraX) * 0.58 * dt;
        auraY += (auraTargetY - auraY) * 0.58 * dt;
        auraRot += (auraTargetRot - auraRot) * 0.16 * dt;
        aura.style.transform = "translate3d(" + auraX.toFixed(1) + "px," + auraY.toFixed(1) + "px,0)";
        aura.style.setProperty("--sword-rot", auraRot.toFixed(2) + "deg");
      }

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  /* =======================================================
     2026 体验升级：滚动进度 / 悬浮导航 / 首屏视差
     ======================================================= */
  (function initScrollExperience() {
    var progress = document.getElementById("scrollProgress");
    var nav = document.querySelector(".nav");
    var ticking = false;

    function update() {
      ticking = false;
      var doc = document.documentElement;
      var max = doc.scrollHeight - window.innerHeight;
      var y = window.scrollY || doc.scrollTop || 0;
      var p = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;

      if (progress) progress.style.transform = "scaleX(" + p.toFixed(4) + ")";
      if (nav) nav.classList.toggle("scrolled", y > 18);

      if (stage3d && !reduceMotion) {
        var shift = Math.min(18, y * 0.035);
        stage3d.style.setProperty("--heroShift", (-shift).toFixed(1) + "px");
      }
    }

    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  })();

  /* =======================================================
     AI 时代快捷命令面板（Ctrl / Cmd + K）
     ======================================================= */
  (function initCommandPalette() {
    var modal = document.getElementById("cmdk");
    if (!modal) return;

    var trigger = document.getElementById("cmdTrigger");
    var input = document.getElementById("cmdkInput");
    var list = document.getElementById("cmdkList");
    var countEl = document.getElementById("cmdkCount");
    var items = Array.prototype.slice.call(list.querySelectorAll(".cmdk-item"));
    var emptyEl = document.createElement("p");
    var activeIndex = -1;
    var lastFocus = null;

    emptyEl.className = "cmdk-empty";
    emptyEl.textContent = "没有找到匹配的板块，换个关键词试试～";
    emptyEl.hidden = true;
    list.appendChild(emptyEl);

    function visibleItems() {
      return items.filter(function (item) {
        return !item.hidden;
      });
    }

    function setActive(index) {
      var vis = visibleItems();
      items.forEach(function (item) {
        item.classList.remove("is-active");
        item.setAttribute("aria-selected", "false");
      });
      if (!vis.length) {
        activeIndex = -1;
        return;
      }
      activeIndex = (index + vis.length) % vis.length;
      var current = vis[activeIndex];
      current.classList.add("is-active");
      current.setAttribute("aria-selected", "true");
      if (current.scrollIntoView) current.scrollIntoView({ block: "nearest" });
    }

    function filterItems() {
      var q = input.value.trim().toLowerCase();
      var visCount = 0;

      items.forEach(function (item) {
        var haystack = ((item.getAttribute("data-keywords") || "") + " " + item.textContent).toLowerCase();
        var matched = !q || haystack.indexOf(q) !== -1;
        item.hidden = !matched;
        if (matched) visCount++;
      });

      emptyEl.hidden = visCount !== 0;
      if (countEl) countEl.textContent = visCount + " 个板块";
      setActive(0);
    }

    function open() {
      lastFocus = document.activeElement;
      modal.hidden = false;
      document.documentElement.classList.add("cmdk-open");
      input.value = "";
      filterItems();
      requestAnimationFrame(function () {
        input.focus();
      });
    }

    function close() {
      if (modal.hidden) return;
      modal.hidden = true;
      document.documentElement.classList.remove("cmdk-open");
      if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
    }

    function go(item) {
      var target = item.getAttribute("data-target");
      close();
      var el = target ? document.querySelector(target) : null;
      if (!el) return;
      if (el.scrollIntoView) {
        el.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      }
    }

    if (trigger) trigger.addEventListener("click", open);

    modal.addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest("[data-cmdk-close]")) close();
    });

    items.forEach(function (item) {
      item.addEventListener("click", function () {
        go(item);
      });
      item.addEventListener("mousemove", function () {
        var vis = visibleItems();
        var idx = vis.indexOf(item);
        if (idx !== -1 && idx !== activeIndex) setActive(idx);
      });
    });

    input.addEventListener("input", filterItems);

    document.addEventListener("keydown", function (e) {
      var key = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && key === "k") {
        e.preventDefault();
        if (modal.hidden) open(); else close();
        return;
      }
      if (modal.hidden) {
        if (key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
          var target = e.target;
          var tag = target && target.tagName ? target.tagName.toLowerCase() : "";
          if (tag !== "input" && tag !== "textarea" && tag !== "select" && !(target && target.isContentEditable)) {
            e.preventDefault();
            open();
          }
        }
        return;
      }

      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive(activeIndex + 1);
        return;
      }

      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive(activeIndex - 1);
        return;
      }

      if (e.key === "Enter") {
        if (e.target && e.target.classList && e.target.classList.contains("cmdk-item")) return;
        e.preventDefault();
        var vis = visibleItems();
        if (activeIndex >= 0 && vis[activeIndex]) go(vis[activeIndex]);
        return;
      }

      if (e.key === "Tab") {
        var focusables = [input].concat(visibleItems());
        if (!focusables.length) return;
        e.preventDefault();
        var idx = focusables.indexOf(document.activeElement);
        var next = e.shiftKey
          ? (idx <= 0 ? focusables.length - 1 : idx - 1)
          : (idx === -1 || idx >= focusables.length - 1 ? 0 : idx + 1);
        focusables[next].focus();
        if (focusables[next] !== input) {
          setActive(visibleItems().indexOf(focusables[next]));
        }
      }
    });
  })();
})();
