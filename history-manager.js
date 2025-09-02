class HistoryManager {
    constructor() {
        this.storageKey = 'ocr-history';
        this.maxHistoryItems = 10;
    }

    saveToHistory(data) {
        try {
            const history = this.getHistory();
            const historyItem = {
                id: Date.now(),
                timestamp: new Date().toISOString(),
                filename: data.filename,
                text: data.text.substring(0, 500), // Store first 500 chars
                fullText: data.text,
                confidence: data.confidence,
                ocrEngine: data.ocrEngine,
                keywords: data.keywords?.slice(0, 5) || [], // Top 5 keywords
                sentiment: data.sentiment
            };

            history.unshift(historyItem);
            
            // Keep only the most recent items
            if (history.length > this.maxHistoryItems) {
                history.splice(this.maxHistoryItems);
            }

            localStorage.setItem(this.storageKey, JSON.stringify(history));
            return historyItem.id;
        } catch (error) {
            console.error('Failed to save to history:', error);
            return null;
        }
    }

    getHistory() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            return stored ? JSON.parse(stored) : [];
        } catch (error) {
            console.error('Failed to load history:', error);
            return [];
        }
    }

    getHistoryItem(id) {
        const history = this.getHistory();
        return history.find(item => item.id === id);
    }

    deleteHistoryItem(id) {
        try {
            const history = this.getHistory();
            const filtered = history.filter(item => item.id !== id);
            localStorage.setItem(this.storageKey, JSON.stringify(filtered));
            return true;
        } catch (error) {
            console.error('Failed to delete history item:', error);
            return false;
        }
    }

    clearHistory() {
        try {
            localStorage.removeItem(this.storageKey);
            return true;
        } catch (error) {
            console.error('Failed to clear history:', error);
            return false;
        }
    }

    generateHistoryHTML() {
        const history = this.getHistory();
        
        if (history.length === 0) {
            return '<p class="no-history">No previous conversions found.</p>';
        }

        return history.map(item => `
            <div class="history-item" data-id="${item.id}">
                <div class="history-header">
                    <strong>${item.filename}</strong>
                    <span class="history-date">${new Date(item.timestamp).toLocaleDateString()}</span>
                </div>
                <div class="history-preview">${item.text}...</div>
                <div class="history-meta">
                    <span class="confidence-badge ${this.getConfidenceClass(item.confidence)}">
                        ${item.confidence}% confidence
                    </span>
                    <span class="ocr-engine">${item.ocrEngine}</span>
                    ${item.sentiment ? `<span class="sentiment sentiment-${item.sentiment.label}">${item.sentiment.label}</span>` : ''}
                </div>
                <div class="history-actions">
                    <button onclick="app.historyManager.loadHistoryItem(${item.id})" class="load-btn">📄 Load</button>
                    <button onclick="app.historyManager.deleteHistoryItem(${item.id}); app.refreshHistoryPanel()" class="delete-btn">🗑️ Delete</button>
                </div>
            </div>
        `).join('');
    }

    getConfidenceClass(confidence) {
        if (confidence >= 80) return 'high';
        if (confidence >= 60) return 'medium';
        return 'low';
    }

    loadHistoryItem(id) {
        const item = this.getHistoryItem(id);
        if (item && window.app) {
            // Load the text into the main interface
            window.app.extractedText = item.fullText;
            window.app.extractedTextDiv.textContent = item.fullText;
            
            // Update confidence badge
            window.app.updateConfidenceBadge(item.confidence);
            
            // Show results section
            window.app.resultsSection.style.display = 'block';
            
            // Add to NLP processor for analysis
            window.app.currentDocId = window.app.nlpProcessor.addDocument(item.fullText, {
                filename: item.filename,
                confidence: item.confidence,
                ocrEngine: item.ocrEngine,
                fromHistory: true
            });
            
            // Update analysis panels
            window.app.updateAnalysisPanels();
            
            // Show success message
            window.app.showSuccess(`Loaded "${item.filename}" from history`);
        }
    }
}
