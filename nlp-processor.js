class NLPProcessor {
    constructor() {
        this.documents = [];
        this.invertedIndex = new Map();
        this.stopWords = new Set([
            'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
            'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the',
            'to', 'was', 'will', 'with', 'would', 'could', 'should', 'this',
            'these', 'they', 'them', 'their', 'there', 'where', 'when', 'what',
            'who', 'why', 'how', 'can', 'may', 'might', 'must', 'shall'
        ]);
    }

    addDocument(text, metadata = {}) {
        const docId = this.documents.length;
        const document = {
            id: docId,
            text: text,
            metadata: metadata,
            timestamp: new Date().toISOString(),
            tokens: this.tokenize(text),
            keywords: this.extractKeywords(text),
            sentiment: this.analyzeSentiment(text)
        };
        
        this.documents.push(document);
        this.updateIndex(document);
        return docId;
    }

    tokenize(text) {
        return text.toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .split(/\s+/)
            .filter(token => token.length > 2 && !this.stopWords.has(token));
    }

    extractKeywords(text, maxKeywords = 10) {
        const tokens = this.tokenize(text);
        const frequency = new Map();
        
        // Count token frequency
        tokens.forEach(token => {
            frequency.set(token, (frequency.get(token) || 0) + 1);
        });
        
        // Sort by frequency and return top keywords
        return Array.from(frequency.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, maxKeywords)
            .map(([word, freq]) => ({ word, frequency: freq }));
    }

    analyzeSentiment(text) {
        // Simple sentiment analysis using word lists
        const positiveWords = ['good', 'great', 'excellent', 'amazing', 'wonderful', 'fantastic', 'awesome', 'love', 'like', 'happy', 'pleased', 'satisfied', 'perfect', 'best', 'brilliant'];
        const negativeWords = ['bad', 'terrible', 'awful', 'horrible', 'hate', 'dislike', 'angry', 'frustrated', 'disappointed', 'worst', 'fail', 'problem', 'issue', 'error'];
        
        const tokens = this.tokenize(text);
        let positiveScore = 0;
        let negativeScore = 0;
        
        tokens.forEach(token => {
            if (positiveWords.includes(token)) positiveScore++;
            if (negativeWords.includes(token)) negativeScore++;
        });
        
        const totalSentimentWords = positiveScore + negativeScore;
        if (totalSentimentWords === 0) return { label: 'neutral', score: 0 };
        
        const score = (positiveScore - negativeScore) / totalSentimentWords;
        let label = 'neutral';
        if (score > 0.2) label = 'positive';
        else if (score < -0.2) label = 'negative';
        
        return { label, score: Math.round(score * 100) / 100 };
    }

    updateIndex(document) {
        document.tokens.forEach(token => {
            if (!this.invertedIndex.has(token)) {
                this.invertedIndex.set(token, []);
            }
            this.invertedIndex.get(token).push(document.id);
        });
    }

    search(query, options = {}) {
        const {
            fuzzy = true,
            maxResults = 10,
            includeMetadata = true
        } = options;
        
        const queryTokens = this.tokenize(query);
        const scores = new Map();
        
        queryTokens.forEach(token => {
            // Exact matches
            if (this.invertedIndex.has(token)) {
                this.invertedIndex.get(token).forEach(docId => {
                    scores.set(docId, (scores.get(docId) || 0) + 2);
                });
            }
            
            // Fuzzy matches
            if (fuzzy) {
                this.invertedIndex.forEach((docIds, indexToken) => {
                    if (this.calculateSimilarity(token, indexToken) > 0.7) {
                        docIds.forEach(docId => {
                            scores.set(docId, (scores.get(docId) || 0) + 1);
                        });
                    }
                });
            }
        });
        
        // Sort by score and return results
        const results = Array.from(scores.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, maxResults)
            .map(([docId, score]) => {
                const doc = this.documents[docId];
                return {
                    id: docId,
                    score: score,
                    text: doc.text,
                    keywords: doc.keywords,
                    sentiment: doc.sentiment,
                    metadata: includeMetadata ? doc.metadata : undefined,
                    highlights: this.getHighlights(doc.text, queryTokens)
                };
            });
        
        return results;
    }

    calculateSimilarity(str1, str2) {
        // Simple Levenshtein distance-based similarity
        const matrix = [];
        const len1 = str1.length;
        const len2 = str2.length;
        
        for (let i = 0; i <= len1; i++) {
            matrix[i] = [i];
        }
        
        for (let j = 0; j <= len2; j++) {
            matrix[0][j] = j;
        }
        
        for (let i = 1; i <= len1; i++) {
            for (let j = 1; j <= len2; j++) {
                if (str1.charAt(i - 1) === str2.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j - 1] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j] + 1
                    );
                }
            }
        }
        
        const maxLen = Math.max(len1, len2);
        return maxLen === 0 ? 1 : (maxLen - matrix[len1][len2]) / maxLen;
    }

    getHighlights(text, queryTokens) {
        const highlights = [];
        const lowerText = text.toLowerCase();
        
        queryTokens.forEach(token => {
            let index = 0;
            while ((index = lowerText.indexOf(token, index)) !== -1) {
                highlights.push({
                    start: index,
                    end: index + token.length,
                    term: token
                });
                index += token.length;
            }
        });
        
        return highlights.sort((a, b) => a.start - b.start);
    }

    getStatistics() {
        const totalDocs = this.documents.length;
        const totalTokens = this.documents.reduce((sum, doc) => sum + doc.tokens.length, 0);
        const avgTokensPerDoc = totalDocs > 0 ? Math.round(totalTokens / totalDocs) : 0;
        
        const sentimentDistribution = this.documents.reduce((acc, doc) => {
            acc[doc.sentiment.label] = (acc[doc.sentiment.label] || 0) + 1;
            return acc;
        }, {});
        
        return {
            totalDocuments: totalDocs,
            totalTokens: totalTokens,
            averageTokensPerDocument: avgTokensPerDoc,
            sentimentDistribution: sentimentDistribution,
            vocabularySize: this.invertedIndex.size
        };
    }

    exportIndex() {
        return {
            documents: this.documents,
            index: Object.fromEntries(this.invertedIndex),
            statistics: this.getStatistics()
        };
    }

    importIndex(data) {
        this.documents = data.documents || [];
        this.invertedIndex = new Map(Object.entries(data.index || {}));
    }
}
