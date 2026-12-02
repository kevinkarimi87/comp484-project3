const testWrapper = document.querySelector(".test-wrapper");
const testArea = document.querySelector("#test-area");
const originElement = document.querySelector("#origin-text p");
let originText = originElement.textContent;
const resetButton = document.querySelector("#reset");
const theTimer = document.querySelector(".timer");
const wpmDisplay = document.querySelector("#wpm");
const errorDisplay = document.querySelector("#errors");
const scoreList = document.querySelector("#score-list");

// Timer state: [minutes, seconds, hundredths, total hundredths]
let timer = [0, 0, 0, 0];
let interval; // stores the setInterval ID so we can stop it later
let timerRunning = false;
let startTime; // the exact moment typing started

let errorCount = 0; // mistakes made this attempt
let hasTypo = false; // true while the text currently has a typo in it

// SpongeBob quotes to type - one is picked at random on load and on every Start Over
const paragraphs = [
    "The inner machinations of my mind are an enigma.",
    "Oh, these aren't homemade. They were made in a factory. A bomb factory. They're bombs.",
    "We're not cavemen! We have technology.",
    "Stupidity isn't a virus, but it sure is spreading like one.",
    "You never really know the true value of a moment, until it becomes a memory.",
    "I'll have you know that I stubbed my toe last week and only cried for 20 minutes.",
    "Goodbye everyone, I'll remember you all in therapy.",
    "You can't fool me. I listen to public radio!",
    "Well, it's no secret that the best thing about a secret is secretly telling someone your secret, thereby adding another secret to their secret collection of secrets, secretly.",
    "Always follow your heart unless your heart is bad with directions.",
    "Did you smell it? That smell. A kind of smelly smell. The smelly smell that smells... smelly.",
    "I order the food, you cook the food. The customer gets the food. We do that for 40 years, and then we die.",
    "Once upon a time there was an ugly barnacle. He was so ugly that everyone died. The end!",
    "Another day, another migraine."
];

// Pick a random quote (never the same one twice in a row) and show it
function setRandomParagraph() {
    let newText = originText;
    while (newText === originText) {
        let randomIndex = Math.floor(Math.random() * paragraphs.length);
        newText = paragraphs[randomIndex];
    }
    originText = newText;
    originElement.textContent = originText;
}

// Add leading zero to numbers 9 or below (purely for aesthetics):
function leadingZero(time) {
    if (time <= 9) {
        time = "0" + time;
    }
    return time;
}

// Run a standard minute/second/hundredths timer:
function runTimer() {
    // Total hundredths of a second since typing started
    timer[3] = Math.floor((Date.now() - startTime) / 10);

    // Split the total into minutes, seconds, and hundredths
    timer[0] = Math.floor(timer[3] / 6000); // 6000 hundredths = 1 minute
    timer[1] = Math.floor(timer[3] / 100) % 60; // whole seconds, 0-59
    timer[2] = timer[3] % 100; // leftover hundredths, 0-99

    let currentTime = leadingZero(timer[0]) + ":" + leadingZero(timer[1]) + ":" + leadingZero(timer[2]);
    theTimer.textContent = currentTime;
    updateWPM();
}

// Words per minute: (characters / 5) / (seconds / 60)
function updateWPM() {
    let totalSeconds = timer[3] / 100;
    // Wait 1 second so the first few keystrokes don't show a crazy-high WPM
    if (totalSeconds >= 1) {
        let wpm = (testArea.value.length / 5) / (totalSeconds / 60);
        wpmDisplay.textContent = Math.round(wpm);
    }
}

// Match the text entered with the provided text on the page:
function spellCheck() {
    // Ignore changes until a test has actually started (e.g. text pasted before typing)
    if (!timerRunning) {
        return;
    }
    let textEntered = testArea.value;
    // The part of the origin text that's the same length as what's typed so far
    let originTextMatch = originText.substring(0, textEntered.length);

    if (textEntered === originText) {
        // Finished: the whole text matches, so stop the clock
        clearInterval(interval);
        runTimer(); // one last update so the final time and WPM are exact
        testWrapper.style.borderColor = "#4CAF50"; // green
        hasTypo = false;
        testArea.readOnly = true; // lock the box so the finished test can't change
        saveScore();
    } else if (textEntered === originTextMatch) {
        // Correct so far
        testWrapper.style.borderColor = "#65CCF3"; // blue
        hasTypo = false;
    } else {
        // Typo somewhere
        testWrapper.style.borderColor = "#E95D0F"; // orange-red
        // Only count it once per mistake, not on every key while it's still wrong
        if (!hasTypo) {
            errorCount++;
            errorDisplay.textContent = errorCount;
            hasTypo = true;
        }
    }
}

// Start the timer:
function start() {
    let textEnteredLength = testArea.value.length;
    // Only start on the very first keystroke, and only if it isn't already running
    if (textEnteredLength === 0 && !timerRunning) {
        timerRunning = true;
        startTime = Date.now();
        interval = setInterval(runTimer, 10);
    }
}

// Load saved scores from localStorage (or an empty list if there are none yet)
function getScores() {
    let saved = localStorage.getItem("topScores");
    if (saved === null) {
        return [];
    }
    return JSON.parse(saved);
}

// Add this attempt, keep only the top 3 by WPM, and save
function saveScore() {
    let scores = getScores();
    scores.push({
        wpm: Number(wpmDisplay.textContent),
        time: theTimer.textContent,
        errors: errorCount
    });
    scores.sort(function (a, b) {
        return b.wpm - a.wpm; // highest WPM first
    });
    scores = scores.slice(0, 3); // keep only the top 3
    localStorage.setItem("topScores", JSON.stringify(scores));
    showScores();
}

// Show the saved scores on the page
function showScores() {
    let scores = getScores();
    scoreList.innerHTML = "";
    if (scores.length === 0) {
        scoreList.innerHTML = "<li>No scores yet. Finish a test to set one!</li>";
        return;
    }
    scores.forEach(function (score) {
        let item = document.createElement("li");
        item.textContent = score.wpm + " WPM | " + score.time + " | " + score.errors + " errors";
        scoreList.appendChild(item);
    });
}

// Reset everything:
function reset() {
    clearInterval(interval); // stop the clock if it's running
    interval = null;
    timer = [0, 0, 0, 0];
    timerRunning = false; // allows the next keystroke to start a new timer

    testArea.value = ""; // clear what was typed
    theTimer.textContent = "00:00:00"; // reset the display
    testWrapper.style.borderColor = "grey"; // back to the starting border
    errorCount = 0;
    hasTypo = false;
    errorDisplay.textContent = "0";
    wpmDisplay.textContent = "0";
    testArea.readOnly = false; // unlock the box for the next attempt
    testArea.focus(); // put the cursor back in the box
    setRandomParagraph(); // new quote for the next attempt
}

// Event listeners for keyboard input and the reset button:
testArea.addEventListener("keypress", start);
testArea.addEventListener("input", spellCheck);
resetButton.addEventListener("click", reset);

// Block pasting, since this is a typing test
testArea.addEventListener("paste", function (event) {
    event.preventDefault();
});

// Show a random quote as soon as the page loads
setRandomParagraph();
showScores();
