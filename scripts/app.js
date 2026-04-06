(function attachPlatform(globalScope) {
  const STORAGE_KEY = "wgp_scores_v1";
  const PROFILE_KEY = "playerProfile";
  const PLAYER_STATS_KEY = "playerStats";
  const RECENT_ACTIVITY_KEY = "recentActivity";
  const THEME_KEY = "wgp_theme_v1";
  const MAX_ACTIVITY_ITEMS = 10;

  const gameConfig = {
    memory: { label: "Memory Game", lowerIsBetter: false, unit: "pts" },
    snake: { label: "Snake", lowerIsBetter: false, unit: "pts" },
    tictactoe: { label: "Tic Tac Toe", lowerIsBetter: false, unit: "wins" },
    reaction: { label: "Reaction Time", lowerIsBetter: true, unit: "ms" },
    breakout: { label: "Breakout", lowerIsBetter: false, unit: "pts" },
    aimtrainer: { label: "Aim Trainer", lowerIsBetter: false, unit: "pts" },
    typingtest: { label: "Typing Speed Test", lowerIsBetter: false, unit: "wpm" }
  };

  const recommendationCatalog = {
    memory: {
      label: "Memory Game",
      href: "games/memory.html",
      difficulty: "Easy",
      tags: ["logic", "focus", "pattern"]
    },
    snake: {
      label: "Snake",
      href: "games/snake.html",
      difficulty: "Medium",
      tags: ["arcade", "reflex", "precision"]
    },
    tictactoe: {
      label: "Tic Tac Toe",
      href: "games/tictactoe.html",
      difficulty: "Easy",
      tags: ["strategy", "logic", "duel"]
    },
    reaction: {
      label: "Reaction Time",
      href: "games/reaction.html",
      difficulty: "Easy",
      tags: ["reflex", "speed", "focus"]
    },
    breakout: {
      label: "Breakout",
      href: "games/breakout.html",
      difficulty: "Medium",
      tags: ["arcade", "precision", "speed"]
    },
    aimtrainer: {
      label: "Aim Trainer",
      href: "games/aimtrainer.html",
      difficulty: "Medium",
      tags: ["precision", "speed", "focus"]
    },
    typingtest: {
      label: "Typing Speed Test",
      href: "games/typing-test/index.html",
      difficulty: "Medium",
      tags: ["speed", "focus", "precision"]
    },
    sudoku: {
      label: "Sudoku",
      href: "games/sudoku.html",
      difficulty: "Hard",
      tags: ["logic", "strategy", "pattern"]
    }
  };

  const pageVisitStart = Date.now();

  function toIsoDate(dateValue) {
    const date = new Date(dateValue);
    const year = String(date.getFullYear());
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
  }

  function getDefaultProfile() {
    return {
      username: "Player1",
      avatar: "avatar-1",
      joinDate: toIsoDate(Date.now()),
      preferredTheme: localStorage.getItem(THEME_KEY) || "light"
    };
  }

  function getDefaultPlayerStats() {
    return {
      gamesPlayed: 0,
      bestScore: 0,
      averageScore: 0,
      totalPlayTime: 0,
      favoriteGame: "-",
      achievementsUnlocked: 0,
      totalScoreAccumulated: 0,
      scoredRounds: 0
    };
  }

  function loadJson(key, fallbackFactory) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) {
        return fallbackFactory();
      }

      const parsed = JSON.parse(raw);
      return Object.assign(fallbackFactory(), parsed);
    } catch (error) {
      console.warn("Failed to read localStorage key", key, error);
      return fallbackFactory();
    }
  }

  function saveJson(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function loadProfile() {
    return loadJson(PROFILE_KEY, getDefaultProfile);
  }

  function saveProfile(profile) {
    saveJson(PROFILE_KEY, profile);
  }

  function ensureProfileStore() {
    saveProfile(loadProfile());
  }

  function loadPlayerStats() {
    return loadJson(PLAYER_STATS_KEY, getDefaultPlayerStats);
  }

  function savePlayerStats(stats) {
    saveJson(PLAYER_STATS_KEY, stats);
  }

  function ensurePlayerStatsStore() {
    savePlayerStats(loadPlayerStats());
  }

  function loadRecentActivity() {
    try {
      const raw = localStorage.getItem(RECENT_ACTIVITY_KEY);
      if (!raw) {
        return [];
      }

      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      console.warn("Failed to read recent activity", error);
      return [];
    }
  }

  function saveRecentActivity(activity) {
    saveJson(RECENT_ACTIVITY_KEY, activity.slice(0, MAX_ACTIVITY_ITEMS));
  }

  function ensureRecentActivityStore() {
    saveRecentActivity(loadRecentActivity());
  }

  function normalizeScoreForStats(gameId, scoreValue) {
    const config = gameConfig[gameId];
    if (!config) {
      return 0;
    }

    if (config.unit === "ms") {
      const normalized = Math.max(0, 1000 - Number(scoreValue));
      return Math.round(normalized);
    }

    if (config.unit === "wins") {
      return Number(scoreValue) * 100;
    }

    return Number(scoreValue);
  }

  function calculateAchievements(stats) {
    let unlocked = 0;

    if (stats.gamesPlayed >= 1) {
      unlocked += 1;
    }

    if (stats.gamesPlayed >= 10) {
      unlocked += 1;
    }

    if (stats.gamesPlayed >= 25) {
      unlocked += 1;
    }

    if (stats.bestScore >= 500) {
      unlocked += 1;
    }

    if (stats.bestScore >= 1000) {
      unlocked += 1;
    }

    return unlocked;
  }

  function getFavoriteGameFromStore(scoreStore) {
    let favoriteId = null;
    let maxPlayed = -1;

    Object.keys(scoreStore).forEach(function pickFavorite(gameId) {
      const game = scoreStore[gameId];
      const played = Number(game && game.gamesPlayed ? game.gamesPlayed : 0);
      if (played > maxPlayed) {
        maxPlayed = played;
        favoriteId = gameId;
      }
    });

    if (!favoriteId || maxPlayed <= 0) {
      return "-";
    }

    return gameConfig[favoriteId] ? gameConfig[favoriteId].label : "-";
  }

  function updatePlayerStatsFromScore(gameId, scoreValue, scoreStore) {
    const stats = loadPlayerStats();
    const normalized = normalizeScoreForStats(gameId, scoreValue);

    stats.gamesPlayed += 1;
    stats.totalScoreAccumulated += normalized;
    stats.scoredRounds += 1;
    stats.averageScore = stats.scoredRounds > 0
      ? Math.round(stats.totalScoreAccumulated / stats.scoredRounds)
      : 0;
    stats.bestScore = Math.max(stats.bestScore, normalized);
    stats.favoriteGame = getFavoriteGameFromStore(scoreStore);
    stats.achievementsUnlocked = calculateAchievements(stats);

    savePlayerStats(stats);
  }

  function recordActivity(gameId, scoreValue) {
    const config = gameConfig[gameId];
    if (!config) {
      return;
    }

    const activity = loadRecentActivity();
    const scoreLabel = config.unit === "ms"
      ? Math.round(scoreValue) + " ms"
      : Math.round(scoreValue) + " " + config.unit;

    activity.unshift({
      text: "Played " + config.label + " - Score " + scoreLabel,
      gameId: gameId,
      score: scoreValue,
      timestamp: new Date().toISOString()
    });

    saveRecentActivity(activity);
  }

  function addPlayTime(seconds) {
    if (!Number.isFinite(seconds) || seconds <= 0) {
      return;
    }

    const stats = loadPlayerStats();
    stats.totalPlayTime = Math.max(0, Number(stats.totalPlayTime || 0) + Math.round(seconds));
    savePlayerStats(stats);
  }

  function commitPagePlayTime() {
    const elapsedSeconds = Math.floor((Date.now() - pageVisitStart) / 1000);
    if (elapsedSeconds > 0) {
      addPlayTime(elapsedSeconds);
    }
  }

  function initProfileStores() {
    ensureProfileStore();
    ensurePlayerStatsStore();
    ensureRecentActivityStore();
  }

  function getDefaultStore() {
    return Object.keys(gameConfig).reduce(function build(acc, gameId) {
      acc[gameId] = {
        bestScore: null,
        lastScore: null,
        gamesPlayed: 0
      };
      return acc;
    }, {});
  }

  function loadScores() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return getDefaultStore();
      }

      const parsed = JSON.parse(raw);
      const defaults = getDefaultStore();
      return Object.assign(defaults, parsed);
    } catch (error) {
      console.warn("Failed to read score store", error);
      return getDefaultStore();
    }
  }

  function saveScores(store) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  }

  function formatScore(value, unit) {
    if (value === null || value === undefined) {
      return "-";
    }

    if (unit === "ms") {
      return value + " ms";
    }

    return value + " " + unit;
  }

  function updateScore(gameId, scoreValue) {
    if (!gameConfig[gameId] || Number.isNaN(scoreValue)) {
      return;
    }

    const store = loadScores();
    const gameStore = store[gameId] || { bestScore: null, lastScore: null, gamesPlayed: 0 };
    const config = gameConfig[gameId];

    gameStore.gamesPlayed += 1;
    gameStore.lastScore = scoreValue;

    if (gameStore.bestScore === null) {
      gameStore.bestScore = scoreValue;
    } else if (config.lowerIsBetter) {
      gameStore.bestScore = Math.min(gameStore.bestScore, scoreValue);
    } else {
      gameStore.bestScore = Math.max(gameStore.bestScore, scoreValue);
    }

    store[gameId] = gameStore;
    saveScores(store);
    updatePlayerStatsFromScore(gameId, scoreValue, store);
    recordActivity(gameId, scoreValue);
  }

  function getLeaderboard() {
    const store = loadScores();

    return Object.keys(gameConfig).map(function mapEntry(gameId) {
      const config = gameConfig[gameId];
      const scoreData = store[gameId];

      return {
        id: gameId,
        name: config.label,
        gamesPlayed: scoreData.gamesPlayed,
        bestScore: formatScore(scoreData.bestScore, config.unit),
        lastScore: formatScore(scoreData.lastScore, config.unit)
      };
    });
  }

  function getPlayCountMap(store) {
    return Object.keys(recommendationCatalog).reduce(function build(acc, gameId) {
      const row = store[gameId] || {};
      acc[gameId] = Number(row.gamesPlayed || 0);
      return acc;
    }, {});
  }

  function getTopPlayedGameIds(playCountMap) {
    return Object.keys(playCountMap)
      .sort(function sortIds(a, b) {
        return playCountMap[b] - playCountMap[a];
      })
      .filter(function keepPlayed(gameId) {
        return playCountMap[gameId] > 0;
      });
  }

  function getTagAffinity(playCountMap) {
    const affinity = {};

    Object.keys(recommendationCatalog).forEach(function scoreGame(gameId) {
      const plays = playCountMap[gameId] || 0;
      if (plays <= 0) {
        return;
      }

      recommendationCatalog[gameId].tags.forEach(function scoreTag(tag) {
        affinity[tag] = (affinity[tag] || 0) + plays;
      });
    });

    return affinity;
  }

  function getRecentGameSet(activity) {
    const set = new Set();
    if (!Array.isArray(activity)) {
      return set;
    }

    activity.slice(0, 4).forEach(function addRecent(entry) {
      if (entry && entry.gameId && recommendationCatalog[entry.gameId]) {
        set.add(entry.gameId);
      }
    });
    return set;
  }

  function buildRecommendationReason(gameId, topPlayedIds, playCountMap) {
    const profile = recommendationCatalog[gameId];
    const topPlayedId = topPlayedIds[0] || null;
    const secondPlayedId = topPlayedIds[1] || null;

    if (topPlayedId) {
      const topTags = recommendationCatalog[topPlayedId].tags;
      const sharedWithTop = profile.tags.filter(function keepShared(tag) {
        return topTags.indexOf(tag) !== -1;
      });

      if (sharedWithTop.length > 0) {
        const topName = recommendationCatalog[topPlayedId].label;
        return "Matches your style from " + topName + ".";
      }
    }

    if (secondPlayedId) {
      const secondName = recommendationCatalog[secondPlayedId].label;
      return "Similar pace to " + secondName + ".";
    }

    if ((playCountMap[gameId] || 0) > 0) {
      return "You already enjoy this one."
;
    }

    return "Great fit for your next short session.";
  }

  function getPersonalizedRecommendations(limit) {
    const maxItems = Number.isFinite(limit) ? Math.max(1, Math.floor(limit)) : 3;
    const store = loadScores();
    const playCountMap = getPlayCountMap(store);
    const topPlayedIds = getTopPlayedGameIds(playCountMap);
    const tagAffinity = getTagAffinity(playCountMap);
    const recentGameSet = getRecentGameSet(loadRecentActivity());

    const hasUsageData = topPlayedIds.length > 0;
    const items = Object.keys(recommendationCatalog)
      .map(function mapCandidate(gameId) {
        const profile = recommendationCatalog[gameId];
        const plays = playCountMap[gameId] || 0;
        const affinityScore = profile.tags.reduce(function sum(acc, tag) {
          return acc + (tagAffinity[tag] || 0);
        }, 0);
        const noveltyScore = plays === 0 ? 2 : 0.3;
        const recencyScore = recentGameSet.has(gameId) ? 1.5 : 0;
        const alreadyFavoritePenalty = topPlayedIds[0] === gameId ? 2.2 : 0;
        const score = affinityScore + noveltyScore + recencyScore - alreadyFavoritePenalty;

        return {
          id: gameId,
          label: profile.label,
          href: profile.href,
          difficulty: profile.difficulty,
          plays: plays,
          score: score,
          reason: buildRecommendationReason(gameId, topPlayedIds, playCountMap)
        };
      })
      .sort(function sortCandidates(a, b) {
        return b.score - a.score;
      });

    if (!hasUsageData) {
      return items.slice(0, maxItems).map(function withFirstTimeReason(item) {
        return {
          id: item.id,
          name: item.label,
          href: item.href,
          difficulty: item.difficulty,
          reason: "Start here to build your recommendations."
        };
      });
    }

    return items.slice(0, maxItems).map(function trimFields(item) {
      return {
        id: item.id,
        name: item.label,
        href: item.href,
        difficulty: item.difficulty,
        reason: item.reason
      };
    });
  }

  function resetScores() {
    saveScores(getDefaultStore());
  }

  function getPlayerProfile() {
    return loadProfile();
  }

  function updatePlayerProfile(nextProfile) {
    const current = loadProfile();
    const merged = Object.assign({}, current, nextProfile || {});
    saveProfile(merged);
    return merged;
  }

  function getPlayerStats() {
    return loadPlayerStats();
  }

  function getRecentActivity() {
    return loadRecentActivity();
  }

  initProfileStores();
  globalScope.addEventListener("beforeunload", commitPagePlayTime);

  globalScope.GamePlatform = {
    updateScore: updateScore,
    getLeaderboard: getLeaderboard,
    getPersonalizedRecommendations: getPersonalizedRecommendations,
    resetScores: resetScores,
    getPlayerProfile: getPlayerProfile,
    updatePlayerProfile: updatePlayerProfile,
    getPlayerStats: getPlayerStats,
    getRecentActivity: getRecentActivity,
    addPlayTime: addPlayTime
  };
})(window);

(function setupTheme(globalScope, documentScope) {
  const THEME_KEY = "wgp_theme_v1";

  function getSystemTheme() {
    return globalScope.matchMedia && globalScope.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function getSavedTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "dark" || saved === "light" ? saved : null;
  }

  function getActiveTheme() {
    return documentScope.documentElement.getAttribute("data-theme") || "light";
  }

  function getMoonIconMarkup() {
    return "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\">" +
      "<path d=\"M21 13.02A9 9 0 0 1 10.98 3 7.5 7.5 0 1 0 21 13.02z\"/>" +
      "</svg>";
  }

  function getSunIconMarkup() {
    return "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\">" +
      "<path d=\"M12 4a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0V5a1 1 0 0 1 1-1zm0 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7-4a1 1 0 0 1 0-2h1a1 1 0 1 1 0 2h-1zM4 12a1 1 0 0 1 1-1h1a1 1 0 1 1 0 2H5a1 1 0 0 1-1-1zm11.66 5.66a1 1 0 0 1 1.41 0l.71.71a1 1 0 0 1-1.41 1.41l-.71-.7a1 1 0 0 1 0-1.42zM6.93 6.93a1 1 0 0 1 1.41 0l.71.71A1 1 0 0 1 7.64 9.05l-.7-.71a1 1 0 0 1 0-1.41zm10.14 2.12a1 1 0 0 1 0-1.41l.71-.71a1 1 0 0 1 1.41 1.41l-.7.71a1 1 0 0 1-1.42 0zM6.22 17.78a1 1 0 0 1 0-1.41l.71-.71a1 1 0 0 1 1.41 1.41l-.7.71a1 1 0 0 1-1.42 0z\"/>" +
      "</svg>";
  }

  function updateToggleButtons(theme) {
    const buttons = documentScope.querySelectorAll(".theme-toggle");
    buttons.forEach(function setToggleContent(button) {
      const isDark = theme === "dark";
      button.innerHTML = (isDark ? getSunIconMarkup() : getMoonIconMarkup()) +
        "<span class=\"theme-toggle-text\">" + (isDark ? "Light" : "Dark") + "</span>";
      button.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
      button.setAttribute("title", isDark ? "Light mode" : "Dark mode");
    });
  }

  function applyTheme(theme, persist) {
    const root = documentScope.documentElement;
    root.classList.add("theme-transition");
    root.setAttribute("data-theme", theme);
    updateToggleButtons(theme);

    if (persist) {
      localStorage.setItem(THEME_KEY, theme);
    }

    globalScope.setTimeout(function removeTransitionClass() {
      root.classList.remove("theme-transition");
    }, 280);
  }

  function injectThemeToggle() {
    const navLists = documentScope.querySelectorAll(".nav-links");
    navLists.forEach(function addToggle(navList) {
      if (navList.querySelector(".theme-toggle-item")) {
        return;
      }

      const item = documentScope.createElement("li");
      item.className = "theme-toggle-item";

      const button = documentScope.createElement("button");
      button.type = "button";
      button.className = "theme-toggle";
      item.appendChild(button);
      navList.appendChild(item);

      button.addEventListener("click", function onThemeToggleClick() {
        const nextTheme = getActiveTheme() === "dark" ? "light" : "dark";
        applyTheme(nextTheme, true);
      });
    });
  }

  function initTheme() {
    injectThemeToggle();
    const saved = getSavedTheme();
    applyTheme(saved || getSystemTheme(), false);

    if (!saved && globalScope.matchMedia) {
      const media = globalScope.matchMedia("(prefers-color-scheme: dark)");
      media.addEventListener("change", function onThemePreferenceChange(event) {
        applyTheme(event.matches ? "dark" : "light", false);
      });
    }
  }

  if (documentScope.readyState === "loading") {
    documentScope.addEventListener("DOMContentLoaded", initTheme);
  } else {
    initTheme();
  }
})(window, document);
