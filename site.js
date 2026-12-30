// Shows the newest version number next to the download button.
// Nothing here is needed: without it (or without a connection to GitHub) the
// button still works, and the page says nothing about the version.
(function () {
  var target = document.querySelector("[data-latest-version]");
  if (!target) return;
  var repo = target.getAttribute("data-repo");
  if (!repo || repo.indexOf("OWNER") !== -1) return;
  fetch("https://api.github.com/repos/" + repo + "/releases/latest", {
    headers: { Accept: "application/vnd.github+json" },
  })
    .then(function (response) {
      return response.ok ? response.json() : null;
    })
    .then(function (release) {
      if (!release || !release.tag_name) return;
      var date = release.published_at ? release.published_at.slice(0, 10) : "";
      target.textContent = "最新バージョン " + release.tag_name.replace(/^v/, "") + (date ? "(" + date + ")" : "");
    })
    .catch(function () {});
})();

// The top page's movement: things float up as they are reached, the editor
// straightens as it is scrolled to, and a film plays only while it can be seen.
(function () {
  window.vmShown = true;
  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var all = function (of) {
    return Array.prototype.slice.call(document.querySelectorAll(of));
  };

  // The sky behind the top and the bottom of the first page: an aurora or
  // daytime clouds, drawn by lot on each visit. The two ends never match.
  var other = Math.random() < 0.5;
  all("[data-sky]").forEach(function (film, i) {
    var pick = other === (i % 2 === 0) ? "data-alt-" : "data-";
    film.poster = film.getAttribute(pick + "poster");
    film.src = film.getAttribute(pick + "src");
  });

  var rising = all(".rise");
  var films = all("[data-film]");
  if (!("IntersectionObserver" in window)) {
    document.documentElement.classList.remove("js");
  } else {
    var arrive = new IntersectionObserver(function (seen) {
      seen.forEach(function (one) {
        if (!one.isIntersecting) return;
        one.target.classList.add("is-in");
        arrive.unobserve(one.target);
      });
    }, { threshold: 0.12 });
    rising.forEach(function (one) { arrive.observe(one); });
  }

  films.forEach(function (film) {
    film.muted = true;
    if (still) {
      // Nothing moves on its own: the still picture, and buttons to play it.
      film.removeAttribute("autoplay");
      film.pause();
      if (!film.hasAttribute("aria-hidden")) film.controls = true;
    }
  });
  if (!still && "IntersectionObserver" in window) {
    var watch = new IntersectionObserver(function (seen) {
      seen.forEach(function (one) {
        if (!one.isIntersecting) return one.target.pause();
        var playing = one.target.play();
        // Refused (data saver and the like): leave a way to start it.
        if (playing) playing.catch(function () { one.target.controls = true; });
      });
    }, { threshold: 0.15 });
    films.forEach(function (film) { watch.observe(film); });
  }

  var header = document.querySelector(".site-header");
  var leaning = document.querySelector("[data-tilt]");
  var asked = false;
  var settle = function () {
    asked = false;
    if (header) header.classList.toggle("is-solid", window.scrollY > 40);
    if (leaning && !still) {
      var top = leaning.parentElement.getBoundingClientRect().top;
      var left = Math.max(0, Math.min(1, (top - window.innerHeight * 0.12) / (window.innerHeight * 0.75)));
      leaning.style.setProperty("--tilt", (left * 24).toFixed(2) + "deg");
      leaning.style.setProperty("--zoom", (1 - left * 0.08).toFixed(3));
    }
  };
  window.addEventListener("scroll", function () {
    if (!asked) { asked = true; window.requestAnimationFrame(settle); }
  }, { passive: true });
  window.addEventListener("resize", settle);
  settle();
})();

// The how-to page: the bar of chapters shows which one is being read.
(function () {
  var bar = document.querySelector(".chips");
  if (!bar) return;
  var links = Array.prototype.slice.call(bar.querySelectorAll("a"));
  var here = null;
  var mark = function () {
    var now = null;
    links.forEach(function (link) {
      var head = document.getElementById(link.getAttribute("href").slice(1));
      if (head && head.closest(".chapter").getBoundingClientRect().top < 200) now = link;
    });
    if (now === here) return;
    if (here) here.classList.remove("is-here");
    here = now;
    if (!here) return;
    here.classList.add("is-here");
    bar.scrollLeft = here.offsetLeft - bar.offsetLeft - (bar.clientWidth - here.offsetWidth) / 2;
  };
  window.addEventListener("scroll", mark, { passive: true });
  mark();
})();

// The name at the top left goes to the very top of the first page. Already
// there, the page is not loaded again: it may come back where it was left.
(function () {
  var brand = document.querySelector(".brand");
  if (!brand || !document.body.classList.contains("home")) return;
  brand.addEventListener("click", function (event) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.button) return;
    event.preventDefault();
    window.scrollTo(0, 0);
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  });
})();

// The report form (scripts/report-inbox.gs). Sent as plain text, which is
// what lets a page post to Apps Script and still read the answer.
(function () {
  var form = document.querySelector("[data-report]");
  if (!form) return;
  var text = document.getElementById("report-text");
  var email = document.getElementById("report-email");
  var button = form.querySelector("button");
  var said = form.querySelector("[data-said]");
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (button.disabled || !text.value.trim()) return;
    button.disabled = true;
    said.textContent = "送っています…";
    fetch(form.getAttribute("data-report"), {
      method: "POST",
      body: JSON.stringify({ text: text.value, email: email.value, app: "サイト", windows: "" }),
    })
      .then(function (response) {
        return response.text();
      })
      .then(function (word) {
        if (word.trim() === "ok") {
          form.reset();
          said.textContent = "送りました";
        } else if (word.trim() === "full") {
          said.textContent = "今日は受け付けられる数を超えました。明日もう一度お試しください";
        } else {
          throw new Error("refused");
        }
      })
      .catch(function () {
        said.textContent = "送れませんでした。時間をおいてお試しください";
      })
      .then(function () {
        button.disabled = false;
      });
  });
})();
