// Direct test of quiz functionality
console.log('=== DIRECT QUIZ TEST ===');

// Test 1: Check if we can create a basic quiz
function directQuizTest() {
    console.log('Starting direct quiz test...');
    
    // Create test note data
    const testNote = {
        id: 'test1',
        text: "Photosynthesis is the process by which plants convert sunlight into energy. It occurs in chloroplasts and produces glucose and oxygen.",
        title: "Test Photosynthesis",
        chapter: "Biology",
        topic: "Plants",
        tags: ["test"],
        createdAt: new Date().toISOString()
    };
    
    console.log('Test note:', testNote);
    
    // Manual quiz generation logic
    const sentences = testNote.text.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 10);
    console.log('Sentences found:', sentences);
    
    if (sentences.length > 0) {
        const sentence = sentences[0];
        const words = sentence.split(' ').filter(w => w.length > 3);
        console.log('Words found:', words);
        
        if (words.length > 0) {
            const targetWord = words[1]; // Use second word
            const question = sentence.replace(new RegExp(`\\b${targetWord}\\b`, 'gi'), '______');
            
            const generatedQuestion = {
                type: 'fill-blank',
                question: question,
                correctAnswer: targetWord,
                source: testNote.title
            };
            
            console.log('Generated question:', generatedQuestion);
            return generatedQuestion;
        }
    }
    
    console.log('Failed to generate question');
    return null;
}

// Run the test
const testResult = directQuizTest();
if (testResult) {
    console.log('✅ Direct quiz generation successful!');
    console.log('Question:', testResult.question);
    console.log('Answer:', testResult.correctAnswer);
} else {
    console.log('❌ Direct quiz generation failed');
}
