// Quick debug script to test quiz generator
function debugQuizGenerator() {
    console.log('=== Quiz Generator Debug ===');
    
    // Test 1: Check if classes exist
    console.log('NotesManager available:', typeof NotesManager !== 'undefined');
    console.log('QuizGenerator available:', typeof QuizGenerator !== 'undefined');
    
    if (typeof NotesManager === 'undefined' || typeof QuizGenerator === 'undefined') {
        console.error('Required classes not loaded');
        return;
    }
    
    // Test 2: Create test data
    const notesManager = new NotesManager();
    const quizGenerator = new QuizGenerator();
    
    // Add sample notes
    const sampleNotes = [
        {
            text: "Photosynthesis is the process by which plants convert sunlight into energy. Chloroplasts contain chlorophyll which captures light energy. The process produces glucose and oxygen as byproducts.",
            metadata: {
                title: "Photosynthesis Basics",
                chapter: "Biology Chapter 1", 
                topic: "Plant Biology",
                tags: ["biology", "plants", "energy"]
            }
        },
        {
            text: "Newton's first law of motion states that an object at rest will remain at rest unless acted upon by an external force. This is also known as the law of inertia.",
            metadata: {
                title: "Newton's First Law",
                chapter: "Physics Chapter 1",
                topic: "Motion and Forces", 
                tags: ["physics", "motion", "laws"]
            }
        }
    ];
    
    sampleNotes.forEach(note => {
        notesManager.createNote(note.text, note.metadata);
    });
    
    console.log('Created notes:', notesManager.getAllNotes().length);
    
    // Test 3: Generate quiz
    const options = {
        questionCount: 3,
        questionTypes: ['multiple-choice', 'fill-blank'],
        difficulty: 'medium',
        chapters: [],
        topics: []
    };
    
    console.log('Generating quiz with options:', options);
    
    try {
        const quiz = quizGenerator.generateQuiz(notesManager.getAllNotes(), options);
        console.log('Quiz result:', quiz);
        
        if (quiz.questions && quiz.questions.length > 0) {
            console.log('✅ Quiz generated successfully!');
            quiz.questions.forEach((q, i) => {
                console.log(`Q${i+1}: ${q.question}`);
                console.log(`Answer: ${q.correctAnswer || q.sampleAnswer}`);
            });
        } else {
            console.log('❌ No questions generated');
        }
    } catch (error) {
        console.error('Quiz generation failed:', error);
    }
}

// Auto-run when loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', debugQuizGenerator);
} else {
    debugQuizGenerator();
}
