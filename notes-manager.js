class NotesManager {
    constructor() {
        this.notes = this.loadNotesFromStorage();
        this.currentNoteId = null;
        this.chapters = new Set();
        this.topics = new Set();
        this.initializeFromExistingNotes();
    }

    loadNotesFromStorage() {
        try {
            const stored = localStorage.getItem('eduvision_notes');
            return stored ? JSON.parse(stored) : {};
        } catch (error) {
            console.error('Error loading notes:', error);
            return {};
        }
    }

    saveNotesToStorage() {
        try {
            localStorage.setItem('eduvision_notes', JSON.stringify(this.notes));
        } catch (error) {
            console.error('Error saving notes:', error);
        }
    }

    initializeFromExistingNotes() {
        Object.values(this.notes).forEach(note => {
            if (note.chapter) this.chapters.add(note.chapter);
            if (note.topic) this.topics.add(note.topic);
        });
    }

    createNote(text, metadata = {}) {
        const noteId = 'note_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        
        const note = {
            id: noteId,
            text: text,
            title: metadata.title || this.generateTitle(text),
            chapter: metadata.chapter || '',
            topic: metadata.topic || '',
            tags: metadata.tags || [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            source: metadata.source || 'image_upload',
            confidence: metadata.confidence || 0,
            keywords: this.extractKeywords(text)
        };

        this.notes[noteId] = note;
        
        if (note.chapter) this.chapters.add(note.chapter);
        if (note.topic) this.topics.add(note.topic);
        
        this.saveNotesToStorage();
        return noteId;
    }

    updateNote(noteId, updates) {
        if (this.notes[noteId]) {
            const oldChapter = this.notes[noteId].chapter;
            const oldTopic = this.notes[noteId].topic;
            
            this.notes[noteId] = {
                ...this.notes[noteId],
                ...updates,
                updatedAt: new Date().toISOString()
            };
            
            // Update chapter/topic sets
            if (updates.chapter && updates.chapter !== oldChapter) {
                this.chapters.add(updates.chapter);
            }
            if (updates.topic && updates.topic !== oldTopic) {
                this.topics.add(updates.topic);
            }
            
            this.saveNotesToStorage();
            return true;
        }
        return false;
    }

    deleteNote(noteId) {
        if (this.notes[noteId]) {
            delete this.notes[noteId];
            this.saveNotesToStorage();
            this.updateChapterTopicSets();
            return true;
        }
        return false;
    }

    updateChapterTopicSets() {
        this.chapters.clear();
        this.topics.clear();
        this.initializeFromExistingNotes();
    }

    searchNotes(query, filters = {}) {
        const results = [];
        const queryLower = query.toLowerCase();

        Object.values(this.notes).forEach(note => {
            let score = 0;
            let matches = [];

            // Apply filters
            if (filters.chapter && note.chapter !== filters.chapter) return;
            if (filters.topic && note.topic !== filters.topic) return;
            if (filters.tags && filters.tags.length > 0) {
                const hasTag = filters.tags.some(tag => note.tags.includes(tag));
                if (!hasTag) return;
            }

            // Search in title
            if (note.title.toLowerCase().includes(queryLower)) {
                score += 10;
                matches.push({ field: 'title', text: note.title });
            }

            // Search in text content
            const textMatches = this.findTextMatches(note.text, queryLower);
            if (textMatches.length > 0) {
                score += textMatches.length * 5;
                matches.push(...textMatches);
            }

            // Search in keywords
            const keywordMatches = note.keywords.filter(keyword => 
                keyword.toLowerCase().includes(queryLower)
            );
            if (keywordMatches.length > 0) {
                score += keywordMatches.length * 3;
                matches.push({ field: 'keywords', text: keywordMatches.join(', ') });
            }

            if (score > 0) {
                results.push({
                    note: note,
                    score: score,
                    matches: matches
                });
            }
        });

        return results.sort((a, b) => b.score - a.score);
    }

    findTextMatches(text, query) {
        const matches = [];
        const sentences = text.split(/[.!?]+/);
        
        sentences.forEach(sentence => {
            if (sentence.toLowerCase().includes(query)) {
                matches.push({
                    field: 'content',
                    text: sentence.trim(),
                    highlight: query
                });
            }
        });
        
        return matches;
    }

    generateTitle(text) {
        const words = text.trim().split(/\s+/).slice(0, 6);
        return words.join(' ') + (text.split(/\s+/).length > 6 ? '...' : '');
    }

    extractKeywords(text) {
        const stopWords = new Set(['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'are', 'was', 'were', 'be', 'been', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could', 'should']);
        
        const words = text.toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .split(/\s+/)
            .filter(word => word.length > 3 && !stopWords.has(word));
        
        const wordCount = {};
        words.forEach(word => {
            wordCount[word] = (wordCount[word] || 0) + 1;
        });
        
        return Object.entries(wordCount)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([word]) => word);
    }

    getChapters() {
        return Array.from(this.chapters).sort();
    }

    getTopics(chapter = null) {
        if (chapter) {
            const chapterTopics = Object.values(this.notes)
                .filter(note => note.chapter === chapter)
                .map(note => note.topic)
                .filter(topic => topic);
            return [...new Set(chapterTopics)].sort();
        }
        return Array.from(this.topics).sort();
    }

    getNotesByChapter(chapter) {
        return Object.values(this.notes)
            .filter(note => note.chapter === chapter)
            .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    }

    getNotesByTopic(topic) {
        return Object.values(this.notes)
            .filter(note => note.topic === topic)
            .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    }

    getAllNotes() {
        return Object.values(this.notes)
            .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    }

    getNotesStats() {
        const notes = Object.values(this.notes);
        return {
            totalNotes: notes.length,
            totalChapters: this.chapters.size,
            totalTopics: this.topics.size,
            averageWordsPerNote: notes.length > 0 ? 
                Math.round(notes.reduce((sum, note) => sum + note.text.split(/\s+/).length, 0) / notes.length) : 0,
            recentNotes: notes.slice(0, 5)
        };
    }

    exportNotes(format = 'json') {
        const notes = this.getAllNotes();
        
        switch (format) {
            case 'json':
                return JSON.stringify(notes, null, 2);
            case 'txt':
                return notes.map(note => 
                    `Chapter: ${note.chapter || 'Uncategorized'}\n` +
                    `Topic: ${note.topic || 'General'}\n` +
                    `Title: ${note.title}\n` +
                    `Content: ${note.text}\n` +
                    `Keywords: ${note.keywords.join(', ')}\n` +
                    `Created: ${new Date(note.createdAt).toLocaleDateString()}\n` +
                    '---\n'
                ).join('\n');
            case 'csv':
                const csvHeader = 'Chapter,Topic,Title,Content,Keywords,Created\n';
                const csvRows = notes.map(note => 
                    `"${note.chapter || ''}","${note.topic || ''}","${note.title}","${note.text.replace(/"/g, '""')}","${note.keywords.join('; ')}","${new Date(note.createdAt).toLocaleDateString()}"`
                ).join('\n');
                return csvHeader + csvRows;
            default:
                return JSON.stringify(notes, null, 2);
        }
    }
}
