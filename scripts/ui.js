(function setupUi(windowScope, documentScope) {
  function initPlayerOverview() {
    const section = documentScope.querySelector(".player-overview-section");
    if (!section || !windowScope.GamePlatform) {
      return;
    }

    const profile = windowScope.GamePlatform.getPlayerProfile();
    const stats = windowScope.GamePlatform.getPlayerStats();
    const activity = windowScope.GamePlatform.getRecentActivity();

    const playerName = documentScope.getElementById("playerOverviewName");
    const playerJoinDate = documentScope.getElementById("playerOverviewJoinDate");
    const gamesPlayed = documentScope.getElementById("playerOverviewGamesPlayed");
    const bestScore = documentScope.getElementById("playerOverviewBestScore");
    const favoriteGame = documentScope.getElementById("playerOverviewFavorite");
    const dailyStreak = documentScope.getElementById("playerOverviewStreak");
    const activityList = documentScope.getElementById("playerOverviewActivity");

    if (playerName) {
      playerName.textContent = profile && profile.username ? profile.username : "Player1";
    }

    if (playerJoinDate) {
      const joinedLabel = profile && profile.joinDate
        ? "Joined " + formatDate(profile.joinDate)
        : "Joined recently";
      playerJoinDate.textContent = joinedLabel;
    }

    if (gamesPlayed) {
      gamesPlayed.textContent = String(Number(stats && stats.gamesPlayed ? stats.gamesPlayed : 0));
    }

    if (bestScore) {
      bestScore.textContent = String(Number(stats && stats.bestScore ? stats.bestScore : 0));
    }

    if (favoriteGame) {
      favoriteGame.textContent = stats && stats.favoriteGame ? stats.favoriteGame : "-";
    }

    if (dailyStreak) {
      const streak = calculateDailyStreak(activity);
      dailyStreak.textContent = streak + (streak === 1 ? " day" : " days");
    }

    if (!activityList) {
      return;
    }

    if (!Array.isArray(activity) || activity.length === 0) {
      activityList.innerHTML = "<li><p class=\"activity-list-empty\">No activity yet. Start a game to build your timeline.</p></li>";
      return;
    }

    activityList.innerHTML = activity.slice(0, 4).map(function activityMarkup(item) {
      const text = item && item.text ? item.text : "Played a game";
      const timestamp = item && item.timestamp ? item.timestamp : "";
      return "<li>" +
        "<p class=\"activity-item-text\">" + escapeHtml(text) + "</p>" +
        "<p class=\"activity-item-time\">" + escapeHtml(formatRelativeTime(timestamp)) + "</p>" +
        "</li>";
    }).join("");
  }

  function formatDate(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "recently";
    }

    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  }

  function calculateDailyStreak(activity) {
    if (!Array.isArray(activity) || activity.length === 0) {
      return 0;
    }

    const daySet = new Set(
      activity
        .map(function mapDate(entry) {
          return entry && entry.timestamp ? toLocalDayKey(entry.timestamp) : null;
        })
        .filter(Boolean)
    );

    if (daySet.size === 0) {
      return 0;
    }

    const today = new Date();
    let streak = 0;
    let cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());

    while (daySet.has(toLocalDayKey(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }

    return streak;
  }

  function toLocalDayKey(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return null;
    }

    const y = String(date.getFullYear());
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + d;
  }

  function formatRelativeTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return "just now";
    }

    const secondsAgo = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
    if (secondsAgo < 60) {
      return "just now";
    }

    const minutesAgo = Math.floor(secondsAgo / 60);
    if (minutesAgo < 60) {
      return minutesAgo + (minutesAgo === 1 ? " min ago" : " mins ago");
    }

    const hoursAgo = Math.floor(minutesAgo / 60);
    if (hoursAgo < 24) {
      return hoursAgo + (hoursAgo === 1 ? " hour ago" : " hours ago");
    }

    const daysAgo = Math.floor(hoursAgo / 24);
    return daysAgo + (daysAgo === 1 ? " day ago" : " days ago");
  }

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function initHomeInteractions() {
    const exploreBtn = documentScope.getElementById("exploreBtn");
    const homeLink = documentScope.querySelector('.nav-links a[href="index.html"]');
    const gamesLink = documentScope.querySelector('.nav-links a[href="#games"]');
    const gamesSection = documentScope.getElementById("games");
    const isHomePage = Boolean(gamesSection);

    if (!exploreBtn && !homeLink && !gamesLink) {
      return;
    }

    function setActiveNavFromHash() {
      if (!homeLink || !gamesLink) {
        return;
      }

      const inGamesSection = windowScope.location.hash === "#games";
      homeLink.classList.toggle("active", !inGamesSection);
      gamesLink.classList.toggle("active", inGamesSection);
    }

    function setActiveNavFromScroll() {
      if (!homeLink || !gamesLink || !gamesSection || !isHomePage) {
        return;
      }

      const headerHeight = documentScope.querySelector(".site-header")
        ? documentScope.querySelector(".site-header").offsetHeight
        : 0;
      const triggerPoint = headerHeight + 24;
      const sectionTop = gamesSection.getBoundingClientRect().top;
      const inGamesSection = sectionTop <= triggerPoint;

      homeLink.classList.toggle("active", !inGamesSection);
      gamesLink.classList.toggle("active", inGamesSection);
    }

    setActiveNavFromHash();

    function navigateToGamesSection() {
      if (gamesSection) {
        gamesSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }

      if (windowScope.location.hash !== "#games") {
        windowScope.history.pushState(null, "", "#games");
      }

      if (homeLink) {
        homeLink.classList.remove("active");
      }

      if (gamesLink) {
        gamesLink.classList.add("active");
      }
    }

    function navigateToHomeSection() {
      windowScope.scrollTo({ top: 0, behavior: "smooth" });

      if (windowScope.location.hash) {
        windowScope.history.replaceState(null, "", windowScope.location.pathname + windowScope.location.search);
      }

      if (homeLink) {
        homeLink.classList.add("active");
      }

      if (gamesLink) {
        gamesLink.classList.remove("active");
      }
    }

    if (gamesLink) {
      gamesLink.addEventListener("click", function onGamesClick(event) {
        if (isHomePage) {
          event.preventDefault();
          navigateToGamesSection();
          return;
        }

        if (homeLink) {
          homeLink.classList.remove("active");
        }
        gamesLink.classList.add("active");
      });
    }

    if (homeLink) {
      homeLink.addEventListener("click", function onHomeClick(event) {
        if (isHomePage) {
          event.preventDefault();
          navigateToHomeSection();
          return;
        }

        homeLink.classList.add("active");
        if (gamesLink) {
          gamesLink.classList.remove("active");
        }
      });
    }

    windowScope.addEventListener("hashchange", setActiveNavFromHash);
    windowScope.addEventListener("scroll", setActiveNavFromScroll, { passive: true });
    windowScope.addEventListener("resize", setActiveNavFromScroll);
    setActiveNavFromScroll();

    if (exploreBtn) {
      exploreBtn.addEventListener("click", function onExploreClick() {
        navigateToGamesSection();
      });
    }
  }

  function initHomeTopGames() {
    const topList = documentScope.getElementById("homeTopGamesList");
    if (!topList || !windowScope.GamePlatform) {
      return;
    }

    const rows = windowScope.GamePlatform.getLeaderboard();
    if (!Array.isArray(rows) || rows.length === 0) {
      topList.innerHTML = "<li><p class=\"top-games-list-empty\">No scores yet. Play a game to generate rankings.</p></li>";
      return;
    }

    const ranked = rows
      .map(function mapEntry(row) {
        const parsed = parseScore(row.bestScore);
        return {
          name: row.name,
          displayScore: row.bestScore,
          unit: parsed.unit,
          numericScore: parsed.value,
          hasScore: parsed.value !== null
        };
      })
      .filter(function keepWithScore(entry) {
        return entry.hasScore;
      })
      .sort(compareTopGameRows)
      .slice(0, 3);

    if (ranked.length === 0) {
      topList.innerHTML = "<li><p class=\"top-games-list-empty\">No completed score entries yet. Finish a round to rank.</p></li>";
      return;
    }

    topList.innerHTML = ranked.map(function itemMarkup(item) {
      return "<li>" +
        "<p class=\"top-games-title\">" + escapeHtml(item.name) + "</p>" +
        "<p class=\"top-games-score\">Best: " + escapeHtml(item.displayScore) + "</p>" +
        "</li>";
    }).join("");
  }

  function parseScore(scoreLabel) {
    if (scoreLabel === null || scoreLabel === undefined || scoreLabel === "-") {
      return { value: null, unit: null };
    }

    const raw = String(scoreLabel).trim();
    const numberMatch = raw.match(/-?\d+(?:\.\d+)?/);
    if (!numberMatch) {
      return { value: null, unit: null };
    }

    const value = Number(numberMatch[0]);
    const unit = raw.replace(numberMatch[0], "").trim().toLowerCase();
    return {
      value: Number.isFinite(value) ? value : null,
      unit: unit || null
    };
  }

  function compareTopGameRows(a, b) {
    const aIsMs = a.unit === "ms";
    const bIsMs = b.unit === "ms";

    if (aIsMs && bIsMs) {
      return a.numericScore - b.numericScore;
    }

    if (aIsMs !== bIsMs) {
      return aIsMs ? 1 : -1;
    }

    return b.numericScore - a.numericScore;
  }

  function initLeaderboard() {
    const leaderboardBody = documentScope.getElementById("leaderboardBody");
    if (!leaderboardBody || !windowScope.GamePlatform) {
      return;
    }

    function renderRows() {
      const rows = windowScope.GamePlatform.getLeaderboard();
      leaderboardBody.innerHTML = rows
        .map(function rowMarkup(row) {
          return "<tr>" +
            "<td>" + row.name + "</td>" +
            "<td>" + row.bestScore + "</td>" +
            "<td>" + row.lastScore + "</td>" +
            "<td>" + row.gamesPlayed + "</td>" +
            "</tr>";
        })
        .join("");
    }

    renderRows();

    const resetBtn = documentScope.getElementById("resetLeaderboardBtn");
    if (!resetBtn) {
      return;
    }

    resetBtn.addEventListener("click", function onReset() {
      windowScope.GamePlatform.resetScores();
      renderRows();
    });
  }

  function initBackToTopButton() {
    const backToTopBtn = documentScope.getElementById("backToTopBtn");
    if (!backToTopBtn) {
      return;
    }

    function updateButtonVisibility() {
      const show = windowScope.scrollY > 520;
      backToTopBtn.classList.toggle("is-visible", show);
    }

    backToTopBtn.addEventListener("click", function onBackToTopClick() {
      windowScope.scrollTo({ top: 0, behavior: "smooth" });
    });

    windowScope.addEventListener("scroll", updateButtonVisibility, { passive: true });
    updateButtonVisibility();
  }

  function initQuickPlayShortcut() {
    const textEl = documentScope.getElementById("lastPlayedText");
    const linkEl = documentScope.getElementById("lastPlayedLink");
    if (!textEl || !linkEl || !windowScope.GamePlatform) {
      return;
    }

    const activity = windowScope.GamePlatform.getRecentActivity();
    const latest = Array.isArray(activity) && activity.length > 0 ? activity[0] : null;
    if (!latest || !latest.gameId) {
      return;
    }

    const target = getGameRouteFromId(latest.gameId);
    if (!target) {
      return;
    }

    textEl.textContent = "Continue with " + target.label + " from your latest session.";
    linkEl.textContent = "Play " + target.label;
    linkEl.href = target.href;
    linkEl.removeAttribute("aria-disabled");
  }

  function initHomeRecommendations() {
    const listEl = documentScope.getElementById("homeRecommendationsList");
    if (!listEl || !windowScope.GamePlatform || !windowScope.GamePlatform.getPersonalizedRecommendations) {
      return;
    }

    const recommendations = windowScope.GamePlatform.getPersonalizedRecommendations(3);
    if (!Array.isArray(recommendations) || recommendations.length === 0) {
      listEl.innerHTML = "<li><p class=\"home-recommendations-empty\">Play a few games and we will suggest your next best picks.</p></li>";
      return;
    }

    listEl.innerHTML = recommendations.map(function mapRecommendation(item) {
      const safeName = escapeHtml(item && item.name ? item.name : "Game");
      const safeReason = escapeHtml(item && item.reason ? item.reason : "Recommended for you.");
      const safeDifficulty = escapeHtml(item && item.difficulty ? item.difficulty : "-");
      const safeHref = escapeHtml(item && item.href ? item.href : "#games");

      return "<li class=\"home-reco-item\">" +
        "<div class=\"home-reco-content\">" +
        "<p class=\"home-reco-name\">" + safeName + "</p>" +
        "<p class=\"home-reco-reason\">" + safeReason + "</p>" +
        "</div>" +
        "<div class=\"home-reco-meta\">" +
        "<span class=\"home-reco-difficulty\">" + safeDifficulty + "</span>" +
        "<a class=\"btn btn-secondary home-reco-btn\" href=\"" + safeHref + "\">Play</a>" +
        "</div>" +
        "</li>";
    }).join("");
  }

  function getGameRouteFromId(gameId) {
    const routes = {
      memory: { href: "games/memory.html", label: "Memory Game" },
      snake: { href: "games/snake.html", label: "Snake" },
      tictactoe: { href: "games/tictactoe.html", label: "Tic Tac Toe" },
      reaction: { href: "games/reaction.html", label: "Reaction Time" },
      breakout: { href: "games/breakout.html", label: "Breakout" },
      aimtrainer: { href: "games/aimtrainer.html", label: "Aim Trainer" },
      typingtest: { href: "games/typing-test/index.html", label: "Typing Speed Test" },
      sudoku: { href: "games/sudoku.html", label: "Sudoku" }
    };

    return routes[gameId] || null;
  }

  function initGameFilters() {
    const filterButtons = Array.prototype.slice.call(documentScope.querySelectorAll(".games-filter-btn"));
    const cards = Array.prototype.slice.call(documentScope.querySelectorAll(".game-card[data-difficulty]"));
    if (filterButtons.length === 0 || cards.length === 0) {
      return;
    }

    function applyFilter(filter) {
      cards.forEach(function filterCard(card) {
        const difficulty = card.getAttribute("data-difficulty");
        const shouldShow = filter === "all" || difficulty === filter;
        card.classList.toggle("is-hidden", !shouldShow);
      });
    }

    filterButtons.forEach(function wireButton(button) {
      button.addEventListener("click", function onFilterClick() {
        const filter = button.getAttribute("data-filter") || "all";
        filterButtons.forEach(function clearActive(otherBtn) {
          otherBtn.classList.toggle("active", otherBtn === button);
        });
        applyFilter(filter);
      });
    });
  }

  function initGamesRevealAnimation() {
    const cards = Array.prototype.slice.call(documentScope.querySelectorAll(".game-card"));
    const gamesSection = documentScope.getElementById("games");
    if (cards.length === 0 || !gamesSection) {
      return;
    }

    cards.forEach(function prepareCard(card, index) {
      card.classList.add("reveal-item");
      card.style.animationDelay = String(index * 70) + "ms";
    });

    if (!("IntersectionObserver" in windowScope)) {
      cards.forEach(function fallbackReveal(card) {
        card.classList.add("is-visible");
      });
      return;
    }

    const observer = new windowScope.IntersectionObserver(function onEntries(entries) {
      entries.forEach(function onEntry(entry) {
        if (!entry.isIntersecting) {
          return;
        }

        cards.forEach(function reveal(card) {
          card.classList.add("is-visible");
        });
        observer.disconnect();
      });
    }, { threshold: 0.2 });

    observer.observe(gamesSection);
  }

  documentScope.addEventListener("DOMContentLoaded", function onReady() {
    initPlayerOverview();
    initHomeTopGames();
    initHomeInteractions();
    initLeaderboard();
    initBackToTopButton();
    initQuickPlayShortcut();
    initHomeRecommendations();
    initGameFilters();
    initGamesRevealAnimation();
  });
})(window, document);
