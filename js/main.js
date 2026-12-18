// main.js: connects the page to analyzer.js and player.js

const fileInput = document.getElementById("file-input");
const folderInput = document.getElementById("folder-input");
const dropZone = document.getElementById("drop-zone");
const testButton = document.getElementById("test-button");
const fileList = document.getElementById("file-list");
const summary = document.getElementById("summary");

let totalFiles = 0;
let validFiles = 0;

// textContent (not innerHTML) keeps filenames from being read as HTML
function createElement(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  return element;
}

// Draws the lexeme or token boxes on the page
function showTokens(containerId, items) {
  const container = document.getElementById(containerId);
  container.textContent = ""; // clear old content

  for (const item of items) {
    let className = "token";

    if (item.isBad || item.isKeyword || item.type.startsWith("INVALID")) {
      className = "token invalid";
    }

    const value = item.type === "SPACE" ? "␣" : item.value;
    container.appendChild(createElement("span", item.type + ": " + value, className));
  }
}

// Fills the Lexical Analysis panel
function showAnalysis(result) {
  document.getElementById("analysis-filename").textContent = result.filename;
  showTokens("lexeme-list", result.lexemes);
  showTokens("token-list", result.tokens);

  const verdict = document.getElementById("result");
  verdict.textContent = result.isValid ? "VALID" : "INVALID";
  verdict.className = result.isValid ? "valid" : "invalid";

  document.getElementById("reason").textContent = "Reason: " + result.reasons.join(" ");
}

// Runs when a file in the list is clicked
function selectFile(item, file, result) {
  const previous = fileList.querySelector(".selected");

  if (previous !== null) {
    previous.classList.remove("selected");
  }

  item.classList.add("selected");
  showAnalysis(result);

  // Only valid files ever reach the player
  if (result.isValid) {
    const titles = result.tokens
      .filter(function (token) { return token.type === "TITLE"; })
      .map(function (token) { return token.value; });

    loadSong(file, titles.join(" "));
  }
}

// Analyzes one file and adds it to the file list
function addFile(file) {
  const result = analyzeFilename(file.name);
  const status = result.isValid ? "valid" : "invalid";

  const item = document.createElement("li");
  item.tabIndex = 0; // lets the keyboard reach the item
  item.appendChild(createElement("div", result.cleanName, ""));
  item.appendChild(createElement("strong", status.toUpperCase(), status));

  item.addEventListener("click", function () {
    selectFile(item, file, result);
  });

  item.addEventListener("keydown", function (event) {
    if (event.key === "Enter") {
      selectFile(item, file, result);
    }
  });

  fileList.appendChild(item);

  totalFiles = totalFiles + 1;
  if (result.isValid) {
    validFiles = validFiles + 1;
  }
  summary.textContent = totalFiles + " file(s): " + validFiles + " valid, " + (totalFiles - validFiles) + " invalid. Click a file to see its analysis.";
}

function handleChosenFiles(event) {
  for (const file of event.target.files) {
    addFile(file);
  }

  event.target.value = ""; // allows choosing the same file again
}

fileInput.addEventListener("change", handleChosenFiles);
folderInput.addEventListener("change", handleChosenFiles);

// ----- Drag and drop -----

function showFolderError() {
  summary.textContent = "This browser could not read the dropped folder. Please use Choose Folder.";
}

// Reads a dropped folder, including the folders inside it
function readFolder(folder) {
  const reader = folder.createReader();

  function readNextBatch() {
    reader.readEntries(function (entries) {
      if (entries.length === 0) {
        return; // nothing left
      }

      for (const entry of entries) {
        if (entry.isDirectory) {
          readFolder(entry);
        } else {
          entry.file(addFile, showFolderError);
        }
      }

      readNextBatch(); // the browser gives the entries in groups
    }, showFolderError);
  }

  readNextBatch();
}

// Reads a dropped folder in Chrome and Edge; "await" waits for the browser to finish a step
async function readHandle(handle) {
  if (handle.kind === "file") {
    addFile(await handle.getFile());
  } else {
    for await (const child of handle.values()) {
      await readHandle(child); // a folder inside a folder is read the same way
    }
  }
}

// Stops the browser from opening a file that is dropped on the page
window.addEventListener("dragover", function (event) {
  event.preventDefault();
});

window.addEventListener("drop", function (event) {
  event.preventDefault();
});

dropZone.addEventListener("dragover", function () {
  dropZone.classList.add("dragging");
});

dropZone.addEventListener("dragleave", function () {
  dropZone.classList.remove("dragging");
});

// Handles dropped files and folders
dropZone.addEventListener("drop", function (event) {
  event.preventDefault();
  dropZone.classList.remove("dragging");

  for (const item of event.dataTransfer.items) {
    if (item.kind !== "file") {
      continue;
    }

    const entry = item.webkitGetAsEntry();

    if (entry !== null && entry.isDirectory) {
      if (item.getAsFileSystemHandle) {
        item.getAsFileSystemHandle().then(readHandle).catch(showFolderError);
      } else {
        readFolder(entry); // other browsers, such as Firefox
      }
    } else {
      addFile(item.getAsFile());
    }
  }
});

// ----- Test cases -----

// Filenames that should be VALID
const ACCEPTED_TESTS = [
  "Multo - Cup of Joe.mp3",
  "APT - ROSÉ.mp3",
  "Tadhana - UDD.mp3",
  "Buwan.mp3",
  "The Night We Met - Lord Huron.wav",
  "Ikaw at Ako - Johnoy Danao.flac",
  "Love_Song.mp3",
  "01 - Multo - Cup of Joe.mp3",
  "Princess_Velasco_-_Ikaw_Nga.mp3",
  "SpotiDownloader.com - That's What You Get - Paramore.mp3"
];

// Filenames that should be INVALID
const REJECTED_TESTS = [
  "Class Recording.mp3",
  "Classroom Recording.mp3",
  "Lecture 01.mp3",
  "Voice Note.mp3",
  "Meeting Audio.mp3",
  "123456.mp3",
  "!!!.mp3",
  ".mp3",
  "Multo.exe",
  "Recording of Multo.mp3",
  "Audio Test.wav",
  "Untitled.mp3",
  "Track 01.mp3",
  "Multo - .mp3",
  "Song@#.mp3",
  "618f3287-new_facebook_ringtone_7.mp3",
  "MyRingtone.mp3"
];

// Compares each expected result with the analyzer result
function runTests() {
  const testList = document.getElementById("test-list");
  testList.textContent = "";
  let passed = 0;

  function runGroup(filenames, expected) {
    for (const filename of filenames) {
      const result = analyzeFilename(filename);
      const isPass = result.isValid === expected;

      if (isPass) {
        passed = passed + 1;
      }

      const text = (isPass ? "PASS" : "FAIL") + " | " + filename + " | expected " +
        (expected ? "VALID" : "INVALID") + ", got " + (result.isValid ? "VALID" : "INVALID");

      testList.appendChild(createElement("li", text, isPass ? "valid" : "invalid"));
    }
  }

  runGroup(ACCEPTED_TESTS, true);
  runGroup(REJECTED_TESTS, false);

  const total = ACCEPTED_TESTS.length + REJECTED_TESTS.length;
  document.getElementById("test-summary").textContent = passed + " of " + total + " tests passed.";
  document.getElementById("test-section").hidden = false;
}

testButton.addEventListener("click", runTests);