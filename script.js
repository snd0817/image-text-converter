class ImageTextConverter {
    constructor() {
        this.extractedText = '';
        this.worker = null;
        this.isWorkerReady = false;
        this.imageProcessor = new ImageProcessor();
        this.nlpProcessor = new NLPProcessor();
        this.cloudVision = new CloudVisionAPI();
        this.batchProcessor = null;
        this.historyManager = new HistoryManager();
        this.ttsManager = new TextToSpeechManager();
        this.notesManager = new NotesManager();
        try {
            this.quizGenerator = new QuizGenerator();
            this.chatGPTQuiz = new ChatGPTQuizGenerator();
            console.log('Quiz generators initialized successfully');
        } catch (error) {
            console.error('Failed to initialize quiz generator:', error);
            this.quizGenerator = null;
            this.chatGPTQuiz = null;
        }
        this.originalImageFile = null;
        this.processedImageFile = null;
        this.currentDocId = null;
        this.initializeElements();
        this.setupEventListeners();
        this.setupTabSwitching();
        this.initializeEventListeners();
        this.initializeTTSControls();
        this.initializeNotesManager();
        this.initializeQuizGenerator();
        this.refreshHistoryPanel();
        this.refreshNotesPanel();
        this.batchProcessor = new BatchProcessor(this);
    }

    initializeElements() {
        this.uploadArea = document.getElementById('uploadArea');
        this.imageInput = document.getElementById('imageInput');
        this.imagePreview = document.getElementById('imagePreview');
        this.previewImg = document.getElementById('previewImg');
        this.removeImageBtn = document.getElementById('removeImage');
        this.processingSection = document.getElementById('processingSection');
        this.progressFill = document.getElementById('progressFill');
        this.progressText = document.getElementById('progressText');
        this.resultsSection = document.getElementById('resultsSection');
        this.searchInput = document.getElementById('searchInput');
        this.searchBtn = document.getElementById('searchBtn');
        this.extractedTextDiv = document.getElementById('extractedText');
        this.copyBtn = document.getElementById('copyBtn');
        this.downloadBtn = document.getElementById('downloadBtn');
        this.newImageBtn = document.getElementById('newImageBtn');
        
        // New elements
        this.ocrEngineSelect = document.getElementById('ocrEngine');
        this.googleApiKeyInput = document.getElementById('googleApiKey');
        this.enablePreprocessingCheck = document.getElementById('enablePreprocessing');
        this.grayscaleCheck = document.getElementById('grayscaleOption');
        this.contrastCheck = document.getElementById('contrastOption');
        this.denoiseCheck = document.getElementById('denoiseOption');
        this.showOriginalBtn = document.getElementById('showOriginal');
        this.showProcessedBtn = document.getElementById('showProcessed');
        this.advancedSearchBtn = document.getElementById('advancedSearchBtn');
        this.confidenceBadge = document.getElementById('confidenceBadge');
        this.keywordsContainer = document.getElementById('keywordsContainer');
        this.sentimentContainer = document.getElementById('sentimentContainer');
        this.statsContainer = document.getElementById('statsContainer');
        this.historyContainer = document.getElementById('historyContainer');
        this.historyList = document.getElementById('historyList');
        this.clearHistoryBtn = document.getElementById('clearHistoryBtn');
        this.ttsContainer = document.getElementById('ttsContainer');
        this.ttsControls = document.getElementById('ttsControls');
        this.playBtn = document.getElementById('playBtn');
    }

    setupEventListeners() {
        // File input change
        this.imageInput.addEventListener('change', (e) => this.handleFileSelect(e));
        
        // Drag and drop
        this.uploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.uploadArea.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        this.uploadArea.addEventListener('drop', (e) => this.handleDrop(e));
        
        // Remove image
        this.removeImageBtn.addEventListener('click', () => this.resetUpload());
        
        // Search functionality
        this.searchInput.addEventListener('input', () => this.performSearch());
        this.searchBtn.addEventListener('click', () => this.performSearch());
        
        // Action buttons
        this.copyBtn.addEventListener('click', () => this.copyText());
        this.downloadBtn.addEventListener('click', () => this.downloadText());
        document.getElementById('newImageBtn').addEventListener('click', () => this.resetApp());
        
        // Note saving functionality
        document.getElementById('saveNoteBtn').addEventListener('click', () => this.showNoteForm());
        document.getElementById('saveNoteConfirmBtn').addEventListener('click', () => this.saveCurrentNote());
        document.getElementById('cancelNoteBtn').addEventListener('click', () => this.hideNoteForm());
        
        // New event listeners
        this.setupTabSwitching();
        this.googleApiKeyInput.addEventListener('change', (e) => this.cloudVision.setApiKey(e.target.value));
        this.showOriginalBtn.addEventListener('click', () => this.showOriginalImage());
        this.showProcessedBtn.addEventListener('click', () => this.showProcessedImage());
        this.advancedSearchBtn.addEventListener('click', () => this.performAdvancedSearch());
        this.playBtn.addEventListener('click', () => this.playExtractedText());
        this.clearHistoryBtn.addEventListener('click', () => this.clearHistory());
    }

    async initializeTesseract() {
        // Initialize worker lazily when needed instead of at startup
        this.isWorkerReady = true;
        console.log('Tesseract will be initialized when needed');
    }

    async ensureWorkerReady() {
        if (!this.worker) {
            try {
                console.log('Creating Tesseract worker...');
                this.worker = await Tesseract.createWorker('eng');
                console.log('Tesseract worker created successfully');
                return true;
            } catch (error) {
                console.error('Failed to create Tesseract worker:', error);
                this.showError('Failed to initialize OCR engine. Please refresh the page.');
                return false;
            }
        }
        return true;
    }

    handleDragOver(e) {
        e.preventDefault();
        this.uploadArea.classList.add('dragover');
    }

    handleDragLeave(e) {
        e.preventDefault();
        this.uploadArea.classList.remove('dragover');
    }

    handleDrop(e) {
        e.preventDefault();
        this.uploadArea.classList.remove('dragover');
        const files = Array.from(e.dataTransfer.files);
        if (files.length === 1) {
            this.processFile(files[0]);
        } else if (files.length > 1) {
            this.processBatchFiles(files);
        }
    }

    handleFileSelect(e) {
        const files = Array.from(e.target.files);
        console.log('Files selected:', files.length);
        
        if (files.length === 0) {
            console.log('No files selected');
            return;
        }
        
        // Filter only image files
        const imageFiles = files.filter(file => file.type.startsWith('image/'));
        console.log('Image files:', imageFiles.length);
        
        if (imageFiles.length === 0) {
            alert('Please select valid image files (JPEG, PNG, WebP, etc.)');
            return;
        }
        
        if (imageFiles.length === 1) {
            console.log('Processing single file:', imageFiles[0].name);
            this.processFile(imageFiles[0]);
        } else {
            console.log('Processing batch files:', imageFiles.length);
            this.processBatchFiles(imageFiles);
        }
    }

    async processBatchFiles(files) {
        try {
            this.showProcessing();
            this.progressText.textContent = `Processing ${files.length} files...`;
            
            const results = await this.batchProcessor.processBatch(files);
            this.showBatchResults(results);
        } catch (error) {
            console.error('Batch processing error:', error);
            this.showError('Batch processing failed. Please try again.');
            this.hideProcessing();
        }
    }

    showBatchResults(results) {
        this.hideProcessing();
        this.resultsSection.style.display = 'block';
        
        const successful = results.filter(r => r.success);
        const report = this.batchProcessor.generateBatchReport();
        
        // Show batch summary with note saving options
        this.extractedTextDiv.innerHTML = `
            <div class="batch-summary">
                <h3>Batch Processing Complete</h3>
                <p><strong>${successful.length}/${results.length}</strong> files processed successfully</p>
                <p><strong>Total words extracted:</strong> ${report.totalWords}</p>
                <p><strong>Average confidence:</strong> ${report.averageConfidence}%</p>
                
                <div class="batch-actions">
                    <button onclick="app.saveAllBatchNotesForm()">📝 Save All as Notes</button>
                    <button onclick="app.batchProcessor.exportBatchResults('txt')">📄 Export All Text</button>
                    <button onclick="app.batchProcessor.exportBatchResults('csv')">📊 Export CSV Report</button>
                    <button onclick="app.batchProcessor.exportBatchResults('json')">🔧 Export JSON Data</button>
                </div>
                
                <div class="file-results">
                    ${results.map((r, index) => `
                        <div class="file-result ${r.success ? 'success' : 'error'}">
                            <div class="file-header">
                                <strong>${r.filename}</strong>
                                ${r.success ? 
                                    `<span class="confidence">${r.confidence}% confidence, ${r.wordCount} words</span>` :
                                    `<span class="error-msg">${r.error}</span>`
                                }
                            </div>
                            ${r.success ? `
                                <div class="file-actions">
                                    <button onclick="app.saveIndividualBatchNote(${index})" class="save-note-btn">📝 Save as Note</button>
                                    <button onclick="app.viewBatchText(${index})" class="view-text-btn">👁️ View Text</button>
                                </div>
                            ` : ''}
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
        
        // Store batch results for note saving
        this.currentBatchResults = results;
        
        // Update statistics with all documents
        this.displayStatistics();
    }

    async processFile(file) {
        console.log('Processing file:', file.name, file.type);
        
        if (!file.type.startsWith('image/')) {
            this.showError('Please select a valid image file.');
            return;
        }

        this.originalImageFile = file;
        
        // Show original image preview
        const reader = new FileReader();
        reader.onload = (e) => {
            console.log('Image loaded for preview');
            this.previewImg.src = e.target.result;
            this.showImagePreview();
        };
        reader.readAsDataURL(file);

        // Preprocess image if enabled
        const enablePreprocessing = document.getElementById('enablePreprocessing');
        if (enablePreprocessing && enablePreprocessing.checked) {
            console.log('Starting preprocessing...');
            await this.preprocessAndExtract(file);
        } else {
            console.log('Starting direct text extraction...');
            this.extractText(file);
        }
    }

    async preprocessAndExtract(file) {
        try {
            const progressText = document.getElementById('progressText');
            if (progressText) progressText.textContent = 'Preprocessing image...';
            this.showProcessing();
            
            const grayscaleCheck = document.getElementById('grayscaleOption');
            const contrastCheck = document.getElementById('contrastOption');
            const denoiseCheck = document.getElementById('denoiseOption');
            
            const options = {
                grayscale: grayscaleCheck ? grayscaleCheck.checked : false,
                enhanceContrast: contrastCheck ? contrastCheck.checked : true,
                denoise: denoiseCheck ? denoiseCheck.checked : false
            };
            
            this.processedImageFile = await this.imageProcessor.preprocessImage(file, options);
            this.extractText(this.processedImageFile);
        } catch (error) {
            console.error('Preprocessing error:', error);
            this.showError('Image preprocessing failed. Using original image.');
            this.extractText(file);
        }
    }

    showImagePreview() {
        this.uploadArea.style.display = 'none';
        this.imagePreview.style.display = 'block';
    }

    async extractText(file) {
        console.log('Starting extractText function');
        this.showProcessing();

        try {
            const ocrEngineSelect = document.getElementById('ocrEngine');
            const ocrEngine = ocrEngineSelect ? ocrEngineSelect.value : 'tesseract';
            console.log('Using OCR engine:', ocrEngine);
            let result;

            if (ocrEngine === 'google') {
                result = await this.extractWithCloudVision(file);
            } else {
                result = await this.extractWithTesseract(file);
            }

            this.extractedText = result.text.trim();
            console.log('OCR completed. Text length:', this.extractedText.length);
            
            if (this.extractedText) {
                // Add to NLP processor for analysis
                this.currentDocId = this.nlpProcessor.addDocument(this.extractedText, {
                    filename: file.name,
                    confidence: result.confidence || 0,
                    ocrEngine: ocrEngine
                });
                
                // Save to history
                const doc = this.nlpProcessor.documents[this.currentDocId];
                this.historyManager.saveToHistory({
                    filename: file.name,
                    text: this.extractedText,
                    confidence: result.confidence || 0,
                    ocrEngine: ocrEngine,
                    keywords: doc.keywords,
                    sentiment: doc.sentiment
                });
                
                this.showResults(result);
            } else {
                this.showError('No text found in the image. Please try with a clearer image.');
                this.hideProcessing();
            }
        } catch (error) {
            console.error('OCR Error:', error);
            this.showError('Failed to extract text from image. Please try again.');
            this.hideProcessing();
        }
    }

    async extractWithTesseract(file) {
        const workerReady = await this.ensureWorkerReady();
        if (!workerReady) {
            throw new Error('Tesseract worker not ready');
        }

        console.log('Starting Tesseract OCR...');
        const { data: { text, confidence } } = await Tesseract.recognize(file, 'eng', {
            logger: (m) => this.updateProgress(m)
        });

        return { text, confidence: Math.round(confidence) };
    }

    async extractWithCloudVision(file) {
        console.log('Starting Google Cloud Vision OCR...');
        this.progressText.textContent = 'Processing with Google Cloud Vision...';
        this.progressFill.style.width = '50%';
        
        const result = await this.cloudVision.extractText(file);
        this.progressFill.style.width = '100%';
        
        return result;
    }

    updateProgress(m) {
        console.log('Progress update:', m);
        if (m.status === 'recognizing text') {
            const progress = Math.round(m.progress * 100);
            this.progressFill.style.width = `${progress}%`;
            this.progressText.textContent = `Extracting text... ${progress}%`;
        } else if (m.status) {
            this.progressText.textContent = m.status.replace(/([a-z])([A-Z])/g, '$1 $2');
            // Update progress bar for different stages
            if (m.status.includes('loading')) {
                this.progressFill.style.width = '20%';
            } else if (m.status.includes('initializing')) {
                this.progressFill.style.width = '40%';
            } else if (m.status.includes('recognizing')) {
                this.progressFill.style.width = '60%';
            }
        }
    }

    showProcessing() {
        const processingSection = document.getElementById('processingSection');
        const resultsSection = document.getElementById('resultsSection');
        if (processingSection) processingSection.style.display = 'block';
        if (resultsSection) resultsSection.style.display = 'none';
        console.log('Processing section shown');
        const progressFill = document.getElementById('progressFill');
        const progressText = document.getElementById('progressText');
        if (progressFill) progressFill.style.width = '0%';
        if (progressText) progressText.textContent = 'Initializing...';
    }

    hideProcessing() {
        const processingSection = document.getElementById('processingSection');
        if (processingSection) processingSection.style.display = 'none';
    }

    showResults(result = {}) {
        this.hideProcessing();
        const resultsSection = document.getElementById('resultsSection');
        const extractedTextDiv = document.getElementById('extractedText');
        const searchInput = document.getElementById('searchInput');
        
        if (resultsSection) resultsSection.style.display = 'block';
        if (extractedTextDiv) extractedTextDiv.textContent = this.extractedText;
        if (searchInput) searchInput.value = '';
        
        // Update confidence badge
        this.updateConfidenceBadge(result.confidence || 0);
        
        // Update analysis panels
        this.updateAnalysisPanels();
        
        // Initialize TTS controls
        this.initializeTTSControls();
        
        // Refresh history panel
        this.refreshHistoryPanel();
    }

    updateConfidenceBadge(confidence) {
        this.confidenceBadge.textContent = `${confidence}% confidence`;
        this.confidenceBadge.className = 'confidence-badge';
        
        if (confidence >= 80) {
            this.confidenceBadge.classList.add('high');
        } else if (confidence >= 60) {
            this.confidenceBadge.classList.add('medium');
        } else {
            this.confidenceBadge.classList.add('low');
        }
    }

    updateAnalysisPanels() {
        if (this.currentDocId !== null) {
            const doc = this.nlpProcessor.documents[this.currentDocId];
            
            // Update keywords
            this.displayKeywords(doc.keywords);
            
            // Update sentiment
            this.displaySentiment(doc.sentiment);
            
            // Update statistics
            this.displayStatistics();
        }
    }

    displayKeywords(keywords) {
        this.keywordsContainer.innerHTML = '';
        keywords.forEach(({ word, frequency }) => {
            const tag = document.createElement('div');
            tag.className = 'keyword-tag';
            tag.innerHTML = `
                ${word}
                <span class="keyword-frequency">${frequency}</span>
            `;
            this.keywordsContainer.appendChild(tag);
        });
    }

    displaySentiment(sentiment) {
        const emoji = sentiment.label === 'positive' ? '😊' : 
                     sentiment.label === 'negative' ? '😞' : '😐';
        
        this.sentimentContainer.innerHTML = `
            <div class="sentiment-score sentiment-${sentiment.label}">
                ${emoji}
            </div>
            <h4>${sentiment.label.toUpperCase()}</h4>
            <p>Score: ${sentiment.score}</p>
        `;
    }

    displayStatistics() {
        const stats = this.nlpProcessor.getStatistics();
        this.statsContainer.innerHTML = `
            <div class="stat-item">
                <div class="stat-value">${stats.totalDocuments}</div>
                <div class="stat-label">Documents Processed</div>
            </div>
            <div class="stat-item">
                <div class="stat-value">${stats.vocabularySize}</div>
                <div class="stat-label">Unique Words</div>
            </div>
            <div class="stat-item">
                <div class="stat-value">${stats.averageTokensPerDocument}</div>
                <div class="stat-label">Avg Words/Doc</div>
            </div>
        `;
    }

    performSearch() {
        const searchTerm = this.searchInput.value.trim();
        
        if (!searchTerm) {
            this.extractedTextDiv.innerHTML = this.escapeHtml(this.extractedText);
            return;
        }

        // Use NLP processor for advanced search
        const results = this.nlpProcessor.search(searchTerm, { fuzzy: true });
        
        if (results.length > 0 && results[0].highlights.length > 0) {
            this.displaySearchResults(results[0]);
        } else {
            // Fallback to simple text highlighting
            const escapedText = this.escapeHtml(this.extractedText);
            const regex = new RegExp(`(${this.escapeRegex(searchTerm)})`, 'gi');
            const highlightedText = escapedText.replace(regex, '<span class="highlight">$1</span>');
            this.extractedTextDiv.innerHTML = highlightedText;
        }
    }

    performAdvancedSearch() {
        const searchTerm = this.searchInput.value.trim();
        if (!searchTerm) return;

        const results = this.nlpProcessor.search(searchTerm, { 
            fuzzy: true, 
            maxResults: 5,
            includeMetadata: true 
        });

        console.log('Advanced search results:', results);
        this.displayAdvancedSearchResults(results);
    }

    displaySearchResults(result) {
        let highlightedText = this.escapeHtml(this.extractedText);
        
        // Apply highlights from NLP processor
        result.highlights.forEach(highlight => {
            const before = highlightedText.substring(0, highlight.start);
            const highlighted = `<span class="highlight">${highlightedText.substring(highlight.start, highlight.end)}</span>`;
            const after = highlightedText.substring(highlight.end);
            highlightedText = before + highlighted + after;
        });
        
        this.extractedTextDiv.innerHTML = highlightedText;
    }

    displayAdvancedSearchResults(results) {
        // For now, just show the best result with enhanced highlighting
        if (results.length > 0) {
            this.displaySearchResults(results[0]);
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    escapeRegex(string) {
        return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    async copyText() {
        try {
            await navigator.clipboard.writeText(this.extractedText);
            this.showSuccess('Text copied to clipboard!');
        } catch (error) {
            console.error('Copy failed:', error);
            this.showError('Failed to copy text. Please select and copy manually.');
        }
    }

    downloadText() {
        const blob = new Blob([this.extractedText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `extracted-text-${new Date().toISOString().slice(0, 10)}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        this.showSuccess('Text file downloaded!');
    }

    resetUpload() {
        this.uploadArea.style.display = 'block';
        this.imagePreview.style.display = 'none';
        this.imageInput.value = '';
        this.hideProcessing();
        this.resultsSection.style.display = 'none';
    }

    resetAll() {
        this.resetUpload();
        this.extractedText = '';
        this.currentDocId = null;
    }

    setupTabSwitching() {
        console.log('Setting up tab switching...');
        
        // Wait for DOM to be ready
        setTimeout(() => {
            // Config tabs
            const tabBtns = document.querySelectorAll('.tab-btn');
            console.log('Found tab buttons:', tabBtns.length);
            
            tabBtns.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    const tabName = e.target.dataset.tab;
                    console.log('Tab clicked:', tabName);
                    this.switchConfigTab(tabName);
                });
            });

            // Analysis tabs
            const analysisTabs = document.querySelectorAll('.analysis-tab');
            console.log('Found analysis tabs:', analysisTabs.length);
            
            analysisTabs.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    e.preventDefault();
                    const tabName = e.target.dataset.tab;
                    console.log('Analysis tab clicked:', tabName);
                    this.switchAnalysisTab(tabName);
                });
            });
        }, 100);
    }

    switchConfigTab(tabName) {
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        document.getElementById(`${tabName}-tab`).classList.add('active');
    }

    switchAnalysisTab(tabName) {
        document.querySelectorAll('.analysis-tab').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.remove('active'));
        
        document.querySelector(`[data-tab="${tabName}"].analysis-tab`).classList.add('active');
        document.getElementById(`${tabName}-panel`).classList.add('active');
    }

    showOriginalImage() {
        if (this.originalImageFile) {
            const reader = new FileReader();
            reader.onload = (e) => {
                this.previewImg.src = e.target.result;
            };
            reader.readAsDataURL(this.originalImageFile);
        }
    }

    showProcessedImage() {
        if (this.processedImageFile) {
            const url = URL.createObjectURL(this.processedImageFile);
            this.previewImg.src = url;
        } else if (this.imageProcessor.canvas.width > 0) {
            this.previewImg.src = this.imageProcessor.getPreprocessedImageUrl();
        }
    }

    initializeTTSControls() {
        if (this.ttsControls && this.ttsManager.isSupported()) {
            this.ttsControls.innerHTML = this.ttsManager.generateVoiceSelector();
        }
    }

    refreshHistoryPanel() {
        if (this.historyList) {
            this.historyList.innerHTML = this.historyManager.generateHistoryHTML();
        }
    }

    // Notes Management Methods
    initializeNotesManager() {
        // Notes search functionality
        document.getElementById('notesSearchBtn').addEventListener('click', () => this.searchNotes());
        document.getElementById('notesSearchInput').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.searchNotes();
        });
        
        // Filter change handlers
        document.getElementById('chapterFilter').addEventListener('change', () => this.filterNotes());
        document.getElementById('topicFilter').addEventListener('change', () => this.filterNotes());
        
        // Export and clear actions
        document.getElementById('exportNotesBtn').addEventListener('click', () => this.exportNotes());
        document.getElementById('clearNotesBtn').addEventListener('click', () => this.clearAllNotes());
    }

    initializeQuizGenerator() {
        console.log('Initializing quiz generator...');
        
        // Wait for DOM to be ready
        setTimeout(() => {
            const generateBtn = document.getElementById('generateQuizBtn');
            const generateLocalBtn = document.getElementById('generateLocalQuizBtn');
            const exportBtn = document.getElementById('exportQuizBtn');
            const saveApiKeyBtn = document.getElementById('saveApiKeyBtn');
            
            console.log('Buttons found:', {
                generate: !!generateBtn,
                generateLocal: !!generateLocalBtn,
                export: !!exportBtn,
                saveApiKey: !!saveApiKeyBtn
            });
            
            if (generateBtn) {
                generateBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    this.generateQuiz();
                });
            }
            
            if (generateLocalBtn) {
                generateLocalBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    this.generateLocalQuiz();
                });
            }
            
            if (exportBtn) {
                exportBtn.addEventListener('click', () => this.exportQuiz());
            }
            
            if (saveApiKeyBtn) {
                saveApiKeyBtn.addEventListener('click', () => this.saveApiKey());
            }
            
            // Load saved API key
            this.loadApiKey();
            
            // Update chapter/topic checkboxes when notes change
            this.updateQuizFilters();
        }, 500);
    }

    saveApiKey() {
        const apiKeyInput = document.getElementById('chatgptApiKey');
        if (apiKeyInput && apiKeyInput.value.trim()) {
            this.chatGPTQuiz.setApiKey(apiKeyInput.value.trim());
            alert('ChatGPT API key saved successfully!');
            apiKeyInput.value = ''; // Clear input for security
        } else {
            alert('Please enter a valid API key.');
        }
    }

    loadApiKey() {
        const savedKey = localStorage.getItem('chatgpt_api_key');
        if (savedKey) {
            const apiKeyInput = document.getElementById('chatgptApiKey');
            if (apiKeyInput) {
                apiKeyInput.placeholder = 'API key saved ✓';
            }
        }
    }

    showNoteForm() {
        const noteForm = document.getElementById('noteForm');
        noteForm.style.display = 'block';
        
        // Auto-fill title from extracted text
        const titleInput = document.getElementById('noteTitle');
        if (this.extractedText) {
            titleInput.value = this.notesManager.generateTitle(this.extractedText);
        }
    }

    hideNoteForm() {
        document.getElementById('noteForm').style.display = 'none';
        this.clearNoteForm();
    }

    clearNoteForm() {
        document.getElementById('noteTitle').value = '';
        document.getElementById('noteChapter').value = '';
        document.getElementById('noteTopic').value = '';
        document.getElementById('noteTags').value = '';
    }

    saveCurrentNote() {
        if (!this.extractedText || this.extractedText.trim().length === 0) {
            alert('No text to save. Please extract text from an image first.');
            return;
        }

        const title = document.getElementById('noteTitle').value.trim();
        const chapter = document.getElementById('noteChapter').value.trim();
        const topic = document.getElementById('noteTopic').value.trim();
        const tags = document.getElementById('noteTags').value.split(',').map(tag => tag.trim()).filter(tag => tag);

        if (!title) {
            alert('Please enter a title for the note.');
            return;
        }

        const metadata = {
            title: title,
            chapter: chapter,
            topic: topic,
            tags: tags,
            source: 'image_upload',
            confidence: this.lastConfidence || 0
        };

        const noteId = this.notesManager.createNote(this.extractedText, metadata);
        
        if (noteId) {
            this.hideNoteForm();
            this.refreshNotesPanel();
            this.updateQuizFilters();
            alert('Note saved successfully!');
        } else {
            alert('Failed to save note. Please try again.');
        }
    }

    refreshNotesPanel() {
        this.updateNotesStats();
        this.updateNotesFilters();
        this.displayNotes();
    }

    updateNotesStats() {
        const stats = this.notesManager.getNotesStats();
        const statsElement = document.getElementById('notesStats');
        
        statsElement.innerHTML = `
            <strong>📊 Notes Statistics:</strong>
            ${stats.totalNotes} notes • ${stats.totalChapters} chapters • ${stats.totalTopics} topics
            ${stats.averageWordsPerNote > 0 ? `• Avg ${stats.averageWordsPerNote} words per note` : ''}
        `;
    }

    updateNotesFilters() {
        const chapterFilter = document.getElementById('chapterFilter');
        const topicFilter = document.getElementById('topicFilter');
        
        // Clear existing options (except "All")
        chapterFilter.innerHTML = '<option value="">All Chapters</option>';
        topicFilter.innerHTML = '<option value="">All Topics</option>';
        
        // Add chapters
        this.notesManager.getChapters().forEach(chapter => {
            const option = document.createElement('option');
            option.value = chapter;
            option.textContent = chapter;
            chapterFilter.appendChild(option);
        });
        
        // Add topics
        this.notesManager.getTopics().forEach(topic => {
            const option = document.createElement('option');
            option.value = topic;
            option.textContent = topic;
            topicFilter.appendChild(option);
        });
    }

    displayNotes(notes = null) {
        const notesList = document.getElementById('notesList');
        const notesToShow = notes || this.notesManager.getAllNotes();
        
        if (notesToShow.length === 0) {
            notesList.innerHTML = '<p style="text-align: center; color: #666; padding: 40px;">No notes found. Upload an image and save it as a note to get started!</p>';
            return;
        }
        
        notesList.innerHTML = notesToShow.map(note => `
            <div class="note-item" data-note-id="${note.id}">
                <div class="note-header">
                    <h4 class="note-title">${note.title}</h4>
                    <div class="note-actions">
                        <button class="expand-btn" onclick="app.toggleNoteExpansion('${note.id}')">📖 Read</button>
                        <button class="edit-btn" onclick="app.editNote('${note.id}')">✏️ Edit</button>
                        <button class="delete-btn" onclick="app.deleteNote('${note.id}')">🗑️ Delete</button>
                    </div>
                </div>
                <div class="note-meta">
                    ${note.chapter ? `<span>📚 ${note.chapter}</span>` : ''}
                    ${note.topic ? `<span>📖 ${note.topic}</span>` : ''}
                    <span>📅 ${new Date(note.createdAt).toLocaleDateString()}</span>
                </div>
                <div class="note-content" id="content-${note.id}">
                    ${note.text.length > 200 ? note.text.substring(0, 200) + '...' : note.text}
                </div>
                ${note.keywords.length > 0 ? `
                    <div class="note-keywords">
                        ${note.keywords.map(keyword => `<span class="keyword-tag">${keyword}</span>`).join('')}
                    </div>
                ` : ''}
            </div>
        `).join('');
    }

    searchNotes() {
        const query = document.getElementById('notesSearchInput').value.trim();
        const chapterFilter = document.getElementById('chapterFilter').value;
        const topicFilter = document.getElementById('topicFilter').value;
        
        if (!query && !chapterFilter && !topicFilter) {
            this.displayNotes();
            return;
        }
        
        const filters = {};
        if (chapterFilter) filters.chapter = chapterFilter;
        if (topicFilter) filters.topic = topicFilter;
        
        if (query) {
            const results = this.notesManager.searchNotes(query, filters);
            this.displayNotes(results.map(result => result.note));
        } else {
            this.filterNotes();
        }
    }

    filterNotes() {
        const chapterFilter = document.getElementById('chapterFilter').value;
        const topicFilter = document.getElementById('topicFilter').value;
        
        let notes = this.notesManager.getAllNotes();
        
        if (chapterFilter) {
            notes = notes.filter(note => note.chapter === chapterFilter);
        }
        if (topicFilter) {
            notes = notes.filter(note => note.topic === topicFilter);
        }
        
        this.displayNotes(notes);
    }

    toggleNoteExpansion(noteId) {
        const contentElement = document.getElementById(`content-${noteId}`);
        const note = this.notesManager.notes[noteId];
        
        if (contentElement.classList.contains('expanded')) {
            contentElement.classList.remove('expanded');
            contentElement.innerHTML = note.text.length > 200 ? note.text.substring(0, 200) + '...' : note.text;
        } else {
            contentElement.classList.add('expanded');
            contentElement.innerHTML = note.text;
        }
    }

    editNote(noteId) {
        const note = this.notesManager.notes[noteId];
        if (!note) return;
        
        // Fill form with existing data
        document.getElementById('noteTitle').value = note.title;
        document.getElementById('noteChapter').value = note.chapter || '';
        document.getElementById('noteTopic').value = note.topic || '';
        document.getElementById('noteTags').value = note.tags.join(', ');
        
        // Show form and update extracted text
        this.extractedText = note.text;
        this.showNoteForm();
        
        // Update save button to update instead
        const saveBtn = document.getElementById('saveNoteConfirmBtn');
        saveBtn.textContent = '💾 Update Note';
        saveBtn.onclick = () => this.updateNote(noteId);
    }

    updateNote(noteId) {
        const title = document.getElementById('noteTitle').value.trim();
        const chapter = document.getElementById('noteChapter').value.trim();
        const topic = document.getElementById('noteTopic').value.trim();
        const tags = document.getElementById('noteTags').value.split(',').map(tag => tag.trim()).filter(tag => tag);

        if (!title) {
            alert('Please enter a title for the note.');
            return;
        }

        const updates = {
            title: title,
            chapter: chapter,
            topic: topic,
            tags: tags
        };

        if (this.notesManager.updateNote(noteId, updates)) {
            this.hideNoteForm();
            this.refreshNotesPanel();
            this.updateQuizFilters();
            
            // Reset save button
            const saveBtn = document.getElementById('saveNoteConfirmBtn');
            saveBtn.textContent = '💾 Save Note';
            saveBtn.onclick = () => this.saveCurrentNote();
            
            alert('Note updated successfully!');
        } else {
            alert('Failed to update note. Please try again.');
        }
    }

    deleteNote(noteId) {
        if (confirm('Are you sure you want to delete this note?')) {
            if (this.notesManager.deleteNote(noteId)) {
                this.refreshNotesPanel();
                this.updateQuizFilters();
                alert('Note deleted successfully!');
            } else {
                alert('Failed to delete note. Please try again.');
            }
        }
    }

    exportNotes() {
        const format = prompt('Export format (json/txt/csv):', 'txt');
        if (!format) return;
        
        const exportData = this.notesManager.exportNotes(format);
        const blob = new Blob([exportData], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `eduvision_notes_${new Date().toISOString().split('T')[0]}.${format}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    clearAllNotes() {
        if (confirm('Are you sure you want to delete ALL notes? This cannot be undone.')) {
            localStorage.removeItem('eduvision_notes');
            this.notesManager = new NotesManager();
            this.refreshNotesPanel();
            this.updateQuizFilters();
            alert('All notes cleared successfully!');
        }
    }

    updateQuizFilters() {
        const chapterCheckboxes = document.getElementById('chapterCheckboxes');
        const topicCheckboxes = document.getElementById('topicCheckboxes');
        
        if (!chapterCheckboxes || !topicCheckboxes) {
            console.log('Quiz filter elements not found');
            return;
        }
        
        // Clear existing checkboxes
        chapterCheckboxes.innerHTML = '';
        topicCheckboxes.innerHTML = '';
        
        // Add chapter checkboxes
        const chapters = this.notesManager.getChapters();
        if (chapters.length === 0) {
            chapterCheckboxes.innerHTML = '<p style="color: #666; font-size: 12px;">No chapters available</p>';
        } else {
            chapters.forEach(chapter => {
                const label = document.createElement('label');
                label.innerHTML = `<input type="checkbox" value="${chapter}" checked> ${chapter}`;
                chapterCheckboxes.appendChild(label);
            });
        }
        
        // Add topic checkboxes
        const topics = this.notesManager.getTopics();
        if (topics.length === 0) {
            topicCheckboxes.innerHTML = '<p style="color: #666; font-size: 12px;">No topics available</p>';
        } else {
            topics.forEach(topic => {
                const label = document.createElement('label');
                label.innerHTML = `<input type="checkbox" value="${topic}" checked> ${topic}`;
                topicCheckboxes.appendChild(label);
            });
        }
    }

    async generateQuiz() {
        console.log('=== AI QUIZ GENERATION ===');
        
        const notes = this.notesManager.getAllNotes();
        if (notes.length === 0) {
            alert('No notes available. Please save some notes first before generating a quiz.');
            return;
        }

        // Get settings
        const questionCountEl = document.getElementById('questionCount');
        const difficultyEl = document.getElementById('quizDifficulty');
        const questionCount = questionCountEl ? parseInt(questionCountEl.value) || 5 : 5;
        const difficulty = difficultyEl ? difficultyEl.value || 'medium' : 'medium';

        // Get selected question types
        const questionTypes = [];
        const mcqEl = document.getElementById('mcqType');
        const fillBlankEl = document.getElementById('fillBlankType');
        const trueFalseEl = document.getElementById('trueFalseType');
        const shortAnswerEl = document.getElementById('shortAnswerType');
        
        if (mcqEl && mcqEl.checked) questionTypes.push('multiple-choice');
        if (fillBlankEl && fillBlankEl.checked) questionTypes.push('fill-blank');
        if (trueFalseEl && trueFalseEl.checked) questionTypes.push('true-false');
        if (shortAnswerEl && shortAnswerEl.checked) questionTypes.push('short-answer');
        
        if (questionTypes.length === 0) {
            questionTypes.push('multiple-choice', 'short-answer');
        }

        const options = { questionCount, questionTypes, difficulty, chapters: [], topics: [] };

        try {
            // Show loading
            const resultsElement = document.getElementById('quizResults');
            if (resultsElement) {
                resultsElement.innerHTML = '<div style="text-align: center; padding: 20px;"><p>🤖 Generating AI quiz...</p><div class="spinner"></div></div>';
            }

            // Try ChatGPT first
            const quiz = await this.chatGPTQuiz.generateQuizWithFallback(notes, options);
            
            this.displayQuiz(quiz);
            this.currentQuiz = quiz;
            
            const exportBtn = document.getElementById('exportQuizBtn');
            if (exportBtn) exportBtn.disabled = false;
            
        } catch (error) {
            console.error('Quiz generation failed:', error);
            const resultsElement = document.getElementById('quizResults');
            if (resultsElement) {
                resultsElement.innerHTML = `<div style="color: red; padding: 20px;">❌ Quiz generation failed: ${error.message}</div>`;
            }
        }
    }

    generateLocalQuiz() {
        console.log('=== LOCAL QUIZ GENERATION ===');
        
        const notes = this.notesManager.getAllNotes();
        if (notes.length === 0) {
            alert('No notes available. Please save some notes first.');
            return;
        }

        const options = {
            questionCount: 5,
            questionTypes: ['multiple-choice', 'fill-blank'],
            difficulty: 'medium',
            chapters: [],
            topics: []
        };

        try {
            const quiz = this.quizGenerator.generateQuiz(notes, options);
            this.displayQuiz(quiz);
            this.currentQuiz = quiz;
            
            const exportBtn = document.getElementById('exportQuizBtn');
            if (exportBtn) exportBtn.disabled = false;
            
        } catch (error) {
            console.error('Local quiz generation failed:', error);
            alert(`Local quiz generation failed: ${error.message}`);
        }
    }

    displayQuiz(quiz) {
        const resultsElement = document.getElementById('quizResults');
        
        if (!resultsElement) {
            console.error('Quiz results element not found');
            alert('Quiz display area not found. Please refresh the page.');
            return;
        }
        
        console.log('Displaying quiz:', quiz);
        
        if (quiz.error) {
            resultsElement.innerHTML = `<p style="color: red;">Error: ${quiz.error}</p>`;
            return;
        }
        
        if (!quiz.questions || quiz.questions.length === 0) {
            resultsElement.innerHTML = `<p style="color: orange;">No questions could be generated from the available notes. Try adding more detailed notes or adjusting the difficulty level.</p>`;
            return;
        }
        
        let html = `
            <div class="quiz-summary">
                <h3>🎯 Generated Quiz</h3>
                <p><strong>${quiz.questions.length}</strong> questions generated from <strong>${quiz.metadata.totalNotes}</strong> notes</p>
                <p><em>Generated on ${new Date(quiz.metadata.generatedAt).toLocaleString()}</em></p>
            </div>
        `;
        
        quiz.questions.forEach((question, index) => {
            html += `
                <div class="quiz-question">
                    <h4>Question ${index + 1} (${question.type})</h4>
                    <p><strong>${question.question}</strong></p>
            `;
            
            if (question.type === 'multiple-choice') {
                html += '<ul class="quiz-options">';
                question.options.forEach((option, i) => {
                    const isCorrect = option === question.correctAnswer;
                    html += `<li style="${isCorrect ? 'background: #e8f5e8; border-color: #4caf50;' : ''}">${String.fromCharCode(65 + i)}. ${option}</li>`;
                });
                html += '</ul>';
            } else if (question.type === 'fill-blank') {
                html += `<p><em>Answer: ${question.correctAnswer}</em></p>`;
            } else if (question.type === 'true-false') {
                html += `<p><em>Answer: ${question.correctAnswer ? 'True' : 'False'}</em></p>`;
            } else if (question.type === 'short-answer') {
                html += `<p><em>Sample Answer: ${question.sampleAnswer}</em></p>`;
            }
            
            html += `
                    <div class="quiz-meta">
                        <strong>Source:</strong> ${question.source} | 
                        <strong>Chapter:</strong> ${question.chapter || 'N/A'} | 
                        <strong>Topic:</strong> ${question.topic || 'N/A'} | 
                        <strong>Difficulty:</strong> ${question.difficulty}
                    </div>
                </div>
            `;
        });
        
        resultsElement.innerHTML = html;
    }

    exportQuiz() {
        if (!this.currentQuiz) {
            alert('No quiz to export. Please generate a quiz first.');
            return;
        }
        
        const format = prompt('Export format (json/txt/html):', 'txt');
        if (!format) return;
        
        const exportData = this.quizGenerator.exportQuiz(this.currentQuiz, format);
        const mimeType = format === 'html' ? 'text/html' : 'text/plain';
        const blob = new Blob([exportData], { type: mimeType });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `eduvision_quiz_${new Date().toISOString().split('T')[0]}.${format}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // Batch Note Saving Methods
    saveAllBatchNotesForm() {
        if (!this.currentBatchResults || this.currentBatchResults.length === 0) {
            alert('No batch results to save.');
            return;
        }

        const successful = this.currentBatchResults.filter(r => r.success);
        if (successful.length === 0) {
            alert('No successful extractions to save as notes.');
            return;
        }

        // Show batch note form
        const batchForm = prompt(`Save ${successful.length} files as notes?\n\nEnter common chapter name (optional):`, '');
        if (batchForm === null) return; // User cancelled
        
        const commonChapter = batchForm.trim();
        let savedCount = 0;

        successful.forEach((result, index) => {
            const title = result.filename.replace(/\.[^/.]+$/, ''); // Remove extension
            const metadata = {
                title: title,
                chapter: commonChapter || `Batch ${new Date().toLocaleDateString()}`,
                topic: `Page ${index + 1}`,
                tags: ['batch-upload', 'lecture-notes'],
                source: 'batch_upload',
                confidence: result.confidence
            };

            const noteId = this.notesManager.createNote(result.text, metadata);
            if (noteId) savedCount++;
        });

        alert(`Successfully saved ${savedCount} notes!`);
        this.refreshNotesPanel();
        this.updateQuizFilters();
    }

    saveIndividualBatchNote(index) {
        if (!this.currentBatchResults || !this.currentBatchResults[index]) {
            alert('Invalid batch result.');
            return;
        }

        const result = this.currentBatchResults[index];
        if (!result.success) {
            alert('Cannot save failed extraction as note.');
            return;
        }

        // Set extracted text and show note form
        this.extractedText = result.text;
        this.lastConfidence = result.confidence;
        
        // Pre-fill form
        document.getElementById('noteTitle').value = result.filename.replace(/\.[^/.]+$/, '');
        document.getElementById('noteChapter').value = '';
        document.getElementById('noteTopic').value = '';
        document.getElementById('noteTags').value = 'batch-upload, lecture-notes';
        
        this.showNoteForm();
    }

    viewBatchText(index) {
        if (!this.currentBatchResults || !this.currentBatchResults[index]) {
            alert('Invalid batch result.');
            return;
        }

        const result = this.currentBatchResults[index];
        if (!result.success) {
            alert('No text available for failed extraction.');
            return;
        }

        // Show text in a modal or new window
        const textWindow = window.open('', '_blank', 'width=600,height=400,scrollbars=yes');
        textWindow.document.write(`
            <html>
                <head>
                    <title>${result.filename} - Extracted Text</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 20px; line-height: 1.6; }
                        .header { border-bottom: 2px solid #ccc; padding-bottom: 10px; margin-bottom: 20px; }
                        .confidence { color: #4caf50; font-weight: bold; }
                        .content { white-space: pre-wrap; }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <h2>${result.filename}</h2>
                        <p>Confidence: <span class="confidence">${result.confidence}%</span> | Words: ${result.wordCount}</p>
                    </div>
                    <div class="content">${result.text}</div>
                </body>
            </html>
        `);
        textWindow.document.close();
    }

    playExtractedText() {
        if (this.extractedText && this.extractedText.trim().length > 0) {
            this.ttsManager.speakDirect(this.extractedText);
        } else {
            alert('No text available to read. Please extract text from an image first.');
        }
    }

    clearHistory() {
        if (confirm('Are you sure you want to clear all conversion history?')) {
            this.historyManager.clearHistory();
            this.refreshHistoryPanel();
            this.showSuccess('History cleared successfully');
        }
    }

    showError(message) {
        this.showMessage(message, 'error');
    }

    showSuccess(message) {
        this.showMessage(message, 'success');
    }

    showMessage(message, type) {
        const messageDiv = document.createElement('div');
        messageDiv.className = type;
        messageDiv.textContent = message;
        
        const container = document.querySelector('main');
        container.insertBefore(messageDiv, container.firstChild);
        
        setTimeout(() => {
            messageDiv.remove();
        }, 5000);
    }
}

// Initialize the app when DOM is loaded
let app;
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM Content Loaded - Initializing app...');
    app = new ImageTextConverter();
    window.app = app; // Make app globally accessible for debugging
    
    // Additional quiz button setup
    setTimeout(() => {
        const quizBtn = document.getElementById('generateQuizBtn');
        if (quizBtn) {
            console.log('Setting up quiz button click handler...');
            quizBtn.addEventListener('click', function(e) {
                e.preventDefault();
                console.log('QUIZ BUTTON CLICKED - Direct handler');
                
                if (app && app.generateQuiz) {
                    app.generateQuiz();
                } else {
                    console.error('App or generateQuiz method not available');
                    alert('Quiz generator not ready. Please refresh the page.');
                }
            });
        } else {
            console.error('Quiz button not found in DOM');
        }
    }, 2000);
});
