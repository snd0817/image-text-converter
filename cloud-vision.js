class CloudVisionAPI {
    constructor(apiKey = null) {
        this.apiKey = apiKey;
        this.baseUrl = 'https://vision.googleapis.com/v1/images:annotate';
    }

    setApiKey(key) {
        this.apiKey = key;
    }

    async extractText(imageFile) {
        if (!this.apiKey) {
            throw new Error('Google Cloud Vision API key not configured');
        }

        try {
            // Convert image to base64
            const base64Image = await this.fileToBase64(imageFile);
            
            const requestBody = {
                requests: [{
                    image: {
                        content: base64Image
                    },
                    features: [
                        { type: 'TEXT_DETECTION', maxResults: 1 },
                        { type: 'DOCUMENT_TEXT_DETECTION', maxResults: 1 }
                    ]
                }]
            };

            const response = await fetch(`${this.baseUrl}?key=${this.apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                throw new Error(`API request failed: ${response.status}`);
            }

            const result = await response.json();
            
            if (result.responses[0].error) {
                throw new Error(result.responses[0].error.message);
            }

            return this.parseVisionResponse(result.responses[0]);
        } catch (error) {
            console.error('Cloud Vision API Error:', error);
            throw error;
        }
    }

    parseVisionResponse(response) {
        const textAnnotations = response.textAnnotations || [];
        const fullTextAnnotation = response.fullTextAnnotation;
        
        let extractedText = '';
        let confidence = 0;
        let boundingBoxes = [];

        if (fullTextAnnotation) {
            extractedText = fullTextAnnotation.text;
            
            // Calculate average confidence
            const pages = fullTextAnnotation.pages || [];
            let totalConfidence = 0;
            let wordCount = 0;
            
            pages.forEach(page => {
                page.blocks?.forEach(block => {
                    block.paragraphs?.forEach(paragraph => {
                        paragraph.words?.forEach(word => {
                            totalConfidence += word.confidence || 0;
                            wordCount++;
                        });
                    });
                });
            });
            
            confidence = wordCount > 0 ? totalConfidence / wordCount : 0;
        } else if (textAnnotations.length > 0) {
            extractedText = textAnnotations[0].description;
            confidence = 0.8; // Default confidence for basic text detection
        }

        // Extract bounding boxes for word-level highlighting
        if (textAnnotations.length > 1) {
            boundingBoxes = textAnnotations.slice(1).map(annotation => ({
                text: annotation.description,
                boundingPoly: annotation.boundingPoly
            }));
        }

        return {
            text: extractedText,
            confidence: Math.round(confidence * 100),
            boundingBoxes: boundingBoxes,
            language: this.detectLanguage(fullTextAnnotation)
        };
    }

    detectLanguage(fullTextAnnotation) {
        if (!fullTextAnnotation?.pages?.[0]?.property?.detectedLanguages) {
            return 'en';
        }
        
        const detectedLanguages = fullTextAnnotation.pages[0].property.detectedLanguages;
        return detectedLanguages[0]?.languageCode || 'en';
    }

    async fileToBase64(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const base64 = reader.result.split(',')[1];
                resolve(base64);
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    async batchExtractText(imageFiles) {
        const requests = await Promise.all(
            imageFiles.map(async (file, index) => ({
                image: {
                    content: await this.fileToBase64(file)
                },
                features: [
                    { type: 'DOCUMENT_TEXT_DETECTION', maxResults: 1 }
                ]
            }))
        );

        const requestBody = { requests };

        const response = await fetch(`${this.baseUrl}?key=${this.apiKey}`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            throw new Error(`Batch API request failed: ${response.status}`);
        }

        const result = await response.json();
        return result.responses.map((response, index) => ({
            fileIndex: index,
            ...this.parseVisionResponse(response)
        }));
    }
}
