// player.js: plays audio with the browser's Audio API

const audio = document.getElementById("audio");
const playButton = document.getElementById("play-button");
const progressBar = document.getElementById("progress-bar");
const volumeBar = document.getElementById("volume-bar");
const currentTimeText = document.getElementById("current-time");
const durationText = document.getElementById("duration");
const songTitle = document.getElementById("song-title");
const playerMessage = document.getElementById("player-message");

let songAddress = ""; // temporary local address of the loaded file

// Turns seconds into minutes:seconds, for example 75 -> 1:15
function formatTime(seconds) {
  if (!Number.isFinite(seconds)) {
    return "0:00";
  }

  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return minutes + ":" + String(rest).padStart(2, "0");
}

// main.js calls this only for files that passed validation
function loadSong(file, title) {
  if (songAddress !== "") {
    URL.revokeObjectURL(songAddress); // free the previous file
  }

  songAddress = URL.createObjectURL(file);
  // Give the audio element the selected file
  audio.src = songAddress;

  songTitle.textContent = title;
  playerMessage.textContent = "";
  currentTimeText.textContent = "0:00";
  durationText.textContent = "0:00";
  progressBar.value = 0;
  playButton.textContent = "Play";
  playButton.disabled = false;
  progressBar.disabled = false;
}

// Disables the controls when a file cannot be played
function showPlayerError() {
  playerMessage.textContent = "This file cannot be played. It may be corrupted or not supported by your browser.";
  playButton.textContent = "Play";
  playButton.disabled = true;
  progressBar.disabled = true;
}

// Play and Pause button
playButton.addEventListener("click", function () {
  if (audio.paused) {
    // play() reports failure later, so we attach .catch() to handle it
    audio.play().catch(function (error) {
      // AbortError only means another song was chosen in the meantime
      if (error.name !== "AbortError") {
        showPlayerError();
      }
    });
  } else {
    audio.pause();
  }
});

audio.addEventListener("play", function () {
  playButton.textContent = "Pause";
});

audio.addEventListener("pause", function () {
  playButton.textContent = "Play";
});

// Show the song length once the file is read
audio.addEventListener("loadedmetadata", function () {
  durationText.textContent = formatTime(audio.duration);
});

// Move the progress bar while the song plays
audio.addEventListener("timeupdate", function () {
  currentTimeText.textContent = formatTime(audio.currentTime);

  if (audio.duration > 0) {
    progressBar.value = (audio.currentTime / audio.duration) * 100;
  }
});

audio.addEventListener("error", showPlayerError);

// Dragging the progress bar jumps to that point
progressBar.addEventListener("input", function () {
  if (Number.isFinite(audio.duration)) {
    audio.currentTime = (progressBar.value / 100) * audio.duration;
  }
});

// Volume slider
volumeBar.addEventListener("input", function () {
  audio.volume = volumeBar.value;
});