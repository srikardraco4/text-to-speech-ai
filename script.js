const textInput = document.getElementById('text-input');
const voiceSelect = document.getElementById('voice-select');
const speakButton = document.getElementById('speak-button');
const wordByWordToggle = document.getElementById('word-by-word-toggle');
const themeToggle = document.getElementById('theme-toggle');
const cutToggle = document.getElementById('cut-toggle');
const speakOnTypeToggle = document.getElementById('speak-on-type-toggle');

let synth = window.speechSynthesis;
let voices = [];
let isSpeakingWordByWord = false;
let isCutEnabled = false;
let isSpeakOnTypeEnabled = false; // New variable for speak on type
let currentUtterance = null;

const shorthandMap = {
    "idk": "I don't know",
    "brb": "be right back",
    "lol": "laughing out loud",
    "btw": "by the way",
    "g2g": "got to go",
    "ttyl": "talk to you later",
    "np": "no problem",
    "omg": "oh my god",
    "imo": "in my opinion",
    "afk": "away from keyboard",
    "afai": "As far as I know",
    "aka": "Also known as",
    "asap": "As soon as possible",
    "atm": "At the moment",
    "brb": "Be right back",
    "brt": "Be right there",
    "btw": "By the way",
    "bff": "Best friends forever",
    "byob": "Bring your own beer/bottle",
    "cba": "Can't be bothered",
    "cu": "See you",
    "dkdc": "Don't know, don't care",
    "dm": "Direct message",
    "eta": "Estimated time of arrival",
    "fya": "For your action",
    "fyi": "For your information",
    "fwiw": "For what it's worth",
    "g2g": "Got to go",
    "hbu": "How about you",
    "hmu": "Hit me up",
    "ily": "I love you",
    "imho": "In my humble opinion",
    "irl": "In real life",
    "jk": "Just kidding",
    "jic": "Just in case",
    "lmfao": "Laughing my freaking ass off",
    "l8r": "Later",
    "nbd": "No big deal",
    "ngl": "Not gonna lie",
    "ofc": "Of course",
    "omw": "On my way",
    "ootd": "Outfit of the day",
    "otoh": "On the other hand",
    "pov": "Point of view",
    "rofl": "Rolling on the floor laughing",
    "so": "Significant other",
    "ttfn": "Ta-ta for now",
    "tty": "Talk to you",
    "w/e": "Whatever",
    "w/o": "Without",
    "yolo": "You only live once"
};

function populateVoiceList() {
    voices = synth.getVoices();
    voiceSelect.innerHTML = ''; // Clear existing options
    voices.forEach(voice => {
        const option = document.createElement('option');
        option.textContent = `${voice.name} (${voice.lang})`;
        option.setAttribute('data-lang', voice.lang);
        option.setAttribute('data-name', voice.name);
        voiceSelect.appendChild(option);
    });
}

populateVoiceList();
if (synth.onvoiceschanged !== undefined) {
    synth.onvoiceschanged = populateVoiceList;
}

speakButton.addEventListener('click', () => {
    speakText(textInput.value);
});


let previousText = '';

textInput.addEventListener('keyup', (event) => {
    if (isSpeakOnTypeEnabled) {
        const currentText = textInput.value;

        // Do not speak on backspace
        if (event.key === 'Backspace') {
            previousText = currentText;
            return;
        }

        // Only speak if text has changed and a word boundary is detected
        if (currentText.length > previousText.length) {
            const lastChar = currentText[currentText.length - 1];
            // Check for space or punctuation as a word boundary
            if (/\s|[.,!?;]$/.test(lastChar)) {
                const words = currentText.split(/\s+/).filter(word => word.length > 0);
                if (words.length > 0) {
                    const lastWord = words[words.length - 1];
                    speakText(lastWord, true);
                }
            }
        }
        previousText = currentText;
    }
});

function speakText(text, isWordByWordInput = false) { // Add isWordByWordInput parameter
    if (text === '') {
        return;
    }

    if (synth.speaking && currentUtterance) {
        synth.cancel();
    }

    let processedText = text;
    if (isCutEnabled) {
        processedText = text.split(' ').map(word => {
            const lowerCaseWord = word.toLowerCase();
            // Check if the whole word (without punctuation) is a shorthand
            const cleanWord = lowerCaseWord.replace(/[.,!?;]$/, ''); // Remove trailing punctuation for lookup
            if (shorthandMap[cleanWord]) {
                // If it is, replace it and re-add the punctuation
                const punctuation = word.match(/[.,!?;]$/);
                return shorthandMap[cleanWord] + (punctuation ? punctuation[0] : '');
            }
            return word;
        }).join(' ');
    }

    const selectedVoiceName = voiceSelect.selectedOptions[0].getAttribute('data-name');
    let selectedVoice = null;
    voices.forEach(voice => {
        if (voice.name === selectedVoiceName) {
            selectedVoice = voice;
        }
    });

    if (isWordByWordInput) { // This block handles the "speak on type" word-by-word
        currentUtterance = new SpeechSynthesisUtterance(processedText);
        currentUtterance.voice = selectedVoice;
        synth.speak(currentUtterance);
    } else if (isSpeakingWordByWord) { // This block handles the "Speak" button word-by-word
        const words = processedText.split(/\s+/).filter(word => word.length > 0);
        let wordIndex = 0;

        function speakNextWord() {
            if (wordIndex < words.length) {
                currentUtterance = new SpeechSynthesisUtterance(words[wordIndex]);
                currentUtterance.voice = selectedVoice;
                currentUtterance.onend = () => {
                    wordIndex++;
                    speakNextWord();
                };
                synth.speak(currentUtterance);
            }
        }
        speakNextWord();
    } else { // This block handles full sentence speaking
        currentUtterance = new SpeechSynthesisUtterance(processedText);
        currentUtterance.voice = selectedVoice;
        synth.speak(currentUtterance);
    }
}

cutToggle.addEventListener('change', () => {
    isCutEnabled = cutToggle.checked;
    if (synth.speaking && isCutEnabled) {
        synth.cancel();
    }
});

wordByWordToggle.addEventListener('change', () => {
    isSpeakingWordByWord = wordByWordToggle.checked;
    console.log('Word by Word toggle changed. isSpeakingWordByWord:', isSpeakingWordByWord);
    if (synth.speaking) {
        synth.cancel();
    }
});

speakOnTypeToggle.addEventListener('change', () => {
    isSpeakOnTypeEnabled = speakOnTypeToggle.checked;
    if (synth.speaking) {
        synth.cancel();
    }
});

themeToggle.addEventListener('change', () => {
    document.body.classList.toggle('dark-mode', themeToggle.checked);
    document.querySelector('.container').classList.toggle('dark-mode', themeToggle.checked);
    document.querySelector('h1').classList.toggle('dark-mode', themeToggle.checked);
    document.getElementById('text-input').classList.toggle('dark-mode', themeToggle.checked);
    document.getElementById('voice-select').classList.toggle('dark-mode', themeToggle.checked);
    document.getElementById('speak-button').classList.toggle('dark-mode', themeToggle.checked);
    document.querySelectorAll('.toggle-label').forEach(label => {
        label.classList.toggle('dark-mode', themeToggle.checked);
    });
});