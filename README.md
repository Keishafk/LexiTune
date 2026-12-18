# LexiTune - A student-developed project for the CS 302 (MCO Finals) requirement, created by Katina Lorraine Rosialda and Kevin Termo of BSCS 3C.

**A Lexical Analyzer for Music/Audio Filenames**

LexiTune checks whether an audio filename follows our lexical and grammar rules. Only files that pass can be played.

> LexiTune checks **filenames only**, not the audio content. It cannot guarantee that a file is an actual song.

## Technologies

HTML, CSS and JavaScript, using the browser's File API and Audio API. 

## How to Run

1. Unzip the project.
2. Double-click `index.html`.
3. Add files or a folder, then click a file to see its analysis.

## Project Structure

```
LexiTune/
├── index.html        Page structure
├── README.md         Project documentation
├── css/style.css     Dark theme and layout
└── js/
    ├── analyzer.js   Lexical analysis and validation
    ├── player.js     Audio playback
    └── main.js       Events, file handling and test cases
```

## Website Features

| Feature | Description |
|---|---|
| Add files | Choose one or more files |
| Add a folder | Choose a folder, including its subfolders |
| Drag and drop | Drop a file or folder onto the drop area |
| File list | Shows each file as VALID (green) or INVALID (red), with a total count |
| Lexical analysis | Shows the selected file's lexemes, tokens, verdict and reason |
| Tag removal | Removes the `SpotiDownloader.com` tag from the start of a name |
| Test cases | **Run Test Cases** shows PASS or FAIL for each sample filename |
| Music player | Play/pause, progress bar, current time, duration and volume |
| Error handling | Shows a message if a file is corrupted or unsupported |
| Responsive design | Works on desktop and mobile screen sizes |

## How the Analyzer Works

1. **Clean:** remove the downloader tag, if any.
2. **Split:** separate the name from the extension at the last dot.
3. **Scan:** treat underscores as spaces, then cut the name into lexemes using regular expressions.
4. **Detect:** flag prohibited keywords.
5. **Classify:** label each part as a token based on its position.
6. **Validate:** check the rules and grammar, then give the verdict and reason.

**Lexical analysis** asks what the pieces are and whether each is allowed. **Syntax validation** asks whether they are in an accepted order.

## Lexemes

| Lexeme type | Meaning | Example |
|---|---|---|
| WORD | Letters, including accented ones | `Multo`, `ROSÉ` |
| NUMBER | Digits | `01` |
| SPACE | Space or underscore (shown as ␣) | `_` |
| SEPARATOR | A hyphen standing alone | ` - ` |
| PUNCTUATION | `' ’ . , & ( ) ! ?` and a hyphen inside a word | `Anti-Hero` |
| INVALID_CHARACTER | Any other symbol | `@`, `#` |
| EXTENSION | Text from the last dot | `.mp3` |

## Tokens

| Token | Meaning |
|---|---|
| TRACK_NUMBER | Leading track number |
| TITLE | Song title |
| ARTIST | Artist name |
| SEPARATOR | Divides the parts |
| EXTENSION | Audio file type |
| INVALID_KEYWORD | Recording or ringtone related word |
| INVALID_CHARACTER | Unsupported symbol |
| SOURCE_TAG (removed) | Downloader website name, ignored in validation |

## Grammar

```
filename  → [ SOURCE_TAG ] name EXTENSION
name      → [ TRACK_NUMBER SEPARATOR ] TITLE [ SEPARATOR ARTIST ]
TITLE     → text
ARTIST    → text
text      → one or more of WORD, NUMBER, PUNCTUATION (spaces allowed between)
SEPARATOR → " - "
EXTENSION → .mp3 | .wav | .flac | .m4a
```

Square brackets mean "optional". A first number is a track number if two separators follow it, or if it starts with 0.

## Validation Rules

1. The name must not be empty.
2. The extension must be `.mp3`, `.wav`, `.flac` or `.m4a`.
3. The name must contain at least one letter.
4. Prohibited words: `recording`, `recordings`, `recorded`, `lecture`, `meeting`, `untitled`, and any word containing `ringtone`.
5. Prohibited phrases: `voice note`, `voice memo`, `audio test`, `sound test`, `ring tone`, and `track` followed by a number.
6. Unsupported characters are not allowed.
7. The name must follow the grammar.
8. Matching ignores letter case, and leading and trailing spaces are trimmed.

## Lexeme and Token Breakdown Examples

### `01 - Multo - Cup of Joe.mp3`

```
Lexemes: NUMBER(01) SEPARATOR(-) WORD(Multo) SEPARATOR(-) WORD(Cup) SPACE(␣) WORD(of) SPACE(␣) WORD(Joe) EXTENSION(.mp3)
Tokens:  TRACK_NUMBER(01) SEPARATOR(-) TITLE(Multo) SEPARATOR(-) ARTIST(Cup of Joe) EXTENSION(.mp3)
Result:  VALID
Reason:  Supported extension, contains letters, no prohibited keywords or characters, and follows the naming pattern.
```

### `Princess_Velasco_-_Ikaw_Nga.mp3`

```
Lexemes: WORD(Princess) SPACE(␣) WORD(Velasco) SEPARATOR(-) WORD(Ikaw) SPACE(␣) WORD(Nga) EXTENSION(.mp3)
Tokens:  TITLE(Princess Velasco) SEPARATOR(-) ARTIST(Ikaw Nga) EXTENSION(.mp3)
Result:  VALID
Reason:  Supported extension, contains letters, no prohibited keywords or characters, and follows the naming pattern.
```

### `SpotiDownloader.com - That's What You Get - Paramore.mp3`

```
Lexemes: SOURCE_TAG(SpotiDownloader.com) WORD(That) PUNCTUATION(') WORD(s) SPACE(␣) WORD(What) SPACE(␣) WORD(You) SPACE(␣) WORD(Get) SEPARATOR(-) WORD(Paramore) EXTENSION(.mp3)
Tokens:  SOURCE_TAG(SpotiDownloader.com) TITLE(That's What You Get) SEPARATOR(-) ARTIST(Paramore) EXTENSION(.mp3)
Result:  VALID
Reason:  Supported extension, contains letters, no prohibited keywords or characters, and follows the naming pattern.
```

### `Classroom Recording.mp3`

```
Lexemes: WORD(Classroom) SPACE(␣) WORD(Recording) EXTENSION(.mp3)
Tokens:  TITLE(Classroom) INVALID_KEYWORD(Recording) EXTENSION(.mp3)
Result:  INVALID
Reason:  Prohibited recording keyword detected.
```

### `618f3287-new_facebook_ringtone_7.mp3`

```
Lexemes: NUMBER(618) WORD(f) NUMBER(3287) PUNCTUATION(-) WORD(new) SPACE(␣) WORD(facebook) SPACE(␣) WORD(ringtone) SPACE(␣) NUMBER(7) EXTENSION(.mp3)
Tokens:  TITLE(618f3287-new facebook) INVALID_KEYWORD(ringtone) TITLE(7) EXTENSION(.mp3)
Result:  INVALID
Reason:  Prohibited recording keyword detected.
```

### `Song@#.mp3`

```
Lexemes: WORD(Song) INVALID_CHARACTER(@) INVALID_CHARACTER(#) EXTENSION(.mp3)
Tokens:  TITLE(Song) INVALID_CHARACTER(@) INVALID_CHARACTER(#) EXTENSION(.mp3)
Result:  INVALID
Reason:  Unsupported character detected.
```

### `Multo - .mp3`

```
Lexemes: WORD(Multo) SEPARATOR(-) EXTENSION(.mp3)
Tokens:  TITLE(Multo) SEPARATOR(-) EXTENSION(.mp3)
Result:  INVALID
Reason:  Syntax error: a separator is missing text before or after it.
```

## Test Cases

These match the **Run Test Cases** button.

### Accepted filenames

| # | Filename | Expected | Actual | Status |
|---|---|---|---|---|
| 1 | `Multo - Cup of Joe.mp3` | VALID | VALID | PASS |
| 2 | `APT - ROSÉ.mp3` | VALID | VALID | PASS |
| 3 | `Tadhana - UDD.mp3` | VALID | VALID | PASS |
| 4 | `Buwan.mp3` | VALID | VALID | PASS |
| 5 | `The Night We Met - Lord Huron.wav` | VALID | VALID | PASS |
| 6 | `Ikaw at Ako - Johnoy Danao.flac` | VALID | VALID | PASS |
| 7 | `Love_Song.mp3` | VALID | VALID | PASS |
| 8 | `01 - Multo - Cup of Joe.mp3` | VALID | VALID | PASS |
| 9 | `Princess_Velasco_-_Ikaw_Nga.mp3` | VALID | VALID | PASS |
| 10 | `SpotiDownloader.com - That's What You Get - Paramore.mp3` | VALID | VALID | PASS |

### Rejected filenames

| # | Filename | Expected | Actual | Status | Reason |
|---|---|---|---|---|---|
| 1 | `Class Recording.mp3` | INVALID | INVALID | PASS | Prohibited recording keyword detected. |
| 2 | `Classroom Recording.mp3` | INVALID | INVALID | PASS | Prohibited recording keyword detected. |
| 3 | `Lecture 01.mp3` | INVALID | INVALID | PASS | Prohibited recording keyword detected. |
| 4 | `Voice Note.mp3` | INVALID | INVALID | PASS | Prohibited recording keyword detected. |
| 5 | `Meeting Audio.mp3` | INVALID | INVALID | PASS | Prohibited recording keyword detected. |
| 6 | `123456.mp3` | INVALID | INVALID | PASS | The filename has no letters, only numbers or symbols. |
| 7 | `!!!.mp3` | INVALID | INVALID | PASS | The filename has no letters, only numbers or symbols. |
| 8 | `.mp3` | INVALID | INVALID | PASS | The filename is empty. |
| 9 | `Multo.exe` | INVALID | INVALID | PASS | Missing or unsupported audio extension. |
| 10 | `Recording of Multo.mp3` | INVALID | INVALID | PASS | Prohibited recording keyword detected. |
| 11 | `Audio Test.wav` | INVALID | INVALID | PASS | Prohibited recording keyword detected. |
| 12 | `Untitled.mp3` | INVALID | INVALID | PASS | Prohibited recording keyword detected. |
| 13 | `Track 01.mp3` | INVALID | INVALID | PASS | Prohibited recording keyword detected. |
| 14 | `Multo - .mp3` | INVALID | INVALID | PASS | Syntax error: a separator is missing text before or after it. |
| 15 | `Song@#.mp3` | INVALID | INVALID | PASS | Unsupported character detected. |
| 16 | `618f3287-new_facebook_ringtone_7.mp3` | INVALID | INVALID | PASS | Prohibited recording keyword detected. |
| 17 | `MyRingtone.mp3` | INVALID | INVALID | PASS | Prohibited recording keyword detected. |

**Result: 27 of 27 tests passed.**

## Known Limitations

- A recording renamed to something like `Multo.mp3` will pass.
- `TITLE` and `ARTIST` are decided by position, so `Princess_Velasco_-_Ikaw_Nga` labels `Princess Velasco` as the title.
- Real songs containing words like "Meeting" or "Ringtone" are rejected.
- Names with other symbols, such as `Ke$ha`, are rejected.
- Only the SpotiDownloader tag is removed.
- The file list is cleared when the page is refreshed.