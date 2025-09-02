class TextToSpeechManager {
    constructor() {
        this.synth = window.speechSynthesis;
        this.voices = [];
        this.selectedVoice = null;
        this.rate = 1;
        this.pitch = 1;
        this.volume = 1;
        this.isPlaying = false;
        this.isPaused = false;
        this.currentUtterance = null;

        // Load voices when available
        if (this.synth.onvoiceschanged !== undefined) {
            this.synth.onvoiceschanged = () => this.loadVoices();
        }
        
        // Initial load and retry mechanism
        this.loadVoices();
        setTimeout(() => this.loadVoices(), 100);
        setTimeout(() => this.loadVoices(), 1000);
    }

    loadVoices() {
        this.voices = this.synth.getVoices();
        console.log('Available voices:', this.voices.length);
        
        // Prefer English voices, fallback to any voice
        this.selectedVoice = this.voices.find(voice => voice.lang.startsWith('en')) || this.voices[0] || null;
        
        if (this.selectedVoice) {
            console.log('Selected voice:', this.selectedVoice.name, this.selectedVoice.lang);
        } else {
            console.warn('No voices available');
        }
    }

    speak(text, options = {}) {
        if (!this.isSupported()) {
            console.error('Speech synthesis not supported');
            alert('Text-to-speech is not supported in this browser.');
            return false;
        }

        if (!text || text.trim().length === 0) {
            console.error('No text to speak');
            alert('No text available to read. Please extract text from an image first.');
            return false;
        }

        try {
            // Only cancel if already speaking
            if (this.synth.speaking) {
                this.synth.cancel();
                // Wait for cancel to complete
                return new Promise(resolve => {
                    setTimeout(() => {
                        this.speak(text, options);
                        resolve(true);
                    }, 200);
                });
            }
            
            this.currentUtterance = new SpeechSynthesisUtterance(text.trim());
            
            // Apply settings
            this.currentUtterance.voice = this.selectedVoice;
            this.currentUtterance.rate = options.rate || this.rate;
            this.currentUtterance.pitch = options.pitch || this.pitch;
            this.currentUtterance.volume = options.volume || this.volume;

            console.log('Starting TTS with:', {
                text: text.substring(0, 50) + '...',
                voice: this.selectedVoice ? this.selectedVoice.name : 'default',
                rate: this.currentUtterance.rate,
                pitch: this.currentUtterance.pitch,
                volume: this.currentUtterance.volume
            });

            // Event handlers
            this.currentUtterance.onstart = () => {
                this.isPlaying = true;
                this.isPaused = false;
                this.updateButtonStates();
                console.log('TTS started successfully');
            };

            this.currentUtterance.onend = () => {
                this.isPlaying = false;
                this.isPaused = false;
                this.updateButtonStates();
                console.log('TTS ended');
            };

            this.currentUtterance.onerror = (event) => {
                console.error('Speech synthesis error:', event);
                this.isPlaying = false;
                this.isPaused = false;
                this.updateButtonStates();
                
                // More specific error handling
                if (event.error === 'interrupted') {
                    console.log('Speech was interrupted - this is normal when stopping/starting');
                } else {
                    alert('Speech synthesis failed: ' + event.error);
                }
            };

            // Start speaking immediately
            this.synth.speak(this.currentUtterance);
            return true;
        } catch (error) {
            console.error('Failed to start speech synthesis:', error);
            return false;
        }
    }

    stop() {
        if (this.synth.speaking) {
            this.synth.cancel();
            this.isPlaying = false;
            this.isPaused = false;
            this.updateButtonStates();
        }
    }

    pause() {
        if (this.synth.speaking && !this.synth.paused) {
            this.synth.pause();
            this.isPaused = true;
            this.updateButtonStates();
        }
    }

    resume() {
        if (this.synth.paused) {
            this.synth.resume();
            this.isPaused = false;
            this.updateButtonStates();
        }
    }

    toggle() {
        if (this.isPlaying) {
            this.stop();
        } else {
            this.play();
        }
        this.updateButtonStates();
    }

    play() {
        console.log('TTS Panel Play button clicked');
        console.log('App exists:', !!window.app);
        console.log('Extracted text exists:', !!(window.app && window.app.extractedText));
        console.log('Text length:', window.app && window.app.extractedText ? window.app.extractedText.length : 0);
        
        // Try multiple ways to get the extracted text
        let textToSpeak = null;
        
        if (window.app && window.app.extractedText) {
            textToSpeak = window.app.extractedText;
        } else if (window.app && window.app.extractedTextDiv) {
            textToSpeak = window.app.extractedTextDiv.textContent;
        } else {
            // Try to get text from the DOM directly
            const extractedDiv = document.getElementById('extractedText');
            if (extractedDiv) {
                textToSpeak = extractedDiv.textContent;
            }
        }
        
        if (textToSpeak && textToSpeak.trim().length > 0) {
            console.log('Starting speech with text:', textToSpeak.substring(0, 50) + '...');
            this.speakDirect(textToSpeak);
        } else {
            alert('No text available to read. Please extract text from an image first.');
        }
    }

    speakDirect(text) {
        console.log('Input text:', text ? text.substring(0, 100) : 'NO TEXT');
        
        if (!text || text.trim().length === 0) {
            const utterance = new SpeechSynthesisUtterance("No text found to read");
            this.synth.speak(utterance);
            return;
        }
        
        // Clean and prepare text
        let textToSpeak = text.trim();
        
        // Take first 50 words for fast processing
        const words = textToSpeak.split(/\s+/);
        if (words.length > 50) {
            textToSpeak = words.slice(0, 50).join(' ') + '.';
        }
        
        console.log('Final text to speak:', textToSpeak);
        
        // Create utterance
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        utterance.rate = 1.1;
        utterance.volume = 1;
        
        utterance.onstart = () => {
            console.log('TTS started with actual text');
            this.isPlaying = true;
            this.updateButtonStates();
        };
        
        utterance.onend = () => {
            this.isPlaying = false;
            this.updateButtonStates();
        };
        
        this.synth.speak(utterance);
    }

    testTTS() {
        console.log('=== TESTING TTS ===');
        
        const testText = "Test";
        
        // Force clear everything
        this.synth.cancel();
        
        // Create simplest possible utterance
        const utterance = new SpeechSynthesisUtterance(testText);
        utterance.voice = null; // System default
        utterance.rate = 1;
        utterance.pitch = 1;
        utterance.volume = 1;
        
        utterance.onstart = () => {
            console.log('*** TEST TTS WORKING ***');
            this.isPlaying = true;
            this.updateButtonStates();
        };
        
        utterance.onend = () => {
            this.isPlaying = false;
            this.updateButtonStates();
        };
        
        utterance.onerror = (event) => {
            console.error('Test error:', event);
            this.isPlaying = false;
            this.updateButtonStates();
        };
        
        // Immediate execution
        this.synth.speak(utterance);
    }

    updateButtonStates() {
        const playBtn = document.getElementById('ttsPlayBtn');
        const pauseBtn = document.getElementById('ttsPauseBtn');
        const resumeBtn = document.getElementById('ttsResumeBtn');
        const stopBtn = document.getElementById('ttsStopBtn');

        if (playBtn) {
            if (this.isPlaying) {
                playBtn.textContent = '🔊 Playing...';
                playBtn.classList.add('playing');
            } else {
                playBtn.textContent = '🔊 Play Text';
                playBtn.classList.remove('playing');
            }
        }

        if (pauseBtn) pauseBtn.disabled = !this.isPlaying;
        if (resumeBtn) resumeBtn.disabled = !this.isPaused;
        if (stopBtn) stopBtn.disabled = !this.isPlaying && !this.isPaused;
    }

    setVoice(voiceIndex) {
        if (voiceIndex >= 0 && voiceIndex < this.voices.length) {
            this.selectedVoice = this.voices[voiceIndex];
        }
    }

    setRate(rate) {
        this.rate = Math.max(0.1, Math.min(10, rate));
    }

    setPitch(pitch) {
        this.pitch = Math.max(0, Math.min(2, pitch));
    }

    setVolume(volume) {
        this.volume = Math.max(0, Math.min(1, volume));
    }

    getAvailableVoices() {
        return this.voices.map((voice, index) => ({
            index: index,
            name: voice.name,
            lang: voice.lang,
            isDefault: voice.default
        }));
    }

    isSupported() {
        return 'speechSynthesis' in window;
    }

    generateVoiceSelector() {
        if (!this.isSupported()) {
            return '<p class="tts-not-supported">Text-to-speech is not supported in this browser.</p>';
        }

        const voices = this.getAvailableVoices();
        const englishVoices = voices.filter(v => v.lang.startsWith('en'));
        const otherVoices = voices.filter(v => !v.lang.startsWith('en'));

        return `
            <div class="tts-controls">
                <div class="tts-play-controls">
                    <button id="ttsTestBtn" class="tts-control-button" onclick="app.ttsManager.testTTS()">
                        🔧 Test Voice
                    </button>
                    <button id="ttsPlayBtn" class="tts-play-button" onclick="app.ttsManager.toggle()">
                        🔊 Play Text
                    </button>
                    <button id="ttsPauseBtn" class="tts-control-button" onclick="app.ttsManager.pause()">
                        ⏸️ Pause
                    </button>
                    <button id="ttsResumeBtn" class="tts-control-button" onclick="app.ttsManager.resume()">
                        ▶️ Resume
                    </button>
                    <button id="ttsStopBtn" class="tts-control-button" onclick="app.ttsManager.stop()">
                        ⏹️ Stop
                    </button>
                </div>
                
                <div class="voice-selector">
                    <label for="voiceSelect">Voice:</label>
                    <select id="voiceSelect" onchange="app.ttsManager.setVoice(this.value)">
                        <optgroup label="English Voices">
                            ${englishVoices.map(voice => 
                                `<option value="${voice.index}" ${voice.index === 0 ? 'selected' : ''}>
                                    ${voice.name} (${voice.lang})
                                </option>`
                            ).join('')}
                        </optgroup>
                        ${otherVoices.length > 0 ? `
                            <optgroup label="Other Languages">
                                ${otherVoices.map(voice => 
                                    `<option value="${voice.index}">
                                        ${voice.name} (${voice.lang})
                                    </option>`
                                ).join('')}
                            </optgroup>
                        ` : ''}
                    </select>
                </div>
                
                <div class="tts-sliders">
                    <div class="slider-group">
                        <label for="rateSlider">Speed: <span id="rateValue">1.0</span></label>
                        <input type="range" id="rateSlider" min="0.5" max="2" step="0.1" value="1" 
                               oninput="app.ttsManager.setRate(this.value); document.getElementById('rateValue').textContent = this.value">
                    </div>
                    
                    <div class="slider-group">
                        <label for="pitchSlider">Pitch: <span id="pitchValue">1.0</span></label>
                        <input type="range" id="pitchSlider" min="0.5" max="2" step="0.1" value="1"
                               oninput="app.ttsManager.setPitch(this.value); document.getElementById('pitchValue').textContent = this.value">
                    </div>
                    
                    <div class="slider-group">
                        <label for="volumeSlider">Volume: <span id="volumeValue">1.0</span></label>
                        <input type="range" id="volumeSlider" min="0" max="1" step="0.1" value="1"
                               oninput="app.ttsManager.setVolume(this.value); document.getElementById('volumeValue').textContent = this.value">
                    </div>
                </div>
            </div>
        `;
    }
}
