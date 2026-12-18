// analyzer.js: the lexical analyzer (filename in; lexemes, tokens and verdict out)

// RULE: only these audio types are accepted
const SUPPORTED_EXTENSIONS = [".mp3", ".wav", ".flac", ".m4a"];

// RULE: a single word from this list rejects the file
const PROHIBITED_WORDS = ["recording", "recordings", "recorded", "lecture", "meeting", "untitled"];

// RULE: these two-word combinations also reject the file
const PROHIBITED_PHRASES = ["voice note", "voice memo", "audio test", "sound test", "ring tone"];

// Matches the "SpotiDownloader.com - " tag at the start, which is not part of the song
const SOURCE_TAG_PATTERN = /^\s*spotidownloader(\.com)?([\s_]+-[\s_]+|(?=\.[a-z0-9]+\s*$)|$)/i;

// Tried top to bottom; "y" = match at this position, "u" = allow \p{L} letters and \p{N} digits
// TOKEN PATTERNS: one regular expression for each kind of lexeme
const LEXEME_PATTERNS = [
  { type: "SEPARATOR", regex: /\s*(?<!\S)-(?!\S)\s*/uy }, // a hyphen standing alone
  { type: "SPACE", regex: /\s+/uy },
  { type: "WORD", regex: /\p{L}[\p{L}\p{M}]*/uy },
  { type: "NUMBER", regex: /\p{N}+/uy },
  { type: "PUNCTUATION", regex: /['’.,&()!?\-]/uy },
  { type: "INVALID_CHARACTER", regex: /./uy } // anything else
];

// Step 1: split the name from the extension at the last dot
function splitFilename(filename) {
  const trimmed = filename.trim();
  const dot = trimmed.lastIndexOf(".");

  if (dot === -1) {
    return { name: trimmed, extension: "" };
  }

  return { name: trimmed.slice(0, dot).trim(), extension: trimmed.slice(dot) };
}

// Step 2: scan the name from left to right and cut it into lexemes
function scan(text) {
  const lexemes = [];
  let position = 0;

  while (position < text.length) {
    for (const pattern of LEXEME_PATTERNS) {
      pattern.regex.lastIndex = position; // start matching here
      const match = pattern.regex.exec(text);

      if (match !== null) {
        lexemes.push({ type: pattern.type, value: match[0] });
        position = pattern.regex.lastIndex; // move past the match
        break;
      }
    }
  }

  return lexemes;
}

// Returns the next lexeme that is a word or a number, or null.
// It does not look past a separator.
function findNext(lexemes, start) {
  for (let i = start + 1; i < lexemes.length; i++) {
    const type = lexemes[i].type;

    if (type === "SEPARATOR") {
      return null;
    }
    if (type === "WORD" || type === "NUMBER") {
      return { index: i, lexeme: lexemes[i] };
    }
  }

  return null;
}

// Step 3: mark recording-related keywords (case-insensitive, whole words)
function markKeywords(lexemes) {
  for (let i = 0; i < lexemes.length; i++) {
    if (lexemes[i].type !== "WORD") {
      continue;
    }

    const word = lexemes[i].value.toLowerCase();
    const next = findNext(lexemes, i);

    // "ringtone" is also caught inside longer words, such as "MyRingtone"
    if (PROHIBITED_WORDS.includes(word) || word.includes("ringtone")) {
      lexemes[i].isKeyword = true;
    }

    if (next !== null) {
      const phrase = word + " " + next.lexeme.value.toLowerCase();

      if (PROHIBITED_PHRASES.includes(phrase)) {
        lexemes[i].isKeyword = true;
        next.lexeme.isKeyword = true;
      }

      if (word === "track" && next.lexeme.type === "NUMBER") {
        lexemes[i].isKeyword = true;
        next.lexeme.isKeyword = true;
      }
    }
  }
}

// Cuts the lexemes into parts wherever there is a separator
function splitIntoParts(lexemes) {
  const parts = [[]];

  // A separator starts a new part (title, artist, and so on)
  for (const lexeme of lexemes) {
    if (lexeme.type === "SEPARATOR") {
      parts.push([]);
    } else {
      parts[parts.length - 1].push(lexeme);
    }
  }

  return parts;
}

function joinText(lexemes) {
  let text = "";

  for (const lexeme of lexemes) {
    text = text + lexeme.value;
  }

  return text.trim();
}

// Adds one part (for example the title) to the token list.
// Keywords and invalid characters become their own tokens.
function addPartTokens(tokens, part, label) {
  let buffer = [];

  function saveBuffer() {
    const text = joinText(buffer);
    if (text !== "") {
      tokens.push({ type: label, value: text });
    }
    buffer = [];
  }

  for (const lexeme of part) {
    if (lexeme.isKeyword) {
      saveBuffer();
      tokens.push({ type: "INVALID_KEYWORD", value: lexeme.value });
    } else if (lexeme.type === "INVALID_CHARACTER") {
      saveBuffer();
      tokens.push({ type: "INVALID_CHARACTER", value: lexeme.value });
    } else {
      buffer.push(lexeme);
    }
  }

  saveBuffer();
}

// The main function: runs every step and returns the result
function analyzeFilename(filename) {
  // normalize() makes accented letters consistent across computers
  const normalized = filename.normalize("NFC");
  const tagMatch = normalized.match(SOURCE_TAG_PATTERN);
  // Remove the downloader tag before analyzing
  const cleanName = normalized.replace(SOURCE_TAG_PATTERN, "");
  const pieces = splitFilename(cleanName);
  const name = pieces.name.replace(/_/g, " ").trim(); // underscores count as spaces
  const extension = pieces.extension;
  // Extension check ignores upper and lower case
  const isSupported = SUPPORTED_EXTENSIONS.includes(extension.toLowerCase());

  // LEXICAL ANALYSIS: scan the name, then flag keywords
  const lexemes = scan(name);
  markKeywords(lexemes);

  // Syntax: name -> [ TRACK_NUMBER SEPARATOR ] TITLE [ SEPARATOR ARTIST ]
  const parts = splitIntoParts(lexemes);
  const firstPart = joinText(parts[0]);
  // A first number is a track number if it starts with 0 or two separators follow
  const hasTrackNumber =
    /^\d+$/.test(firstPart) &&
    (parts.length === 3 || (parts.length === 2 && firstPart.startsWith("0")));

  const labels = hasTrackNumber ? ["TRACK_NUMBER", "TITLE", "ARTIST"] : ["TITLE", "ARTIST"];

  // TOKEN CLASSIFICATION: label each part by its position
  const tokens = [];
  for (let i = 0; i < parts.length; i++) {
    if (i > 0) {
      tokens.push({ type: "SEPARATOR", value: "-" });
    }
    addPartTokens(tokens, parts[i], labels[i] || "ARTIST");
  }

  if (extension !== "") {
    tokens.push({ type: "EXTENSION", value: extension, isBad: !isSupported });
    lexemes.push({ type: "EXTENSION", value: extension });
  }

  // Show the removed tag first, so the analysis explains what happened to it
  if (tagMatch !== null) {
    const tag = { type: "SOURCE_TAG (removed)", value: tagMatch[0].replace(/[\s_-]+$/, "").trim() };
    lexemes.unshift(tag);
    tokens.unshift(tag);
  }

  // Validation: collect every reason for rejection
  const reasons = [];

  if (name === "") {
    reasons.push("The filename is empty.");
  }
  if (!isSupported) {
    reasons.push("Missing or unsupported audio extension.");
  }
  if (name !== "" && !/\p{L}/u.test(name)) {
    reasons.push("The filename has no letters, only numbers or symbols.");
  }
  if (tokens.some(function (token) { return token.type === "INVALID_KEYWORD"; })) {
    reasons.push("Prohibited recording keyword detected.");
  }
  if (tokens.some(function (token) { return token.type === "INVALID_CHARACTER"; })) {
    reasons.push("Unsupported character detected.");
  }
  if (name !== "" && parts.some(function (part) { return joinText(part) === ""; })) {
    reasons.push("Syntax error: a separator is missing text before or after it.");
  }
  if (parts.length > labels.length) {
    reasons.push("Syntax error: too many separators.");
  }

  // VERDICT: valid only if no rule was broken
  const isValid = reasons.length === 0;

  if (isValid) {
    reasons.push("Supported extension, contains letters, no prohibited keywords or characters, and follows the naming pattern.");
  }

  return { filename: filename, cleanName: cleanName, lexemes: lexemes, tokens: tokens, isValid: isValid, reasons: reasons };
}