class BatchProcessor {
    constructor(imageConverter) {
        this.imageConverter = imageConverter;
        this.batchQueue = [];
        this.isProcessing = false;
        this.results = [];
    }

    async processBatch(files) {
        if (this.isProcessing) {
            throw new Error('Batch processing already in progress');
        }

        this.isProcessing = true;
        this.batchQueue = Array.from(files);
        this.results = [];

        try {
            for (let i = 0; i < this.batchQueue.length; i++) {
                const file = this.batchQueue[i];
                console.log(`Processing file ${i + 1}/${this.batchQueue.length}: ${file.name}`);
                
                // Update progress
                this.updateBatchProgress(i, this.batchQueue.length, file.name);
                
                // Process individual file
                const result = await this.processSingleFile(file);
                this.results.push(result);
            }

            return this.results;
        } finally {
            this.isProcessing = false;
        }
    }

    async processSingleFile(file) {
        try {
            // Preprocess if enabled
            let processedFile = file;
            if (this.imageConverter.enablePreprocessingCheck.checked) {
                const options = {
                    grayscale: this.imageConverter.grayscaleCheck.checked,
                    enhanceContrast: this.imageConverter.contrastCheck.checked,
                    denoise: this.imageConverter.denoiseCheck.checked
                };
                processedFile = await this.imageConverter.imageProcessor.preprocessImage(file, options);
            }

            // Extract text using selected OCR engine
            const ocrEngine = this.imageConverter.ocrEngineSelect.value;
            let ocrResult;

            if (ocrEngine === 'google') {
                ocrResult = await this.imageConverter.cloudVision.extractText(processedFile);
            } else {
                const workerReady = await this.imageConverter.ensureWorkerReady();
                if (!workerReady) throw new Error('OCR worker not ready');
                
                const { data: { text, confidence } } = await Tesseract.recognize(processedFile, 'eng');
                ocrResult = { text, confidence: Math.round(confidence) };
            }

            // Add to NLP processor
            const docId = this.imageConverter.nlpProcessor.addDocument(ocrResult.text, {
                filename: file.name,
                confidence: ocrResult.confidence || 0,
                ocrEngine: ocrEngine,
                batchProcessed: true
            });

            return {
                filename: file.name,
                docId: docId,
                text: ocrResult.text.trim(),
                confidence: ocrResult.confidence || 0,
                wordCount: ocrResult.text.trim().split(/\s+/).length,
                success: true
            };

        } catch (error) {
            console.error(`Error processing ${file.name}:`, error);
            return {
                filename: file.name,
                error: error.message,
                success: false
            };
        }
    }

    updateBatchProgress(current, total, filename) {
        const percentage = Math.round((current / total) * 100);
        const progressText = `Processing ${current + 1}/${total}: ${filename}`;
        
        // Update UI if progress elements exist
        if (this.imageConverter.progressFill) {
            this.imageConverter.progressFill.style.width = `${percentage}%`;
        }
        if (this.imageConverter.progressText) {
            this.imageConverter.progressText.textContent = progressText;
        }
    }

    generateBatchReport() {
        const successful = this.results.filter(r => r.success);
        const failed = this.results.filter(r => !r.success);
        
        const totalWords = successful.reduce((sum, r) => sum + r.wordCount, 0);
        const avgConfidence = successful.length > 0 
            ? successful.reduce((sum, r) => sum + r.confidence, 0) / successful.length 
            : 0;

        return {
            totalFiles: this.results.length,
            successful: successful.length,
            failed: failed.length,
            totalWords: totalWords,
            averageConfidence: Math.round(avgConfidence),
            results: this.results,
            processingTime: new Date().toISOString()
        };
    }

    exportBatchResults(format = 'json') {
        const report = this.generateBatchReport();
        
        if (format === 'json') {
            const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
            this.downloadFile(blob, `batch-results-${Date.now()}.json`);
        } else if (format === 'csv') {
            const csv = this.convertToCSV(report.results);
            const blob = new Blob([csv], { type: 'text/csv' });
            this.downloadFile(blob, `batch-results-${Date.now()}.csv`);
        } else if (format === 'txt') {
            const txt = successful.map(r => `=== ${r.filename} ===\n${r.text}\n\n`).join('');
            const blob = new Blob([txt], { type: 'text/plain' });
            this.downloadFile(blob, `batch-texts-${Date.now()}.txt`);
        }
    }

    convertToCSV(results) {
        const headers = ['Filename', 'Success', 'Confidence', 'Word Count', 'Text Preview'];
        const rows = results.map(r => [
            r.filename,
            r.success,
            r.confidence || 0,
            r.wordCount || 0,
            r.text ? r.text.substring(0, 100).replace(/"/g, '""') : r.error
        ]);
        
        return [headers, ...rows]
            .map(row => row.map(cell => `"${cell}"`).join(','))
            .join('\n');
    }

    downloadFile(blob, filename) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
}
