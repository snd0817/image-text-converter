class ChatGPTQuizGenerator {
    constructor() {
        this.apiKey = localStorage.getItem('chatgpt_api_key') || '';
        this.baseURL = 'https://api.openai.com/v1/chat/completions';
    }

    setApiKey(apiKey) {
        this.apiKey = apiKey;
        localStorage.setItem('chatgpt_api_key', apiKey);
    }

    async generateQuizFromNotes(notes, options = {}) {
        if (!this.apiKey) {
            throw new Error('ChatGPT API key not set. Please add your API key in settings.');
        }

        const {
            questionCount = 5,
            questionTypes = ['multiple-choice', 'short-answer'],
            difficulty = 'medium',
            chapters = [],
            topics = []
        } = options;

        // Filter notes
        let filteredNotes = notes;
        if (chapters.length > 0) {
            filteredNotes = filteredNotes.filter(note => chapters.includes(note.chapter));
        }
        if (topics.length > 0) {
            filteredNotes = filteredNotes.filter(note => topics.includes(note.topic));
        }

        if (filteredNotes.length === 0) {
            throw new Error('No notes found matching the criteria');
        }

        // Combine notes text
        const combinedText = filteredNotes.map(note => 
            `Chapter: ${note.chapter}\nTopic: ${note.topic}\nContent: ${note.text}`
        ).join('\n\n');

        const prompt = this.createQuizPrompt(combinedText, questionCount, questionTypes, difficulty);

        try {
            const response = await fetch(this.baseURL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`
                },
                body: JSON.stringify({
                    model: 'gpt-3.5-turbo',
                    messages: [
                        {
                            role: 'system',
                            content: 'You are an expert educational quiz generator. Create high-quality quiz questions from the provided study notes.'
                        },
                        {
                            role: 'user',
                            content: prompt
                        }
                    ],
                    max_tokens: 2000,
                    temperature: 0.7
                })
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(`ChatGPT API error: ${errorData.error?.message || response.statusText}`);
            }

            const data = await response.json();
            const quizContent = data.choices[0].message.content;

            return this.parseQuizResponse(quizContent, filteredNotes);

        } catch (error) {
            console.error('ChatGPT API error:', error);
            throw error;
        }
    }

    createQuizPrompt(notesText, questionCount, questionTypes, difficulty) {
        const typesStr = questionTypes.join(', ');
        
        return `Create a ${difficulty} difficulty quiz with ${questionCount} questions from these study notes.

Question types to include: ${typesStr}

Study Notes:
${notesText}

Please format your response as JSON with this structure:
{
  "questions": [
    {
      "type": "multiple-choice",
      "question": "Question text here?",
      "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
      "correctAnswer": "A",
      "explanation": "Brief explanation"
    },
    {
      "type": "short-answer", 
      "question": "Question text here?",
      "sampleAnswer": "Expected answer",
      "explanation": "Brief explanation"
    }
  ]
}

Requirements:
- Create exactly ${questionCount} questions
- Use only the question types: ${typesStr}
- Make questions ${difficulty} difficulty level
- Base questions directly on the provided notes content
- Provide clear, accurate answers
- Include brief explanations`;
    }

    parseQuizResponse(response, sourceNotes) {
        try {
            // Try to extract JSON from response
            let jsonMatch = response.match(/\{[\s\S]*\}/);
            if (!jsonMatch) {
                throw new Error('No valid JSON found in response');
            }

            const quizData = JSON.parse(jsonMatch[0]);
            
            if (!quizData.questions || !Array.isArray(quizData.questions)) {
                throw new Error('Invalid quiz format received');
            }

            // Add metadata to questions
            quizData.questions.forEach(question => {
                question.source = 'ChatGPT';
                question.generatedAt = new Date().toISOString();
            });

            return {
                questions: quizData.questions,
                metadata: {
                    totalNotes: sourceNotes.length,
                    generatedAt: new Date().toISOString(),
                    source: 'ChatGPT API',
                    model: 'gpt-3.5-turbo'
                }
            };

        } catch (error) {
            console.error('Failed to parse ChatGPT response:', error);
            console.log('Raw response:', response);
            throw new Error('Failed to parse quiz from ChatGPT response');
        }
    }

    // Fallback to local generation if API fails
    async generateQuizWithFallback(notes, options) {
        try {
            return await this.generateQuizFromNotes(notes, options);
        } catch (error) {
            console.warn('ChatGPT generation failed, using local fallback:', error);
            
            // Use the existing local quiz generator as fallback
            if (window.app && window.app.quizGenerator) {
                return window.app.quizGenerator.generateQuiz(notes, options);
            }
            
            throw error;
        }
    }
}
