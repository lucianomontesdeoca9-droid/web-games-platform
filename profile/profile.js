(function profilePage(documentScope, windowScope) {
  const profileApi = windowScope.GamePlatform;
  if (!profileApi) {
    return;
  }

  const DEFAULT_AVATAR = "avatar-1";
  const avatarMap = {
    "avatar-1": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M7.2 9h9.6c2.65 0 4.8 2.15 4.8 4.8v.4a3.8 3.8 0 0 1-3.8 3.8h-1.3l-1.4-2H8.9l-1.4 2H6.2a3.8 3.8 0 0 1-3.8-3.8v-.4C2.4 11.15 4.55 9 7.2 9zm1.3 3a1.3 1.3 0 1 0 0 2.6h.2V15a1 1 0 1 0 2 0v-.4h2.6v.4a1 1 0 1 0 2 0v-.4h.2a1.3 1.3 0 1 0 0-2.6H8.5zM9 7a3 3 0 0 1 6 0v1H9V7z\"/></svg>",
    "avatar-2": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M4 8c0-2.2 1.8-4 4-4h8c2.2 0 4 1.8 4 4v.3c0 1.9-1.3 3.5-3 3.9V14c0 3.3-2.7 6-6 6h-1a6 6 0 0 1-6-6V8zm10.5 3.6c.8-.2 1.5-.8 1.5-1.6V8a2 2 0 0 0-2-2h-1v2.2c0 1.6-.8 2.8-2 3.4h3.5zM8.8 13H10a2 2 0 0 1 2 2v1h-1a4 4 0 0 1-4-4v-.2L8.8 13z\"/></svg>",
    "avatar-3": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M13.5 2 4 11.5l6 1L12 18l2-5.5 6-1L13.5 2zm-2.1 15.9 2.7-.8-1 2.7-1.7-1.9z\"/></svg>",
    "avatar-4": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 2.4A7.6 7.6 0 1 1 4.4 12 7.6 7.6 0 0 1 12 4.4zm0 3.4a4.2 4.2 0 1 0 4.2 4.2A4.2 4.2 0 0 0 12 7.8zm0 2.4a1.8 1.8 0 1 1-1.8 1.8 1.8 1.8 0 0 1 1.8-1.8z\"/></svg>",
    "avatar-5": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M13 2 5 13h5l-1 9 8-11h-5l1-9z\"/></svg>",
    "avatar-6": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M9.2 4a4.2 4.2 0 0 0-4.2 4.2v1.2A3.6 3.6 0 0 0 6.8 16H8v2h2v-2h2v2h2v-2h1.2a3.6 3.6 0 0 0 1.8-6.6V8.2A4.2 4.2 0 0 0 12.8 4h-3.6zm.2 2h3.2A2.2 2.2 0 0 1 15 8.2V9h-1v2h2.2a1.6 1.6 0 0 1 0 3.2H7.8a1.6 1.6 0 0 1 0-3.2H10V9H9V8.2A2.2 2.2 0 0 1 9.4 6z\"/></svg>"
  };

  const usernameTitle = documentScope.getElementById("profileUsernameTitle");
  const joinDateNode = documentScope.getElementById("profileJoinDate");
  const totalPlayTimeNode = documentScope.getElementById("profileTotalPlayTime");
  const avatarDisplay = documentScope.getElementById("profileAvatarDisplay");

  const statGamesPlayed = documentScope.getElementById("statGamesPlayed");
  const statBestScore = documentScope.getElementById("statBestScore");
  const statAverageScore = documentScope.getElementById("statAverageScore");
  const statTotalPlayTime = documentScope.getElementById("statTotalPlayTime");
  const statFavoriteGame = documentScope.getElementById("statFavoriteGame");
  const statAchievements = documentScope.getElementById("statAchievements");

  const activityList = documentScope.getElementById("recentActivityList");

  const settingsForm = documentScope.getElementById("profileSettingsForm");
  const usernameInput = documentScope.getElementById("profileUsernameInput");
  const avatarUploadInput = documentScope.getElementById("profileAvatarUpload");
  const avatarFileNameNode = documentScope.getElementById("profileAvatarFileName");
  const themeSelect = documentScope.getElementById("profileThemeSelect");
  const saveStatus = documentScope.getElementById("profileSaveStatus");
  const saveButton = settingsForm ? settingsForm.querySelector("button[type=\"submit\"]") : null;

  if (
    !usernameTitle ||
    !joinDateNode ||
    !totalPlayTimeNode ||
    !avatarDisplay ||
    !statGamesPlayed ||
    !statBestScore ||
    !statAverageScore ||
    !statTotalPlayTime ||
    !statFavoriteGame ||
    !statAchievements ||
    !activityList ||
    !settingsForm ||
    !usernameInput ||
    !avatarUploadInput ||
    !avatarFileNameNode ||
    !themeSelect ||
    !saveStatus ||
    !saveButton
  ) {
    return;
  }

  let selectedAvatar = "avatar-1";
  let saveProgressNode = null;
  let saveTimeoutId = null;
  const AVATAR_FILE_NAME_STORAGE_KEY = "wgp_avatar_filename_v1";

  function isImageAvatar(value) {
    return typeof value === "string" && value.indexOf("data:image/") === 0;
  }

  function renderAvatarDisplay() {
    if (isImageAvatar(selectedAvatar)) {
      avatarDisplay.innerHTML = "<img src=\"" + selectedAvatar + "\" alt=\"Profile avatar\" />";
      return;
    }

    const iconMarkup = avatarMap[selectedAvatar] || avatarMap[DEFAULT_AVATAR];
    avatarDisplay.innerHTML = iconMarkup;
  }

  function formatDate(isoDate) {
    const parsed = new Date(isoDate);
    if (Number.isNaN(parsed.getTime())) {
      return "-";
    }

    return parsed.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "2-digit"
    });
  }

  function formatPlayTime(seconds) {
    const totalSeconds = Math.max(0, Math.round(seconds || 0));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);

    if (hours > 0) {
      return hours + "h " + String(minutes).padStart(2, "0") + "m";
    }

    return minutes + "m";
  }

  function formatRelativeTime(isoDate) {
    const parsed = new Date(isoDate);
    if (Number.isNaN(parsed.getTime())) {
      return "now";
    }

    const diffMs = Date.now() - parsed.getTime();
    const diffMinutes = Math.max(1, Math.floor(diffMs / 60000));

    if (diffMinutes < 60) {
      return diffMinutes + "m ago";
    }

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) {
      return diffHours + "h ago";
    }

    const diffDays = Math.floor(diffHours / 24);
    return diffDays + "d ago";
  }

  function setAvatarSelection(avatarId) {
    if (isImageAvatar(avatarId)) {
      selectedAvatar = avatarId;
    } else {
      selectedAvatar = avatarMap[avatarId] ? avatarId : DEFAULT_AVATAR;
    }

    const options = documentScope.querySelectorAll(".avatar-option");
    options.forEach(function updateOptionState(option) {
      const isActive = !isImageAvatar(selectedAvatar) && option.dataset.avatar === selectedAvatar;
      option.classList.toggle("active", isActive);
      option.setAttribute("aria-pressed", String(isActive));
    });

    renderAvatarDisplay();

    if (!isImageAvatar(selectedAvatar)) {
      avatarFileNameNode.textContent = "No file selected.";
      windowScope.localStorage.removeItem(AVATAR_FILE_NAME_STORAGE_KEY);
    }
  }

  function renderAvatarPresetIcons() {
    const options = documentScope.querySelectorAll(".avatar-option");
    options.forEach(function fillIcon(option) {
      const avatarId = option.dataset.avatar || DEFAULT_AVATAR;
      option.innerHTML = avatarMap[avatarId] || avatarMap[DEFAULT_AVATAR];
    });
  }

  function renderStats() {
    const stats = profileApi.getPlayerStats ? profileApi.getPlayerStats() : null;
    if (!stats) {
      return;
    }

    statGamesPlayed.textContent = String(stats.gamesPlayed || 0);
    statBestScore.textContent = String(stats.bestScore || 0);
    statAverageScore.textContent = String(stats.averageScore || 0);
    statTotalPlayTime.textContent = formatPlayTime(stats.totalPlayTime || 0);
    statFavoriteGame.textContent = stats.favoriteGame || "-";
    statAchievements.textContent = String(stats.achievementsUnlocked || 0);

    totalPlayTimeNode.textContent = formatPlayTime(stats.totalPlayTime || 0);
  }

  function renderActivity() {
    const activity = profileApi.getRecentActivity ? profileApi.getRecentActivity() : [];
    activityList.innerHTML = "";

    if (!activity || activity.length === 0) {
      const empty = documentScope.createElement("p");
      empty.className = "activity-empty";
      empty.textContent = "No activity yet. Play a game to build your history.";
      activityList.appendChild(empty);
      return;
    }

    activity.slice(0, 10).forEach(function renderItem(item) {
      const li = documentScope.createElement("li");
      li.className = "activity-item";

      const text = documentScope.createElement("span");
      text.className = "activity-item-text";
      text.textContent = item.text;

      const time = documentScope.createElement("span");
      time.className = "activity-item-time";
      time.textContent = formatRelativeTime(item.timestamp);

      li.appendChild(text);
      li.appendChild(time);
      activityList.appendChild(li);
    });
  }

  function renderProfileHeader() {
    const profile = profileApi.getPlayerProfile ? profileApi.getPlayerProfile() : null;
    if (!profile) {
      return;
    }

    usernameTitle.textContent = profile.username || "Player1";
    joinDateNode.textContent = formatDate(profile.joinDate);
    usernameInput.value = profile.username || "Player1";
    themeSelect.value = profile.preferredTheme || "light";
    setAvatarSelection(profile.avatar || "avatar-1");

    if (isImageAvatar(profile.avatar || "")) {
      avatarFileNameNode.textContent = windowScope.localStorage.getItem(AVATAR_FILE_NAME_STORAGE_KEY) || "Custom avatar image";
    }
  }

  function getOrCreateSaveProgressBar() {
    if (saveProgressNode) {
      return saveProgressNode;
    }

    const progress = documentScope.createElement("div");
    progress.className = "profile-save-progress";
    progress.setAttribute("aria-hidden", "true");

    const bar = documentScope.createElement("span");
    bar.className = "profile-save-progress__bar";

    progress.appendChild(bar);
    documentScope.body.appendChild(progress);
    saveProgressNode = progress;
    return progress;
  }

  function startSaveProgress() {
    const progress = getOrCreateSaveProgressBar();
    const bar = progress.querySelector(".profile-save-progress__bar");
    if (!bar) {
      return;
    }

    bar.style.transition = "none";
    bar.style.width = "0";
    progress.classList.add("active");
    void bar.offsetWidth;
    bar.style.transition = "width 3s linear";
    bar.style.width = "100%";
  }

  function finishSaveProgress() {
    if (!saveProgressNode) {
      return;
    }

    const bar = saveProgressNode.querySelector(".profile-save-progress__bar");
    saveProgressNode.classList.remove("active");
    if (!bar) {
      return;
    }

    bar.style.transition = "none";
    bar.style.width = "0";
  }

  function saveProfileNow() {
    const nextUsername = usernameInput.value.trim() || "Player1";
    const nextTheme = themeSelect.value === "dark" ? "dark" : "light";

    if (profileApi.updatePlayerProfile) {
      profileApi.updatePlayerProfile({
        username: nextUsername,
        avatar: selectedAvatar,
        preferredTheme: nextTheme
      });
    }

    windowScope.localStorage.setItem("wgp_theme_v1", nextTheme);
    documentScope.documentElement.setAttribute("data-theme", nextTheme);

    usernameTitle.textContent = nextUsername;
    saveStatus.textContent = "Profile saved successfully.";
    saveStatus.classList.add("saved");
    settingsForm.classList.remove("is-saving");
    saveButton.disabled = false;
    finishSaveProgress();
    saveTimeoutId = null;

    windowScope.setTimeout(function clearStatus() {
      saveStatus.textContent = "";
      saveStatus.classList.remove("saved");
    }, 1700);
  }

  function initAvatarEvents() {
    const options = documentScope.querySelectorAll(".avatar-option");
    options.forEach(function wireOption(option) {
      option.addEventListener("click", function onAvatarPick() {
        setAvatarSelection(option.dataset.avatar || DEFAULT_AVATAR);
        avatarUploadInput.value = "";
      });
    });

    avatarUploadInput.addEventListener("change", function onAvatarUpload(event) {
      const input = event.target;
      if (!input || !input.files || input.files.length === 0) {
        return;
      }

      const file = input.files[0];
      if (!file.type || file.type.indexOf("image/") !== 0) {
        saveStatus.textContent = "Please upload a valid image file.";
        saveStatus.classList.remove("saved");
        avatarFileNameNode.textContent = "Invalid file type.";
        return;
      }

      avatarFileNameNode.textContent = file.name;
      windowScope.localStorage.setItem(AVATAR_FILE_NAME_STORAGE_KEY, file.name);

      const reader = new FileReader();
      reader.onload = function onReaderLoad(loadEvent) {
        const result = loadEvent.target && loadEvent.target.result;
        if (typeof result !== "string") {
          return;
        }

        selectedAvatar = result;
        renderAvatarDisplay();
        const iconButtons = documentScope.querySelectorAll(".avatar-option");
        iconButtons.forEach(function clearSelection(button) {
          button.classList.remove("active");
          button.setAttribute("aria-pressed", "false");
        });
      };
      reader.readAsDataURL(file);
    });
  }

  settingsForm.addEventListener("submit", function onSubmit(event) {
    event.preventDefault();

    if (saveTimeoutId !== null) {
      return;
    }

    saveStatus.textContent = "Saving profile...";
    saveStatus.classList.remove("saved");
    settingsForm.classList.add("is-saving");
    saveButton.disabled = true;
    startSaveProgress();

    saveTimeoutId = windowScope.setTimeout(function handleDelayedSave() {
      saveProfileNow();
    }, 3000);
  });

  renderAvatarPresetIcons();
  renderProfileHeader();
  renderStats();
  renderActivity();
  initAvatarEvents();
})(document, window);
