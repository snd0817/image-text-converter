# EduVision: Simplified Lecture Notes Organizer

A powerful educational web application that converts lecture images to organized, searchable notes with intelligent quiz generation capabilities. Perfect for students who want to digitize and organize their handwritten or printed lecture notes.

## 🎯 Core Purpose

Transform your lecture images into a structured, searchable knowledge base with automatic quiz generation for effective studying and revision.

## ✨ Key Features

### 📸 Image-to-Text Conversion
- **Dual OCR Engine Support**: Tesseract.js (local) and Google Cloud Vision API (cloud-based)
- **High Accuracy**: Advanced text recognition with confidence scoring
- **Smart Preprocessing**: Automatic image enhancement for better OCR accuracy
- **Multi-format Support**: JPEG, PNG, WebP, and other common image formats

### 📚 Chapter-wise Organization
- **Structured Notes**: Organize by chapters, topics, and custom tags
- **Auto-categorization**: Smart keyword extraction for easy classification
- **Hierarchical Navigation**: Browse notes by subject structure
- **Metadata Management**: Track creation dates, confidence scores, and sources

### 🔍 Advanced Search System
- **Global Search**: Find keywords across all saved notes instantly
- **Smart Filtering**: Filter by chapter, topic, or custom tags
- **Content Matching**: Search in titles, content, and extracted keywords
- **Relevance Scoring**: Results ranked by importance and match quality

### 🎯 Intelligent Quiz Generation
- **Multiple Question Types**: 
  - Multiple Choice Questions (MCQ)
  - Fill in the Blank
  - True/False statements
  - Short Answer questions
- **Difficulty Levels**: Easy, Medium, Hard
- **Targeted Quizzes**: Generate from specific chapters or topics
- **Export Options**: Save quizzes in TXT, JSON, or HTML formats

### 💾 Note Management
- **CRUD Operations**: Create, Read, Update, Delete notes
- **Batch Export**: Export all notes in multiple formats (TXT, CSV, JSON)
- **Statistics Dashboard**: Track your note collection growth
- **History Tracking**: Maintain complete processing history

### 🔊 Text-to-Speech Integration
- **Voice Playback**: Listen to extracted text with customizable voice settings
- **Speed Control**: Adjust reading speed and voice parameters
- **Multi-voice Support**: Choose from available system voices

## 🛠️ Technology Stack

### Frontend Technologies
- **HTML5**: Semantic markup with accessibility features
- **CSS3**: Modern responsive design with Grid and Flexbox
- **Vanilla JavaScript**: No framework dependencies for maximum compatibility
- **Web APIs**: File API, Canvas API, SpeechSynthesis API

### OCR and AI Technologies
- **Tesseract.js**: Client-side OCR processing
- **Google Cloud Vision API**: Cloud-based OCR with superior accuracy
- **NLP Processing**: Keyword extraction and text analysis
- **Custom Algorithms**: Quiz generation and content organization

### Data Management
- **LocalStorage**: Persistent client-side data storage
- **JSON**: Structured data format for notes and quizzes
- **Blob API**: File generation and download capabilities

## 🚀 Getting Started

### Quick Setup
1. **Open** the application in any modern web browser
2. **Configure** OCR settings (Tesseract for offline, Google Vision for accuracy)
3. **Upload** your first lecture image
4. **Save** the extracted text as a structured note
5. **Generate** your first quiz from saved notes

### For Google Cloud Vision API (Optional)
1. Create a Google Cloud Project
2. Enable the Vision API
3. Generate an API key
4. Enter the key in the API settings tab

## 📖 How to Use

### Creating Notes
1. **Upload Image**: Drag & drop or browse for lecture images
2. **Extract Text**: Choose OCR engine and process
3. **Save as Note**: Add title, chapter, topic, and tags
4. **Organize**: Use the filtering system to manage your notes

### Searching Notes
1. **Global Search**: Use the search bar to find specific keywords
2. **Filter by Category**: Select specific chapters or topics
3. **Browse Results**: View matched content with highlighting
4. **Expand Notes**: Click "Read" to view full note content

### Generating Quizzes
1. **Select Criteria**: Choose chapters, topics, and question types
2. **Set Parameters**: Number of questions and difficulty level
3. **Generate**: Create personalized quizzes from your notes
4. **Export**: Save quizzes for offline study or sharing

## 🎓 Educational Benefits

### For Students
- **Digitize Handwritten Notes**: Convert physical notes to searchable digital format
- **Organized Study Material**: Structure notes by subject and topic
- **Self-Assessment**: Generate quizzes for exam preparation
- **Efficient Revision**: Quick keyword search across all subjects

### Learning Outcomes
- **Computer Vision**: Understanding OCR technology
- **Information Organization**: Digital note-taking best practices
- **Study Techniques**: Active learning through quiz generation
- **Technology Integration**: Combining AI tools for education

## 🔒 Privacy & Security

- **Local Processing**: Primary processing happens in your browser
- **No Data Upload**: Images processed locally (except Google Vision API option)
- **Secure Storage**: All notes stored locally on your device
- **API Key Protection**: Secure handling of cloud service credentials

### **Natural Language Processing**
- Text tokenization and normalization
- Inverted index construction for search
- Sentiment analysis implementation
- Keyword extraction algorithms
- Fuzzy string matching using edit distance

### **Data Science Techniques**
- Statistical analysis of text data
- Search relevance scoring
- Performance optimization for large datasets
- API integration and error handling

### **Software Engineering**
- Modular architecture with separation of concerns
- Asynchronous programming with Promises
- Event-driven programming
- Responsive web design

## 🔬 Technical Implementation Details

### **Image Preprocessing Pipeline**
```javascript
// Automatic image enhancement for better OCR
1. Resize → 2. Grayscale → 3. Contrast Enhancement → 4. Noise Reduction
```

### **NLP Processing Pipeline**
```javascript
// Text analysis workflow
1. Tokenization → 2. Stop Word Removal → 3. Indexing → 4. Analysis
```

### **Search Algorithm**
- **Exact matching**: Direct token lookup in inverted index
- **Fuzzy matching**: Levenshtein distance-based similarity
- **Relevance scoring**: TF-IDF inspired ranking system

## Browser Compatibility

Works in all modern browsers that support:
- File API, Canvas API, Web Workers
- ES6+ JavaScript features
- Fetch API for cloud services
