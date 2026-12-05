/* ==========================================================
   script.js - Noy's Jungle
   All the variables, functions and events of the site.
   ========================================================== */

/* ---------- 1. The animals ----------
   Every animal is an object. The cards on the page are built
   from this array with a loop, so adding an animal only means
   adding one more object here. */
var animals = [
    { name: "Lion",       key: "l", sound: "sounds/lion.mp3",       image: "images/lion.jpg",       fact: "A lion's roar can be heard 8 km away." },
    { name: "Elephant",   key: "e", sound: "sounds/elephant.mp3",   image: "images/elephant.jpg",   fact: "Elephants talk with sounds too low for us to hear." },
    { name: "Monkey",     key: "m", sound: "sounds/monkey.mp3",     image: "images/monkey.jpg",     fact: "Chimpanzees use sticks as tools to catch insects." },
    { name: "Frog",       key: "f", sound: "sounds/frog.mp3",       image: "images/frog.jpg",       fact: "Only male frogs croak, to call the females." },
    { name: "Snake",      key: "s", sound: "sounds/snake.mp3",      image: "images/snake.jpg",      fact: "Snakes smell the air with their tongue." },
    { name: "Bear",       key: "b", sound: "sounds/bear.mp3",       image: "images/bear.jpg",       fact: "A bear can smell food from 30 km away." },
    { name: "Kingfisher", key: "k", sound: "sounds/kingfisher.mp3", image: "images/kingfisher.jpg", fact: "A kingfisher dives into the water to catch fish." },
    { name: "Crow",       key: "c", sound: "sounds/crow.mp3",       image: "images/crow.jpg",       fact: "Crows remember the faces of people." }
];

/* ---------- 2. Elements we use often ---------- */
var jungle = document.getElementById("jungle");
var nowPlaying = document.getElementById("nowPlaying");
var musicButton = document.getElementById("musicButton");
var volumeSlider = document.getElementById("volumeSlider");
var startScreen = document.getElementById("startScreen");
var toast = document.getElementById("toast");

/* ---------- 3. Sounds ---------- */
var backgroundMusic = new Audio("sounds/jungle-rhythm.mp3");
backgroundMusic.loop = true;                       // the rhythm repeats forever
backgroundMusic.volume = volumeSlider.value / 100;

var currentAudio = null;   // the animal sound that is playing now
var musicOn = true;        // did the user turn the music on?
var toastTimer = null;

/* ---------- 4. Game state ---------- */
var TOTAL_ROUNDS = 10;
var mode = "explore";      // "explore" or "game"
var game = { round: 0, score: 0, answer: null, waiting: false };


/* ==========================================================
   Building the page
   ========================================================== */

// Creates one card (a <button>) for an animal and returns it
function createCard(animal) {
    var card = document.createElement("button");
    card.type = "button";
    card.className = "animal-card " + animal.key;
    card.dataset.key = animal.key;          // the key is saved on the element itself

    card.innerHTML =
        '<img src="' + animal.image + '" alt="' + animal.name + '">' +
        '<span class="key-badge">' + animal.key.toUpperCase() + '</span>' +
        '<span class="card-text">' +
            '<span class="animal-name">' + animal.name + '</span>' +
            '<span class="play-count" id="count-' + animal.key + '">0 plays</span>' +
        '</span>';

    // click on the card: the same action as pressing its key
    card.addEventListener("click", function () {
        handleKey(this.dataset.key);
    });
    return card;
}

// Builds all the cards with a loop
function buildJungle() {
    for (var i = 0; i < animals.length; i++) {
        jungle.appendChild(createCard(animals[i]));
    }
}


/* ==========================================================
   Playing sounds
   ========================================================== */

// Finds an animal object by its keyboard key (returns null if there is none)
function findAnimal(key) {
    for (var i = 0; i < animals.length; i++) {
        if (animals[i].key === key) {
            return animals[i];
        }
    }
    return null;
}

// Plays the sound of one animal. The previous animal sound stops first.
function playAnimal(animal) {
    if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
    }
    currentAudio = new Audio(animal.sound);

    // the music gets quieter while the animal is heard, and comes back when it ends
    lowerMusic(true);
    currentAudio.addEventListener("ended", function () {
        lowerMusic(false);
    });
    currentAudio.play();
}

// true: music at 30% of the chosen volume, false: back to the chosen volume
function lowerMusic(lower) {
    var chosenVolume = volumeSlider.value / 100;
    backgroundMusic.volume = lower ? chosenVolume * 0.3 : chosenVolume;
}

// Short "pressed" animation: add a class and remove it after 400 ms
function animateCard(key, className) {
    var card = document.querySelector(".animal-card." + key);
    card.classList.add(className);
    setTimeout(function () {
        card.classList.remove(className);
    }, 400);
}

// Adds 1 to the play counter shown on the card
function addPlay(animal) {
    animal.plays = (animal.plays || 0) + 1;
    var counter = document.getElementById("count-" + animal.key);
    counter.textContent = animal.plays + (animal.plays === 1 ? " play" : " plays");
}


/* ==========================================================
   One place that handles a key press or a click
   ========================================================== */

function handleKey(key) {
    var animal = findAnimal(key);

    // a key that does not belong to any animal
    if (animal === null) {
        showToast('No animal on "' + key.toUpperCase() + '". Try: ' + listOfKeys());
        return;
    }

    if (mode === "explore") {
        playAnimal(animal);
        addPlay(animal);
        animateCard(animal.key, "pressed");
        nowPlaying.innerHTML = "🎵 <strong>" + animal.name + ":</strong> " + animal.fact;
    } else {
        checkGuess(animal);
    }
}

// Returns "L, E, M ..." for the message about unknown keys
function listOfKeys() {
    var keys = [];
    for (var i = 0; i < animals.length; i++) {
        keys.push(animals[i].key.toUpperCase());
    }
    return keys.join(", ");
}

// A small message at the bottom of the screen for 2 seconds
function showToast(text) {
    toast.textContent = text;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
        toast.classList.remove("show");
    }, 2000);
}


/* ==========================================================
   "Guess the sound" game
   ========================================================== */

var roundText = document.getElementById("roundText");
var scoreText = document.getElementById("scoreText");
var bestText = document.getElementById("bestText");
var gameMessage = document.getElementById("gameMessage");
var startGameButton = document.getElementById("startGameButton");
var replayButton = document.getElementById("replayButton");

/* ****************************************************************
   ELEMENT NOT LEARNED IN CLASS: localStorage
   localStorage is storage inside the browser that keeps data even
   after the page is closed or refreshed.
   - localStorage.setItem(name, value) saves a value (as text).
   - localStorage.getItem(name) reads it back (null if it was never saved).
   Here it keeps the best score of the game, so the record is still
   there the next time the player visits the site.
   try...catch is used because some browsers block storage
   (for example in private mode), and then the site still works.
   **************************************************************** */
function loadBestScore() {
    try {
        return Number(localStorage.getItem("jungleBestScore")) || 0;
    } catch (error) {
        return 0;
    }
}

function saveBestScore(score) {
    try {
        localStorage.setItem("jungleBestScore", score);
    } catch (error) {
        // storage is blocked: the record is kept only until the page is closed
    }
}

var bestScore = loadBestScore();
bestText.textContent = bestScore;

function updateGameStats() {
    roundText.textContent = game.round + "/" + TOTAL_ROUNDS;
    scoreText.textContent = game.score;
    bestText.textContent = bestScore;
}

function startGame() {
    game.round = 0;
    game.score = 0;
    startGameButton.textContent = "Restart";
    nextRound();
}

// Picks a random animal (not the same as the last one) and plays its sound
function nextRound() {
    if (game.round === TOTAL_ROUNDS) {
        endGame();
        return;
    }
    var previous = game.answer;
    do {
        game.answer = animals[Math.floor(Math.random() * animals.length)];
    } while (game.answer === previous);

    game.round++;
    game.waiting = true;
    replayButton.disabled = false;
    updateGameStats();
    gameMessage.textContent = "Who makes this sound? Click the animal or press its key.";
    playAnimal(game.answer);
}

function checkGuess(animal) {
    if (!game.waiting) {
        showToast('Press "Start game" to begin.');
        return;
    }
    game.waiting = false;
    replayButton.disabled = true;

    if (animal === game.answer) {
        game.score++;
        animateCard(animal.key, "correct");
        gameMessage.textContent = "✅ Correct! It was the " + animal.name + ".";
    } else {
        animateCard(animal.key, "wrong");
        animateCard(game.answer.key, "correct");
        gameMessage.textContent = "❌ Not this time. It was the " + game.answer.name + ".";
    }
    updateGameStats();
    setTimeout(nextRound, 1600);   // a short pause before the next sound
}

function endGame() {
    var text = "Game over! You got " + game.score + " out of " + TOTAL_ROUNDS + ".";
    if (game.score > bestScore) {
        bestScore = game.score;
        saveBestScore(bestScore);
        text += " 🏆 A new record!";
    }
    game.answer = null;
    replayButton.disabled = true;
    startGameButton.textContent = "Play again";
    updateGameStats();
    gameMessage.textContent = text;
}

// Switches between "Explore" and "Guess the sound"
function setMode(newMode) {
    mode = newMode;
    var tabs = document.querySelectorAll(".tab");
    for (var i = 0; i < tabs.length; i++) {
        tabs[i].classList.toggle("active", tabs[i].dataset.mode === newMode);
    }
    document.getElementById("gamePanel").hidden = (newMode !== "game");
    document.body.classList.toggle("game-mode", newMode === "game");

    // leaving the game in the middle stops it
    game.waiting = false;
    game.answer = null;
    replayButton.disabled = true;
    startGameButton.textContent = "Start game";
    gameMessage.textContent = "Listen to a sound and pick the animal that made it.";
}


/* ==========================================================
   Background music
   ========================================================== */

function startMusic() {
    if (!musicOn) {
        return;
    }
    // play() returns a Promise: it fails when the browser blocks sound
    // before the user clicked anything, so we ask the user to enter first
    backgroundMusic.play().catch(function () {
        startScreen.hidden = false;
    });
}

function toggleMusic() {
    musicOn = !musicOn;
    if (musicOn) {
        backgroundMusic.play();
        musicButton.textContent = "🔊";
    } else {
        backgroundMusic.pause();
        musicButton.textContent = "🔇";
    }
    musicButton.setAttribute("aria-pressed", String(musicOn));
}


/* ==========================================================
   Events
   ========================================================== */

// the music starts when the page finishes loading
window.addEventListener("load", startMusic);

// the "Enter the jungle" button (only when the music was blocked)
document.getElementById("enterButton").addEventListener("click", function () {
    startScreen.hidden = true;
    backgroundMusic.play();
});

// keyboard: every key goes to handleKey
document.addEventListener("keydown", function (event) {
    // ignore: a key that is held down, shortcuts (Ctrl / Cmd), and keys
    // like Shift or Enter (their name is longer than one letter)
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.key.length !== 1) {
        return;
    }
    if (!startScreen.hidden) {      // the first key also opens the jungle
        startScreen.hidden = true;
        backgroundMusic.play();
    }
    handleKey(event.key.toLowerCase());
});

musicButton.addEventListener("click", toggleMusic);

volumeSlider.addEventListener("input", function () {
    backgroundMusic.volume = this.value / 100;
});

// mode tabs
var tabButtons = document.querySelectorAll(".tab");
for (var t = 0; t < tabButtons.length; t++) {
    tabButtons[t].addEventListener("click", function () {
        setMode(this.dataset.mode);
    });
}

startGameButton.addEventListener("click", startGame);

replayButton.addEventListener("click", function () {
    if (game.answer) {
        playAnimal(game.answer);
    }
});


/* ---------- start ---------- */
buildJungle();
