class QuizGenerator {
    constructor() {
        this.questionTypes = ['multiple-choice', 'fill-blank', 'true-false', 'short-answer'];
        this.difficultyLevels = ['easy', 'medium', 'hard'];
    }

    generateQuiz(notes, options = {}) {
        const {
            questionCount = 10,
            questionTypes = ['multiple-choice', 'fill-blank'],
            difficulty = 'medium',
            chapters = [],
            topics = []
        } = options;

        // Filter notes based on criteria
        let filteredNotes = notes;
        if (chapters.length > 0) {
            filteredNotes = filteredNotes.filter(note => chapters.includes(note.chapter));
        }
        if (topics.length > 0) {
            filteredNotes = filteredNotes.filter(note => topics.includes(note.topic));
        }

        if (filteredNotes.length === 0) {
            return { questions: [], error: 'No notes found matching the criteria' };
        }

        const questions = [];
        const usedSentences = new Set();

        for (let i = 0; i < questionCount && questions.length < questionCount; i++) {
            const randomNote = filteredNotes[Math.floor(Math.random() * filteredNotes.length)];
            const questionType = questionTypes[Math.floor(Math.random() * questionTypes.length)];
            
            const question = this.generateQuestion(randomNote, questionType, difficulty, usedSentences);
            if (question) {
                questions.push(question);
            }
        }

        return {
            questions: questions,
            metadata: {
                totalNotes: filteredNotes.length,
                generatedAt: new Date().toISOString(),
                criteria: { chapters, topics, difficulty }
            }
        };
    }

    generateQuestion(note, type, difficulty, usedSentences) {
        console.log('Generating question from note:', note.title);
        
        const sentences = note.text.split(/[.!?]+/)
            .map(s => s.trim())
            .filter(s => s.length > 15 && s.length < 300)
            .filter(s => !usedSentences.has(s));

        console.log('Available sentences:', sentences.length);

        if (sentences.length === 0) {
            console.log('No suitable sentences found for question generation');
            return null;
        }

        const sentence = sentences[Math.floor(Math.random() * sentences.length)];
        usedSentences.add(sentence);
        
        console.log('Selected sentence:', sentence);

        switch (type) {
            case 'multiple-choice':
                return this.generateMultipleChoice(sentence, note, difficulty);
            case 'fill-blank':
                return this.generateFillBlank(sentence, note, difficulty);
            case 'true-false':
                return this.generateTrueFalse(sentence, note, difficulty);
            case 'short-answer':
                return this.generateShortAnswer(sentence, note, difficulty);
            default:
                return this.generateMultipleChoice(sentence, note, difficulty);
        }
    }

    generateMultipleChoice(sentence, note, difficulty) {
        const words = sentence.split(/\s+/);
        const importantWords = words.filter(word => 
            word.length > 3 && 
            !/^(the|and|but|for|with|from|that|this|they|have|been|were|said|each|which|their|time|will|about|would|there|could|other)$/i.test(word)
        );

        console.log('Important words found:', importantWords.length);

        if (importantWords.length === 0) {
            console.log('No important words found, using any content word');
            const contentWords = words.filter(word => word.length > 2);
            if (contentWords.length === 0) return null;
            
            const targetWord = contentWords[Math.floor(Math.random() * contentWords.length)];
            const questionText = sentence.replace(new RegExp(`\\b${targetWord}\\b`, 'gi'), '______');
            
            return {
                type: 'multiple-choice',
                question: questionText,
                options: [targetWord, 'option1', 'option2', 'option3'].sort(() => Math.random() - 0.5),
                correctAnswer: targetWord,
                chapter: note.chapter || 'General',
                topic: note.topic || 'General',
                difficulty: difficulty,
                source: note.title
            };
        }

        const targetWord = importantWords[Math.floor(Math.random() * importantWords.length)];
        const questionText = sentence.replace(new RegExp(`\\b${targetWord}\\b`, 'gi'), '______');

        // Generate distractors
        const distractors = this.generateDistractors(targetWord, note.keywords, difficulty);
        const options = [targetWord, ...distractors].sort(() => Math.random() - 0.5);

        return {
            type: 'multiple-choice',
            question: questionText,
            options: options,
            correctAnswer: targetWord,
            chapter: note.chapter || 'General',
            topic: note.topic || 'General',
            difficulty: difficulty,
            source: note.title
        };
    }

    generateFillBlank(sentence, note, difficulty) {
        const words = sentence.split(/\s+/);
        const contentWords = words.filter(word => 
            word.length > 3 && 
            !/^(the|and|but|for|with|from|that|this|they|have|been|were|said|each|which|their|time|will|about|would|there|could|other)$/i.test(word)
        );

        if (contentWords.length === 0) return null;

        const targetWord = contentWords[Math.floor(Math.random() * contentWords.length)];
        const questionText = sentence.replace(new RegExp(`\\b${targetWord}\\b`, 'gi'), '______');

        return {
            type: 'fill-blank',
            question: questionText,
            correctAnswer: targetWord.toLowerCase(),
            chapter: note.chapter,
            topic: note.topic,
            difficulty: difficulty,
            source: note.title
        };
    }

    generateTrueFalse(sentence, note, difficulty) {
        // Create a true statement and sometimes modify it to be false
        const isFalse = Math.random() < 0.5;
        let questionText = sentence;
        let correctAnswer = true;

        if (isFalse) {
            // Simple modifications to make statement false
            const modifications = [
                { from: /\bnot\b/gi, to: '' },
                { from: /\bcan\b/gi, to: 'cannot' },
                { from: /\bis\b/gi, to: 'is not' },
                { from: /\bwill\b/gi, to: 'will not' }
            ];

            const mod = modifications[Math.floor(Math.random() * modifications.length)];
            if (mod.from.test(questionText)) {
                questionText = questionText.replace(mod.from, mod.to);
                correctAnswer = false;
            }
        }

        return {
            type: 'true-false',
            question: questionText,
            correctAnswer: correctAnswer,
            chapter: note.chapter,
            topic: note.topic,
            difficulty: difficulty,
            source: note.title
        };
    }

    generateShortAnswer(sentence, note, difficulty) {
        const questionStarters = [
            'What is',
            'Define',
            'Explain',
            'Describe',
            'How does',
            'Why is',
            'When does'
        ];

        const starter = questionStarters[Math.floor(Math.random() * questionStarters.length)];
        const mainConcept = note.keywords[0] || sentence.split(/\s+/).slice(0, 3).join(' ');

        return {
            type: 'short-answer',
            question: `${starter} ${mainConcept}?`,
            sampleAnswer: sentence,
            chapter: note.chapter,
            topic: note.topic,
            difficulty: difficulty,
            source: note.title
        };
    }

    generateDistractors(correctAnswer, keywords, difficulty) {
        const distractors = [];
        
        // Use keywords as potential distractors
        const keywordDistractors = keywords
            .filter(keyword => keyword.toLowerCase() !== correctAnswer.toLowerCase())
            .slice(0, 2);
        
        distractors.push(...keywordDistractors);

        // Add some generic distractors based on difficulty
        const genericDistractors = difficulty === 'easy' ? 
            ['none of the above', 'all of the above'] :
            ['insufficient data', 'depends on context', 'variable'];

        distractors.push(...genericDistractors);

        // Return 3 distractors
        return distractors.slice(0, 3);
    }

    exportQuiz(quiz, format = 'json') {
        switch (format) {
            case 'json':
                return JSON.stringify(quiz, null, 2);
            case 'txt':
                return this.formatQuizAsText(quiz);
            case 'html':
                return this.formatQuizAsHTML(quiz);
            default:
                return JSON.stringify(quiz, null, 2);
        }
    }

    formatQuizAsText(quiz) {
        let output = `Quiz Generated: ${new Date().toLocaleDateString()}\n`;
        output += `Total Questions: ${quiz.questions.length}\n\n`;

        quiz.questions.forEach((q, index) => {
            output += `Question ${index + 1}: ${q.question}\n`;
            
            if (q.type === 'multiple-choice') {
                q.options.forEach((option, i) => {
                    output += `${String.fromCharCode(65 + i)}. ${option}\n`;
                });
                output += `Correct Answer: ${q.correctAnswer}\n`;
            } else if (q.type === 'fill-blank') {
                output += `Answer: ${q.correctAnswer}\n`;
            } else if (q.type === 'true-false') {
                output += `Answer: ${q.correctAnswer ? 'True' : 'False'}\n`;
            } else if (q.type === 'short-answer') {
                output += `Sample Answer: ${q.sampleAnswer}\n`;
            }
            
            output += `Source: ${q.source} (${q.chapter}/${q.topic})\n\n`;
        });

        return output;
    }

    formatQuizAsHTML(quiz) {
        let html = `<h2>Quiz - ${new Date().toLocaleDateString()}</h2>`;
        html += `<p>Total Questions: ${quiz.questions.length}</p>`;

        quiz.questions.forEach((q, index) => {
            html += `<div class="quiz-question">`;
            html += `<h3>Question ${index + 1}</h3>`;
            html += `<p><strong>${q.question}</strong></p>`;
            
            if (q.type === 'multiple-choice') {
                html += `<ul>`;
                q.options.forEach((option, i) => {
                    html += `<li>${String.fromCharCode(65 + i)}. ${option}</li>`;
                });
                html += `</ul>`;
                html += `<p><em>Correct Answer: ${q.correctAnswer}</em></p>`;
            } else if (q.type === 'fill-blank') {
                html += `<p><em>Answer: ${q.correctAnswer}</em></p>`;
            } else if (q.type === 'true-false') {
                html += `<p><em>Answer: ${q.correctAnswer ? 'True' : 'False'}</em></p>`;
            }
            
            html += `<small>Source: ${q.source} (${q.chapter}/${q.topic})</small>`;
            html += `</div>`;
        });

        return html;
    }
}
