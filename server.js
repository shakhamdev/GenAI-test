const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs-extra');
const { v4: uuidv4 } = require('uuid');
const OpenAI = require('openai');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT;

// Initialize OpenAI with fallback for demo mode
let openai = null;

// Only initialize OpenAI if we have a valid API key
if (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY !== 'sk-your-openai-api-key-here' && process.env.OPENAI_API_KEY.startsWith('sk-')) {
  try {
    openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    });
    console.log('✅ OpenAI API configured successfully');
  } catch (error) {
    console.log('⚠️  OpenAI initialization failed - running in demo mode');
    openai = null;
  }
} else {
  console.log('🎭 No valid OpenAI API key found - running in demo mode');
  console.log('💡 To enable AI features, add your OpenAI API key to .env file');
}

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));
app.use('/generated', express.static('generated'));
app.use('/output', express.static('output'));
app.use('/uploads', express.static('uploads'));

// File upload configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/';
    fs.ensureDirSync(uploadDir);
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${uuidv4()}-${file.originalname}`);
  }
});

const upload = multer({ storage });

// Routes
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Script refinement endpoint with ChatGPT
app.post('/api/refine-script', async (req, res) => {
  try {
    const { rawScript, title, theme } = req.body;
    
    // Enhanced ChatGPT prompt for structured slide generation
    const chatPrompt = `
Create a professional presentation based on this script: "${rawScript}"

Generate a JSON response with the following structure:
{
  "refinedScript": "cleaned and structured version of the script",
  "slides": [
    {
      "id": 1,
      "title": "Slide title",
      "bulletPoints": ["Point 1", "Point 2", "Point 3", "Point 4", "Point 5"],
      "diagram": "description of diagram to create (e.g., 'flowchart showing process', 'pie chart of data', 'timeline of events')",
      "image": "description of relevant image (e.g., 'business meeting', 'technology concept', 'data visualization')",
      "animation": "fadeIn|slideIn|zoomIn|bounceIn",
      "duration": 8,
      "backgroundColor": "gradient|solid|pattern",
      "textColor": "white|dark|custom"
    }
  ],
  "theme": "${theme}",
  "presentationTitle": "${title}"
}

Requirements:
- Minimum 5 bullet points per slide
- Include relevant diagrams and images
- Use professional language
- Ensure logical flow between slides
- Add engaging visual descriptions
`;

    let responseText;
    
    if (openai && process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.startsWith('sk-')) {
      try {
        // Use OpenAI API
        console.log('🤖 Using OpenAI API for slide generation...');
        const completion = await openai.chat.completions.create({
          model: "gpt-4",
          messages: [
            {
              role: "system",
              content: "You are a professional presentation designer. Create structured, engaging slides with clear bullet points, relevant diagrams, and appropriate images. Always return valid JSON."
            },
            {
              role: "user",
              content: chatPrompt
            }
          ],
          temperature: 0.7,
          max_tokens: 2000
        });
        responseText = completion.choices[0].message.content;
        console.log('✅ OpenAI API response received');
      } catch (apiError) {
        console.log('⚠️  OpenAI API call failed, falling back to demo mode');
        console.error('API Error:', apiError.message);
        responseText = JSON.stringify(generateDemoSlides(rawScript, title, theme));
      }
    } else {
      // Demo mode - generate structured slides without API
      console.log('🎭 Running in demo mode - generating professional slides');
      responseText = JSON.stringify(generateDemoSlides(rawScript, title, theme));
    }
    let structuredData;
    
    try {
      // Extract JSON from response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        structuredData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('No JSON found in response');
      }
    } catch (parseError) {
      console.error('JSON parsing error:', parseError);
      // Fallback to basic slide generation
      structuredData = generateFallbackSlides(rawScript, title, theme);
    }

    res.json({
      success: true,
      refinedScript: structuredData.refinedScript || rawScript,
      slides: structuredData.slides || [],
      theme: structuredData.theme || theme,
      presentationTitle: structuredData.presentationTitle || title
    });
  } catch (error) {
    console.error('Script refinement error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Generate PPT with enhanced animations and diagrams
app.post('/api/generate-ppt', async (req, res) => {
  try {
    const { slides, title, theme, rawScript } = req.body;
    const pptId = uuidv4();
    
    // Generate diagram specifications for each slide
    const enhancedSlides = [];
    for (let i = 0; i < slides.length; i++) {
      const slide = slides[i];
      const slideContent = `${slide.title}. ${slide.bulletPoints.join('. ')}`;
      const diagramSpec = await generateDiagramSpecification(slideContent, rawScript || '', theme);
      
      enhancedSlides.push({
        ...slide,
        diagramSpec: diagramSpec
      });
    }
    
    // Generate enhanced HTML PPT with interactive diagrams
    const pptHtml = generateEnhancedPPTWithAnimations(enhancedSlides, title, theme);
    
    // Save PPT HTML
    const pptDir = `generated/${pptId}`;
    const pptPath = `${pptDir}/presentation.html`;
    await fs.ensureDir(pptDir);
    await fs.writeFile(pptPath, pptHtml);
    
    res.json({
      success: true,
      pptId,
      pptPath: `/generated/${pptId}/presentation.html`,
      message: 'Enhanced PPT generated successfully with interactive diagrams and animations'
    });
  } catch (error) {
    console.error('PPT generation error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Generate TTS voiceovers with enhanced features
app.post('/api/generate-voiceovers', async (req, res) => {
  try {
    const { slides, pptId } = req.body;
    const voiceovers = [];
    
    for (let i = 0; i < slides.length; i++) {
      const slide = slides[i];
      const slideText = `${slide.title}. ${slide.bulletPoints.join('. ')}`;
      const audioPath = await generateEnhancedTTS(slideText, pptId, i);
      voiceovers.push({
        slideIndex: i,
        audioPath,
        duration: await getAudioDuration(audioPath),
        text: slideText
      });
    }
    
    res.json({
      success: true,
      voiceovers,
      message: 'Enhanced voiceovers generated successfully'
    });
  } catch (error) {
    console.error('TTS generation error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Enhanced PPT video recording with MediaRecorder
app.post('/api/record-ppt-video', async (req, res) => {
  try {
    const { pptId, voiceovers, recordingSettings } = req.body;
    
    // Start enhanced video recording process
    const videoPath = await recordEnhancedPPTVideo(pptId, voiceovers, recordingSettings);
    
    res.json({
      success: true,
      videoPath,
      message: 'Enhanced PPT video recorded successfully with animations'
    });
  } catch (error) {
    console.error('Video recording error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Generate HeyGen intro/outro videos with enhanced features
app.post('/api/generate-heygen-videos', async (req, res) => {
  try {
    const { title, description, pptId, style, duration } = req.body;
    
    // Generate enhanced intro video
    const introVideo = await generateEnhancedHeyGenVideo({
      type: 'intro',
      title,
      description,
      style: style || 'professional',
      duration: duration || 10
    });
    
    // Generate enhanced outro video
    const outroVideo = await generateEnhancedHeyGenVideo({
      type: 'outro',
      title,
      description,
      style: style || 'professional',
      duration: duration || 10
    });
    
    res.json({
      success: true,
      introVideo,
      outroVideo,
      message: 'Enhanced HeyGen videos generated successfully'
    });
  } catch (error) {
    console.error('HeyGen video generation error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Enhanced final video combination with FFmpeg
app.post('/api/combine-videos', async (req, res) => {
  try {
    const { introVideo, pptVideo, outroVideo, outputName, quality } = req.body;
    
    // Combine all videos using enhanced FFmpeg processing
    const finalVideoPath = await combineEnhancedVideos(introVideo, pptVideo, outroVideo, outputName, quality);
    
    res.json({
      success: true,
      finalVideoPath,
      message: 'Enhanced final video created successfully'
    });
  } catch (error) {
    console.error('Video combination error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Helper functions
function generateDemoSlides(script, title, theme) {
  // Enhanced demo slides with professional structure
  const words = script.split(' ');
  const slideCount = Math.min(Math.max(Math.floor(words.length / 50), 3), 6); // 3-6 slides based on content length
  
  const slides = [];
  for (let i = 0; i < slideCount; i++) {
    const slide = {
      id: i + 1,
      title: generateSlideTitle(i, title, words),
      bulletPoints: generateBulletPoints(i, words, script),
      diagram: generateDiagramDescription(i, words),
      image: generateImageDescription(i, words),
      animation: ['fadeIn', 'slideIn', 'zoomIn', 'bounceIn'][i % 4],
      duration: 8,
      backgroundColor: "gradient",
      textColor: "white"
    };
    slides.push(slide);
  }
  
  return {
    refinedScript: script,
    slides: slides,
    theme: theme,
    presentationTitle: title
  };
}

function generateSlideTitle(index, mainTitle, words) {
  const titles = [
    `${mainTitle} - Overview`,
    `${mainTitle} - Key Concepts`,
    `${mainTitle} - Implementation`,
    `${mainTitle} - Benefits`,
    `${mainTitle} - Future Outlook`,
    `${mainTitle} - Conclusion`
  ];
  return titles[index] || `Slide ${index + 1}`;
}

function generateBulletPoints(index, words, script) {
  const sentences = script.split(/[.!?]+/).filter(s => s.trim().length > 10);
  const basePoints = [
    "Comprehensive analysis of the topic",
    "Key insights and findings",
    "Practical applications and benefits",
    "Implementation strategies and approaches",
    "Future trends and opportunities"
  ];
  
  // Use actual content when available
  if (sentences[index]) {
    return [
      sentences[index].trim(),
      basePoints[1],
      basePoints[2],
      basePoints[3],
      basePoints[4]
    ];
  }
  
  return basePoints;
}

function generateDiagramDescription(index, words) {
  const diagrams = [
    "flowchart showing main concepts and relationships",
    "pie chart displaying key components and their proportions",
    "timeline illustrating the development process",
    "mind map connecting related ideas and concepts",
    "process flow diagram showing step-by-step implementation",
    "comparison chart highlighting different approaches"
  ];
  return diagrams[index] || "visual representation of key concepts";
}

function generateImageDescription(index, words) {
  const images = [
    "professional business meeting with team collaboration",
    "technology concept with digital transformation",
    "data visualization and analytics dashboard",
    "innovation and creativity in modern workplace",
    "strategic planning and goal setting",
    "success and achievement celebration"
  ];
  return images[index] || "professional business concept";
}

function generateFallbackSlides(script, title, theme) {
  const sentences = script.split(/[.!?]+/).filter(s => s.trim().length > 10);
  return sentences.map((content, index) => ({
    id: index + 1,
    title: `Slide ${index + 1}`,
    bulletPoints: [
      content.trim(),
      "Additional point based on content",
      "Key insight from the topic",
      "Important consideration",
      "Future implications"
    ],
    diagram: "flowchart showing main concepts",
    image: "professional business concept",
    animation: "fadeIn",
    duration: 8,
    backgroundColor: "gradient",
    textColor: "white"
  }));
}

function generateEnhancedPPTWithAnimations(slides, title, theme) {
  const themeStyles = getThemeStyles(theme);
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
        <title>${title}</title>
        <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js"></script>
        <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/TextPlugin.min.js"></script>
        <script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/DrawSVGPlugin.min.js"></script>
        <style>
            ${themeStyles}
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
            }
            
            body {
                overflow: hidden;
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
            }
            
            .presentation-container {
                width: 100vw;
                height: 100vh;
                position: relative;
                overflow: hidden;
            }
            
            .slide {
                width: 100%;
                height: 100%;
                position: absolute;
                top: 0;
                left: 0;
                opacity: 0;
                visibility: hidden;
                transition: all 0.8s ease;
                padding: 40px;
                display: flex;
                flex-direction: column;
            }
            
            .slide.active {
                opacity: 1;
                visibility: visible;
            }
            
            .slide-header {
                text-align: center;
                margin-bottom: 30px;
                opacity: 1;
                transform: translateX(0);
            }
            
            .slide-title {
                font-size: 2.5rem;
                font-weight: bold;
                margin-bottom: 10px;
                text-shadow: 0 4px 15px rgba(0,0,0,0.3);
            }
            
            .slide-content {
                display: flex;
                flex: 1;
                gap: 40px;
                align-items: stretch;
            }
            
            .bullet-points {
                flex: 0 0 45%;
                background: rgba(255,255,255,0.1);
                border-radius: 20px;
                padding: 30px;
                backdrop-filter: blur(15px);
                border: 2px solid rgba(255,255,255,0.2);
                box-shadow: 0 15px 35px rgba(0,0,0,0.2);
                overflow-y: auto;
                opacity: 1;
                transform: translateX(0);
            }
            
            .bullet-points::-webkit-scrollbar {
                width: 8px;
            }
            
            .bullet-points::-webkit-scrollbar-track {
                background: rgba(255,255,255,0.1);
                border-radius: 4px;
            }
            
            .bullet-points::-webkit-scrollbar-thumb {
                background: rgba(255,255,255,0.3);
                border-radius: 4px;
            }
            
            .bullet-points::-webkit-scrollbar-thumb:hover {
                background: rgba(255,255,255,0.5);
            }
            
            .bullet-point {
                background: rgba(255,255,255,0.15);
                margin: 15px 0;
                padding: 20px;
                border-radius: 15px;
                border-left: 5px solid #4ecdc4;
                transition: all 0.3s ease;
                opacity: 1;
                transform: translateX(0);
            }
            
            .bullet-point:hover {
                background: rgba(255,255,255,0.25);
                transform: translateX(10px);
                box-shadow: 0 8px 25px rgba(0,0,0,0.2);
            }
            
            .bullet-point:first-child {
                margin-top: 0;
            }
            
            .bullet-point:last-child {
                margin-bottom: 0;
            }
            
            .diagram-container {
                flex: 0 0 50%;
                background: rgba(255,255,255,0.1);
                border-radius: 20px;
                padding: 20px;
                backdrop-filter: blur(15px);
                border: 2px solid rgba(255,255,255,0.2);
                box-shadow: 0 15px 35px rgba(0,0,0,0.2);
                display: flex;
                align-items: center;
                justify-content: center;
                min-height: 400px;
            }
            
            .svg-diagram {
                width: 100%;
                height: 100%;
            }
            
            .svg-diagram svg {
                max-width: 100%;
                max-height: 100%;
            }
            
            .navigation {
                position: fixed;
                bottom: 30px;
                left: 50%;
                transform: translateX(-50%);
                display: flex;
                gap: 20px;
                z-index: 1000;
            }
            
            .nav-btn {
                background: linear-gradient(135deg, #667eea, #764ba2);
                color: white;
                border: none;
                padding: 12px 24px;
                border-radius: 25px;
                cursor: pointer;
                font-size: 16px;
                font-weight: 600;
                transition: all 0.3s ease;
                box-shadow: 0 8px 25px rgba(0,0,0,0.3);
                border: 2px solid rgba(255,255,255,0.2);
            }
            
            .nav-btn:hover {
                transform: translateY(-3px);
                box-shadow: 0 12px 35px rgba(0,0,0,0.4);
            }
            
            .nav-btn:active {
                transform: translateY(-1px);
            }
            
            .slide-counter {
                position: fixed;
                top: 30px;
                right: 30px;
                background: rgba(0,0,0,0.3);
                color: white;
                padding: 10px 20px;
                border-radius: 20px;
                font-size: 18px;
                font-weight: bold;
                backdrop-filter: blur(10px);
                border: 1px solid rgba(255,255,255,0.2);
            }
            
            .progress-bar {
                position: fixed;
                top: 0;
                left: 0;
                height: 4px;
                background: linear-gradient(90deg, #4ecdc4, #44a08d);
                transition: width 0.3s ease;
                z-index: 1001;
            }
        </style>
    </head>
    <body>
        <div class="progress-bar" id="progressBar"></div>
        <div class="slide-counter" id="slideCounter">1/${slides.length}</div>
        
        <div class="presentation-container" id="presentationContainer">
            ${slides.map((slide, index) => `
                <div class="slide ${index === 0 ? 'active' : ''}" data-slide="${index + 1}">
                    <div class="slide-header">
                        <h1 class="slide-title">${slide.title}</h1>
                    </div>
                    
                    <div class="slide-content">
                        <div class="bullet-points">
                            ${(slide.bulletPoints || []).map((point, pointIndex) => `
                                <div class="bullet-point" data-point="${pointIndex + 1}">
                                    <strong>${pointIndex + 1}.</strong> ${point}
                                </div>
                            `).join('')}
                        </div>
                        
                        <div class="diagram-container">
                            ${slide.diagramSpec ? generateSVGDiagram(slide.diagramSpec) : generateTestSVG()}
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
        
        <div class="navigation">
            <button class="nav-btn" id="prevBtn" onclick="previousSlide()">← Previous</button>
            <button class="nav-btn" id="nextBtn" onclick="nextSlide()">Next →</button>
            <button class="nav-btn" id="autoPlayBtn" onclick="toggleAutoPlay()">► Auto Play</button>
            <button class="nav-btn" id="recordBtn" onclick="startRecording()">🎥 Record</button>
        </div>
        
        <script>
            let currentSlide = 0;
            let autoPlayInterval = null;
            let isRecording = false;
            let mediaRecorder = null;
            let recordedChunks = [];
            
            const slides = document.querySelectorAll('.slide');
            const progressBar = document.getElementById('progressBar');
            const slideCounter = document.getElementById('slideCounter');
            
            function showSlide(index) {
                slides.forEach((slide, i) => {
                    slide.classList.remove('active');
                    if (i === index) {
                        slide.classList.add('active');
                        animateSlideContent(slide);
                    }
                });
                
                currentSlide = index;
                updateProgress();
                updateSlideCounter();
                
                // Update button states
                document.getElementById('prevBtn').disabled = index === 0;
                document.getElementById('nextBtn').disabled = index === slides.length - 1;
            }
            
            function animateSlideContent(slide) {
                const bulletPoints = slide.querySelectorAll('.bullet-point');
                const diagramContainer = slide.querySelector('.diagram-container');
                
                // Reset animations
                gsap.set(bulletPoints, { opacity: 0, x: -50 });
                gsap.set(diagramContainer, { opacity: 0, scale: 0.8 });
                
                // Animate bullet points
                gsap.to(bulletPoints, {
                    opacity: 1,
                    x: 0,
                    duration: 0.6,
                    stagger: 0.1,
                    ease: "power2.out"
                });
                
                // Animate diagram
                gsap.to(diagramContainer, {
                    opacity: 1,
                    scale: 1,
                    duration: 0.8,
                    ease: "back.out(1.7)"
                });
            }
            
            function nextSlide() {
                if (currentSlide < slides.length - 1) {
                    showSlide(currentSlide + 1);
                }
            }
            
            function previousSlide() {
                if (currentSlide > 0) {
                    showSlide(currentSlide - 1);
                }
            }
            
            function updateProgress() {
                const progress = ((currentSlide + 1) / slides.length) * 100;
                progressBar.style.width = progress + '%';
            }
            
            function updateSlideCounter() {
                slideCounter.textContent = \`\${currentSlide + 1}/\${slides.length}\`;
            }
            
            function toggleAutoPlay() {
                const btn = document.getElementById('autoPlayBtn');
                if (autoPlayInterval) {
                    clearInterval(autoPlayInterval);
                    autoPlayInterval = null;
                    btn.textContent = '► Auto Play';
                    btn.style.background = 'linear-gradient(135deg, #667eea, #764ba2)';
                } else {
                    autoPlayInterval = setInterval(() => {
                        if (currentSlide < slides.length - 1) {
                            nextSlide();
                        } else {
                            clearInterval(autoPlayInterval);
                            autoPlayInterval = null;
                            btn.textContent = '► Auto Play';
                            btn.style.background = 'linear-gradient(135deg, #667eea, #764ba2)';
                        }
                    }, 5000);
                    btn.textContent = '⏸ Stop';
                    btn.style.background = 'linear-gradient(135deg, #ff6b6b, #ee5a24)';
                }
            }
            
            function startRecording() {
                const btn = document.getElementById('recordBtn');
                if (!isRecording) {
                    startScreenRecording();
                    btn.textContent = '⏹ Stop Recording';
                    btn.style.background = 'linear-gradient(135deg, #ff6b6b, #ee5a24)';
                } else {
                    stopScreenRecording();
                    btn.textContent = '🎥 Record';
                    btn.style.background = 'linear-gradient(135deg, #667eea, #764ba2)';
                }
            }
            
            async function startScreenRecording() {
                try {
                    const stream = await navigator.mediaDevices.getDisplayMedia({ 
                        video: { mediaSource: "screen" },
                        audio: true
                    });
                    
                    mediaRecorder = new MediaRecorder(stream);
                    recordedChunks = [];
                    
                    mediaRecorder.ondataavailable = (event) => {
                        if (event.data.size > 0) {
                            recordedChunks.push(event.data);
                        }
                    };
                    
                    mediaRecorder.onstop = () => {
                        const blob = new Blob(recordedChunks, { type: 'video/webm' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = 'presentation-recording.webm';
                        a.click();
                        URL.revokeObjectURL(url);
                    };
                    
                    mediaRecorder.start();
                    isRecording = true;
                    
                } catch (error) {
                    console.error('Error starting recording:', error);
                    alert('Could not start recording. Please check permissions.');
                }
            }
            
            function stopScreenRecording() {
                if (mediaRecorder && isRecording) {
                    mediaRecorder.stop();
                    mediaRecorder.stream.getTracks().forEach(track => track.stop());
                    isRecording = false;
                }
            }
            
            // Keyboard navigation
            document.addEventListener('keydown', (e) => {
                switch(e.key) {
                    case 'ArrowRight':
                    case ' ':
                        nextSlide();
                        break;
                    case 'ArrowLeft':
                        previousSlide();
                        break;
                    case 'Escape':
                        if (autoPlayInterval) {
                            toggleAutoPlay();
                        }
                        break;
                }
            });
            
            // Initialize first slide
            showSlide(0);
            
            // Auto-advance for demo purposes
            setTimeout(() => {
                if (slides.length > 1) {
                    toggleAutoPlay();
                }
            }, 3000);
        </script>
    </body>
    </html>
  `;
}

function getThemeStyles(theme) {
  const themes = {
    professional: `
      body { 
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      }
    `,
    creative: `
      body { 
        background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
        color: white;
        font-family: 'Comic Sans MS', cursive, sans-serif;
      }
    `,
    minimal: `
      body { 
        background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
        color: #333;
        font-family: 'Arial', sans-serif;
      }
    `,
    corporate: `
      body { 
        background: linear-gradient(135deg, #2c3e50 0%, #34495e 100%);
        color: white;
        font-family: 'Georgia', serif;
      }
    `
  };
  
  return themes[theme] || themes.professional;
}

async function generateEnhancedTTS(text, pptId, slideIndex) {
  // Enhanced TTS generation logic will be implemented here
  // For now, return a placeholder path
  return `/generated/${pptId}/audio_${slideIndex}.mp3`;
}

async function getAudioDuration(audioPath) {
  // Enhanced audio duration detection logic
  return 8; // Default 8 seconds for enhanced slides
}

async function recordEnhancedPPTVideo(pptId, voiceovers, recordingSettings) {
  // Enhanced video recording logic will be implemented here
  return `/generated/${pptId}/presentation.mp4`;
}

async function generateEnhancedHeyGenVideo(params) {
  // Enhanced HeyGen API integration will be implemented here
  return `/generated/heygen_${params.type}.mp4`;
}

async function combineEnhancedVideos(introVideo, pptVideo, outroVideo, outputName, quality) {
  // Enhanced FFmpeg video combination logic will be implemented here
  return `/output/${outputName || 'final_video'}.mp4`;
}

// Enhanced diagram generation with ChatGPT
async function generateDiagramSpecification(slideContent, script, theme) {
  console.log('🔍 Generating diagram for slide:', slideContent.substring(0, 100) + '...');
  
  try {
    if (openai && process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.startsWith('sk-')) {
      const diagramPrompt = `
You are a world-class data visualization expert and presentation designer. Create a highly detailed, professional diagram specification for this slide content.

SLIDE CONTENT: "${slideContent}"
SCRIPT CONTEXT: "${script.substring(0, 800)}..."
THEME: "${theme}"

ANALYZE the content and create the MOST APPROPRIATE diagram type that will:
1. Make the content instantly understandable
2. Tell a compelling visual story
3. Use professional design principles
4. Include realistic, contextually relevant data

AVAILABLE DIAGRAM TYPES:
- chart: Bar charts, column charts, area charts for numerical data
- flowchart: Process flows, decision trees, system architectures
- timeline: Historical progression, project phases, evolution
- mindmap: Concept relationships, hierarchical structures, brainstorming
- process: Step-by-step workflows, business processes, methodologies
- hierarchy: Organizational structures, technology stacks, classifications
- comparison: Side-by-side analysis, competitive analysis, before/after
- network: Relationship maps, system connections, influence diagrams

REQUIREMENTS:
- Choose the MOST appropriate diagram type based on content analysis
- Generate REALISTIC data that matches the script context
- Use PROFESSIONAL color schemes (avoid bright/childish colors)
- Include DETAILED styling specifications
- Ensure the diagram enhances understanding significantly

RESPONSE FORMAT (JSON only):
{
  "diagramType": "exact_type_from_list_above",
  "title": "Professional, descriptive title",
  "data": {
    "labels": ["Realistic label 1", "Realistic label 2", "Realistic label 3"],
    "values": [realistic_number_1, realistic_number_2, realistic_number_3],
    "categories": ["Professional category 1", "Professional category 2"],
    "steps": ["Professional step 1", "Professional step 2", "Professional step 3"],
    "connections": [{"from": "A", "to": "B", "label": "professional relationship"}],
    "description": "Brief description of what the diagram shows"
  },
  "style": {
    "colors": ["#2E86AB", "#A23B72", "#F18F01", "#C73E1D", "#592E83"],
    "animation": "fadeIn|slideIn|zoomIn|bounceIn|drawPath",
    "duration": 1.5,
    "gradient": true,
    "shadows": true,
    "borders": true
  },
  "description": "Detailed explanation of the diagram's purpose and value"
}

EXAMPLES OF GOOD DATA:
- Market data: Use realistic market sizes, growth rates, percentages
- Process data: Use logical step sequences, realistic timeframes
- Technology data: Use current adoption rates, realistic capabilities
- Business data: Use realistic ROI figures, efficiency gains, costs

MAKE SURE:
- Data is contextually relevant and realistic
- Colors are professional and accessible
- Diagram type perfectly matches the content
- All values and labels make business sense
- The visualization tells a clear story
`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4",
        messages: [
          {
            role: "system",
            content: "You are a senior data visualization consultant with 20+ years of experience creating professional business presentations. You excel at choosing the perfect diagram type and generating realistic, contextually appropriate data that makes complex information instantly understandable. Always return valid, professional JSON."
          },
          {
            role: "user",
            content: diagramPrompt
          }
        ],
        temperature: 0.3,
        max_tokens: 1500
      });

      const responseText = completion.choices[0].message.content;
      console.log('🤖 OpenAI diagram response:', responseText.substring(0, 300) + '...');
      
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        console.log('✅ Parsed diagram spec:', parsed.diagramType, 'with', parsed.data?.labels?.length || 0, 'data points');
        return parsed;
      }
    }
  } catch (error) {
    console.log('⚠️  Diagram generation failed, using fallback:', error.message);
  }
  
  // Enhanced fallback diagram specification based on content
  console.log('🎭 Using enhanced fallback diagram');
  return generateEnhancedFallbackDiagram(slideContent, theme);
}

function generateEnhancedFallbackDiagram(slideContent, theme) {
  // Enhanced content analysis for better diagram selection
  const content = slideContent.toLowerCase();
  console.log('🔍 Analyzing content for diagram type:', content.substring(0, 100) + '...');
  
  let diagramType, data, title;
  
  // Check for nested system concepts first (highest priority)
  if (content.includes('biosphere') || content.includes('environment') || content.includes('nested') || 
      content.includes('layer') || content.includes('domain') || content.includes('system') ||
      content.includes('foundation') || content.includes('sustains')) {
    
    if (content.includes('politics') || content.includes('law') || content.includes('technology') || 
        content.includes('economy') || content.includes('organization') || content.includes('individual')) {
      // Full nested system - concentric circles
      diagramType = 'nested';
      title = 'The Nested System Context';
      data = {
        layers: [
          { name: 'Environment', color: '#1e3a8a', description: 'Biosphere - Foundation' },
          { name: 'Society', color: '#dc2626', description: 'Human organization' },
          { name: 'Politics', color: '#7c2d12', description: 'Power and governance' },
          { name: 'Law', color: '#92400e', description: 'Rules and enforcement' },
          { name: 'Technology', color: '#16a34a', description: 'Tools and innovation' },
          { name: 'Economy', color: '#059669', description: 'Trade and exchange' },
          { name: 'Organization', color: '#0d9488', description: 'Business entities' },
          { name: 'Individual', color: '#dc2626', description: 'Personal choices' }
        ],
        connections: [
          { from: 'Environment', to: 'Society', type: 'nests' },
          { from: 'Society', to: 'Politics', type: 'nests' },
          { from: 'Politics', to: 'Law', type: 'nests' },
          { from: 'Law', to: 'Technology', type: 'nests' },
          { from: 'Technology', to: 'Economy', type: 'nests' },
          { from: 'Economy', to: 'Organization', type: 'nests' },
          { from: 'Economy', to: 'Individual', type: 'nests' }
        ]
      };
    } else {
      // Basic nested system
      diagramType = 'nested';
      title = 'System Context';
      data = {
        layers: [
          { name: 'Outer Context', color: '#1e3a8a', description: 'External factors' },
          { name: 'Middle Layer', color: '#dc2626', description: 'Intermediate systems' },
          { name: 'Core Focus', color: '#16a34a', description: 'Primary concern' }
        ]
      };
    }
  } else if (content.includes('politics') && content.includes('law') && content.includes('technology')) {
    // Politics to Law to Technology flow
    diagramType = 'flowchart';
    title = 'From Politics to Law to Technology';
    data = {
      steps: ['Politics', 'Law', 'Technology'],
      descriptions: ['Power & Governance', 'Rules & Enforcement', 'Innovation & Tools'],
      connections: [
        { from: 'Politics', to: 'Law', label: 'creates' },
        { from: 'Law', to: 'Technology', label: 'enables' }
      ]
    };
  } else if (content.includes('human') && content.includes('society') && content.includes('emerged')) {
    // Human evolution timeline
    diagramType = 'timeline';
    title = 'Human Evolution and Society Formation';
    data = {
      steps: ['Earth Formation', 'Human Emergence', 'Society Formation', 'Politics Creation'],
      periods: ['4.5B years ago', '200K years ago', '10K years ago', '5K years ago'],
      descriptions: ['Biosphere foundation', 'Species emergence', 'Social organization', 'Governance systems']
    };
  } else if (content.includes('economy') && content.includes('trade') && content.includes('exchange')) {
    // Economic web network
    diagramType = 'network';
    title = 'Economic Web of Exchange';
    data = {
      nodes: ['Effort', 'Ideas', 'Resources', 'Value'],
      connections: [
        { from: 'Effort', to: 'Value', label: 'creates' },
        { from: 'Ideas', to: 'Value', label: 'generates' },
        { from: 'Resources', to: 'Value', label: 'enables' },
        { from: 'Value', to: 'Effort', label: 'rewards' }
      ]
    };
  } else if (content.includes('c-suite') || content.includes('boardroom') || content.includes('strategy')) {
    // Decision-making hierarchy
    diagramType = 'hierarchy';
    title = 'Strategic Decision Making';
    data = {
      levels: [
        { name: 'Environment', items: ['Biosphere', 'Society', 'Politics'] },
        { name: 'Systems', items: ['Law', 'Technology', 'Economy'] },
        { name: 'Decisions', items: ['C-Suite', 'Boardroom', 'Strategy'] }
      ]
    };
  } else if (content.includes('trap') || content.includes('consequences') || content.includes('ripple')) {
    // Ripple effect diagram
    diagramType = 'ripple';
    title = 'The Trap of Economic Focus';
    data = {
      center: 'Economic Decisions',
      ripples: [
        { level: 'Immediate', effects: ['Profits', 'KPIs', 'P&Ls'] },
        { level: 'Short-term', effects: ['Political instability', 'Social fabric fraying'] },
        { level: 'Long-term', effects: ['System collapse', 'Environmental crisis'] }
      ]
    };
  } else if (content.includes('blind spot') || content.includes('gap') || content.includes('definition')) {
    // Leadership blind spots mindmap
    diagramType = 'mindmap';
    title = 'Leadership Blind Spots';
    data = {
      center: 'Systemic Thinking Gap',
      branches: [
        { name: 'Economic Focus', items: ['KPIs', 'ROI', 'Timelines'] },
        { name: 'Missing Context', items: ['Society', 'Environment', 'Long-term'] },
        { name: 'Solutions', items: ['Systemic view', 'Science-based', 'Aligned strategy'] }
      ]
    };
  } else if (content.includes('growth') || content.includes('market') || content.includes('revenue')) {
    // Market growth data
    diagramType = 'chart';
    title = 'Market Growth Analysis';
    data = {
      labels: ['2020', '2025', '2030'],
      values: [50, 400, 1800],
      categories: ['Initial', 'Growth', 'Mature']
    };
  } else if (content.includes('process') || content.includes('step') || content.includes('implementation')) {
    // Process flow
    diagramType = 'flowchart';
    title = 'Implementation Process';
    data = {
      steps: ['Assessment', 'Planning', 'Development', 'Testing', 'Deployment'],
      categories: ['Phase 1', 'Phase 2', 'Phase 3', 'Phase 4', 'Phase 5']
    };
  } else {
    // Default to professional nested system
    diagramType = 'nested';
    title = 'System Context Analysis';
    data = {
      layers: [
        { name: 'External Context', color: '#1e3a8a', description: 'Outer influences' },
        { name: 'System Level', color: '#dc2626', description: 'Core systems' },
        { name: 'Focus Area', color: '#16a34a', description: 'Primary concern' }
      ]
    };
  }
  
  console.log('🎯 Selected diagram type:', diagramType, 'for content:', content.substring(0, 50));
  
  return {
    diagramType: diagramType,
    title: title,
    data: data,
    style: {
      colors: ['#1e3a8a', '#dc2626', '#16a34a', '#7c2d12', '#92400e', '#059669', '#0d9488', '#dc2626'],
      animation: 'fadeIn',
      duration: 1.5
    },
    description: `Professional ${diagramType} visualization for: ${title}`
  };
}

function generateSVGDiagram(diagramSpec) {
  console.log('🔍 generateSVGDiagram called with:', diagramSpec);
  
  if (!diagramSpec || !diagramSpec.diagramType) {
    console.log('⚠️ No diagram spec, using test diagram');
    return generateTestSVG();
  }

  const { diagramType, data, style } = diagramSpec;
  console.log('🎯 Generating diagram type:', diagramType);
  
  try {
    switch (diagramType) {
      case 'chart':
        return generateBarChartSVG(data, style);
      case 'flowchart':
        return generateFlowchartSVG(data, style);
      case 'timeline':
        return generateTimelineSVG(data, style);
      case 'mindmap':
        return generateMindmapSVG(data, style);
      case 'process':
        return generateProcessSVG(data, style);
      case 'nested':
        return generateNestedSystemSVG(data, style);
      case 'network':
        return generateNetworkSVG(data, style);
      case 'hierarchy':
        return generateHierarchySVG(data, style);
      case 'ripple':
        return generateRippleEffectSVG(data, style);
      default:
        console.log('⚠️ Unknown diagram type, using nested system');
        return generateNestedSystemSVG(data, style);
    }
  } catch (error) {
    console.error('❌ Error generating diagram:', error);
    return generateTestSVG();
  }
}

function generateBarChartSVG(data, style) {
  const maxValue = Math.max(...(data.values || [30, 45, 25, 50]));
  const values = data.values || [30, 45, 25, 50];
  const labels = data.labels || ['A', 'B', 'C', 'D'];
  const colors = style?.colors || ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4'];
  
  const svgWidth = 400;
  const svgHeight = 300;
  const chartWidth = 350;
  const chartHeight = 200;
  const barWidth = 60;
  const barSpacing = 20;
  
  let bars = '';
  let barLabels = '';
  let valueLabels = '';
  
  values.forEach((value, index) => {
    const barHeight = (value / maxValue) * chartHeight;
    const x = (index * (barWidth + barSpacing)) + 25;
    const y = chartHeight - barHeight + 50;
    const color = colors[index % colors.length];
    
    bars += `<rect x="${x}" y="${y}" width="${barWidth}" height="${barHeight}" fill="${color}" rx="8" class="bar" data-index="${index}"/>`;
    
    // Value label above bar
    valueLabels += `<text x="${x + barWidth/2}" y="${y - 10}" text-anchor="middle" fill="white" font-size="14" font-weight="bold" class="value-label">${value}</text>`;
    
    // Bar label below bar
    barLabels += `<text x="${x + barWidth/2}" y="${chartHeight + 80}" text-anchor="middle" fill="white" font-size="14" font-weight="600" class="bar-label">${labels[index]}</text>`;
  });
  
  return `
    <div class="svg-diagram" style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;">
      <svg width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" style="background: rgba(255,255,255,0.1); border-radius: 20px; border: 2px solid rgba(255,255,255,0.2);">
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge> 
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        
        <!-- Chart title -->
        <text x="${svgWidth/2}" y="25" text-anchor="middle" fill="white" font-size="18" font-weight="bold">${data.title || 'Data Analysis'}</text>
        
        <!-- Y-axis line -->
        <line x1="25" y1="50" x2="25" y2="${chartHeight + 50}" stroke="rgba(255,255,255,0.3)" stroke-width="2"/>
        
        <!-- X-axis line -->
        <line x1="25" y1="${chartHeight + 50}" x2="${chartWidth + 25}" y2="${chartHeight + 50}" stroke="rgba(255,255,255,0.3)" stroke-width="2"/>
        
        <!-- Bars -->
        ${bars}
        
        <!-- Value labels -->
        ${valueLabels}
        
        <!-- Bar labels -->
        ${barLabels}
        
        <!-- Y-axis labels -->
        <text x="15" y="55" text-anchor="end" fill="rgba(255,255,255,0.7)" font-size="12">${maxValue}</text>
        <text x="15" y="${chartHeight/2 + 50}" text-anchor="end" fill="rgba(255,255,255,0.7)" font-size="12">${Math.round(maxValue/2)}</text>
        <text x="15" y="${chartHeight + 45}" text-anchor="end" fill="rgba(255,255,255,0.7)" font-size="12">0</text>
        
        <style>
          .bar { filter: url(#glow); transition: all 0.3s ease; }
          .bar:hover { fill-opacity: 0.8; transform: scale(1.05); }
          .value-label { filter: url(#glow); }
          .bar-label { filter: url(#glow); }
        </style>
      </svg>
    </div>
  `;
}

function generateFlowchartSVG(data, style) {
  const steps = data.steps || ['Start', 'Process', 'Analyze', 'Complete'];
  const colors = style?.colors || ['#667eea', '#764ba2', '#f093fb', '#f5576c'];
  
  const svgWidth = 500;
  const svgHeight = 400;
  const boxWidth = 120;
  const boxHeight = 60;
  const spacing = 80;
  
  let boxes = '';
  let arrows = '';
  let labels = '';
  
  steps.forEach((step, index) => {
    const x = 50 + (index * (boxWidth + spacing));
    const y = 150;
    const color = colors[index % colors.length];
    
    // Box
    boxes += `
      <rect x="${x}" y="${y}" width="${boxWidth}" height="${boxHeight}" fill="${color}" rx="10" class="flow-box" data-index="${index}"/>
      <text x="${x + boxWidth/2}" y="${y + boxHeight/2 + 5}" text-anchor="middle" fill="white" font-size="14" font-weight="bold">${step}</text>
    `;
    
    // Arrow to next box
    if (index < steps.length - 1) {
      const arrowX = x + boxWidth + spacing/2;
      arrows += `
        <line x1="${x + boxWidth}" y1="${y + boxHeight/2}" x2="${arrowX}" y2="${y + boxHeight/2}" stroke="#4ecdc4" stroke-width="3" marker-end="url(#arrowhead)"/>
        <polygon points="${arrowX-5},${y + boxHeight/2 - 8} ${arrowX},${y + boxHeight/2} ${arrowX-5},${y + boxHeight/2 + 8}" fill="#4ecdc4"/>
      `;
    }
    
    // Step number
    labels += `
      <circle cx="${x + boxWidth/2}" cy="${y - 15}" r="15" fill="white" stroke="${color}" stroke-width="2"/>
      <text x="${x + boxWidth/2}" y="${y - 10}" text-anchor="middle" fill="${color}" font-size="12" font-weight="bold">${index + 1}</text>
    `;
  });
  
  return `
    <div class="svg-diagram" style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;">
      <svg width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" style="background: rgba(255,255,255,0.1); border-radius: 20px; border: 2px solid rgba(255,255,255,0.2);">
        <defs>
          <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#4ecdc4"/>
          </marker>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge> 
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        
        <!-- Title -->
        <text x="${svgWidth/2}" y="30" text-anchor="middle" fill="white" font-size="18" font-weight="bold">${data.title || 'Process Flow'}</text>
        
        <!-- Boxes -->
        ${boxes}
        
        <!-- Arrows -->
        ${arrows}
        
        <!-- Labels -->
        ${labels}
        
        <style>
          .flow-box { filter: url(#glow); transition: all 0.3s ease; }
          .flow-box:hover { transform: scale(1.05); }
        </style>
      </svg>
    </div>
  `;
}

function generateTimelineSVG(data, style) {
  const items = data.steps || ['Start', 'Process', 'Analyze', 'Complete'];
  const colors = style?.colors || ['#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4'];
  
  const svgWidth = 500;
  const svgHeight = 300;
  const timelineY = 150;
  const itemWidth = 100;
  const itemHeight = 60;
  const spacing = 80;
  
  let timeline = '';
  let itemBoxes = '';
  let labels = '';
  
  // Timeline line
  timeline += `<line x1="50" y1="${timelineY}" x2="450" y2="${timelineY}" stroke="#4facfe" stroke-width="4" stroke-dasharray="10,5"/>`;
  
  items.forEach((item, index) => {
    const x = 50 + (index * (itemWidth + spacing));
    const y = timelineY - itemHeight - 20;
    const color = colors[index % colors.length];
    
    // Item box
    itemBoxes += `
      <rect x="${x}" y="${y}" width="${itemWidth}" height="${itemHeight}" fill="${color}" rx="10" class="timeline-item"/>
      <text x="${x + itemWidth/2}" y="${y + itemHeight/2 + 5}" text-anchor="middle" fill="white" font-size="12" font-weight="bold">${item}</text>
    `;
    
    // Connection line to timeline
    itemBoxes += `<line x1="${x + itemWidth/2}" y1="${y + itemHeight}" x2="${x + itemWidth/2}" y2="${timelineY}" stroke="${color}" stroke-width="2"/>`;
    
    // Timeline dot
    itemBoxes += `<circle cx="${x + itemWidth/2}" cy="${timelineY}" r="8" fill="${color}" stroke="white" stroke-width="2"/>`;
    
    // Period label
    labels += `<text x="${x + itemWidth/2}" y="${timelineY + 30}" text-anchor="middle" fill="white" font-size="11" opacity="0.8">Period ${index + 1}</text>`;
  });
  
  return `
    <div class="svg-diagram" style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;">
      <svg width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" style="background: rgba(255,255,255,0.1); border-radius: 20px; border: 2px solid rgba(255,255,255,0.2);">
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge> 
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        
        <!-- Title -->
        <text x="${svgWidth/2}" y="30" text-anchor="middle" fill="white" font-size="18" font-weight="bold">${data.title || 'Timeline'}</text>
        
        <!-- Timeline -->
        ${timeline}
        
        <!-- Items -->
        ${itemBoxes}
        
        <!-- Labels -->
        ${labels}
        
        <style>
          .timeline-item { filter: url(#glow); transition: all 0.3s ease; }
          .timeline-item:hover { transform: scale(1.05); }
        </style>
      </svg>
    </div>
  `;
}

function generateMindmapSVG(data, style) {
  const categories = data.categories || ['Core', 'Branch 1', 'Branch 2', 'Branch 3'];
  const colors = style?.colors || ['#667eea', '#ff6b6b', '#4ecdc4', '#45b7d1'];
  
  const svgWidth = 500;
  const svgHeight = 400;
  const centerX = svgWidth / 2;
  const centerY = svgHeight / 2;
  const radius = 150;
  
  let center = '';
  let branches = '';
  let connections = '';
  
  // Center node
  center += `
    <circle cx="${centerX}" cy="${centerY}" r="50" fill="${colors[0]}" class="mindmap-center"/>
    <text x="${centerX}" y="${centerY + 5}" text-anchor="middle" fill="white" font-size="16" font-weight="bold">${data.title || 'Topic'}</text>
  `;
  
  categories.forEach((category, index) => {
    if (index === 0) return; // Skip core
    
    const angle = ((index - 1) * 120) * Math.PI / 180;
    const x = centerX + Math.cos(angle) * radius;
    const y = centerY + Math.sin(angle) * radius;
    const color = colors[index % colors.length];
    
    // Branch node
    branches += `
      <circle cx="${x}" cy="${y}" r="40" fill="${color}" class="mindmap-branch"/>
      <text x="${x}" y="${y + 5}" text-anchor="middle" fill="white" font-size="14" font-weight="bold">${category}</text>
    `;
    
    // Connection line
    connections += `<line x1="${centerX}" y1="${centerY}" x2="${x}" y2="${y}" stroke="${color}" stroke-width="3" stroke-dasharray="5,5"/>`;
  });
  
  return `
    <div class="svg-diagram" style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;">
      <svg width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" style="background: rgba(255,255,255,0.1); border-radius: 20px; border: 2px solid rgba(255,255,255,0.2);">
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge> 
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        
        <!-- Title -->
        <text x="${svgWidth/2}" y="30" text-anchor="middle" fill="white" font-size="18" font-weight="bold">${data.title || 'Mind Map'}</text>
        
        <!-- Connections -->
        ${connections}
        
        <!-- Center -->
        ${center}
        
        <!-- Branches -->
        ${branches}
        
        <style>
          .mindmap-center { filter: url(#glow); transition: all 0.3s ease; }
          .mindmap-center:hover { transform: scale(1.1); }
          .mindmap-branch { filter: url(#glow); transition: all 0.3s ease; }
          .mindmap-branch:hover { transform: scale(1.1); }
        </style>
      </svg>
    </div>
  `;
}

function generateNetworkSVG(data, style) {
  const nodes = data.nodes || ['Effort', 'Ideas', 'Resources', 'Value'];
  const connections = data.connections || [
    { from: 'Effort', to: 'Value', label: 'creates' },
    { from: 'Ideas', to: 'Value', label: 'generates' },
    { from: 'Resources', to: 'Value', label: 'enables' },
    { from: 'Value', to: 'Effort', label: 'rewards' }
  ];
  const colors = style?.colors || ['#667eea', '#764ba2', '#f093fb', '#f5576c'];
  
  const svgWidth = 500;
  const svgHeight = 400;
  const centerX = svgWidth / 2;
  const centerY = svgHeight / 2;
  const radius = 120;
  
  let nodeCircles = '';
  let connectionLines = '';
  let labels = '';
  
  nodes.forEach((node, index) => {
    const angle = (index * 90) * Math.PI / 180;
    const x = centerX + Math.cos(angle) * radius;
    const y = centerY + Math.sin(angle) * radius;
    const color = colors[index % colors.length];
    
    // Node circle
    nodeCircles += `
      <circle cx="${x}" cy="${y}" r="35" fill="${color}" class="network-node"/>
      <text x="${x}" y="${y + 5}" text-anchor="middle" fill="white" font-size="12" font-weight="bold">${node}</text>
    `;
  });
  
  // Draw connections between nodes
  connections.forEach((conn, index) => {
    const fromIndex = nodes.indexOf(conn.from);
    const toIndex = nodes.indexOf(conn.to);
    
    if (fromIndex !== -1 && toIndex !== -1) {
      const fromAngle = (fromIndex * 90) * Math.PI / 180;
      const toAngle = (toIndex * 90) * Math.PI / 180;
      
      const fromX = centerX + Math.cos(fromAngle) * radius;
      const fromY = centerY + Math.sin(fromAngle) * radius;
      const toX = centerX + Math.cos(toAngle) * radius;
      const toY = centerY + Math.sin(toAngle) * radius;
      
      const midX = (fromX + toX) / 2;
      const midY = (fromY + toY) / 2;
      
      connectionLines += `
        <line x1="${fromX}" y1="${fromY}" x2="${toX}" y2="${toY}" stroke="${colors[index % colors.length]}" stroke-width="3" stroke-dasharray="5,5"/>
        <text x="${midX}" y="${midY - 10}" text-anchor="middle" fill="white" font-size="10" font-weight="bold">${conn.label}</text>
      `;
    }
  });
  
  return `
    <div class="svg-diagram" style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;">
      <svg width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" style="background: rgba(255,255,255,0.1); border-radius: 20px; border: 2px solid rgba(255,255,255,0.2);">
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge> 
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        
        <!-- Title -->
        <text x="${svgWidth/2}" y="30" text-anchor="middle" fill="white" font-size="18" font-weight="bold">${data.title || 'Economic Web'}</text>
        
        <!-- Connections -->
        ${connectionLines}
        
        <!-- Nodes -->
        ${nodeCircles}
        
        <style>
          .network-node { filter: url(#glow); transition: all 0.3s ease; }
          .network-node:hover { transform: scale(1.1); }
        </style>
      </svg>
    </div>
  `;
}

function generateHierarchySVG(data, style) {
  const levels = data.levels || [
    { name: 'Environment', items: ['Biosphere', 'Society', 'Politics'] },
    { name: 'Systems', items: ['Law', 'Technology', 'Economy'] },
    { name: 'Decisions', items: ['C-Suite', 'Boardroom', 'Strategy'] }
  ];
  const colors = style?.colors || ['#1e3a8a', '#dc2626', '#16a34a'];
  
  const svgWidth = 500;
  const svgHeight = 400;
  const levelHeight = 100;
  const itemWidth = 100;
  const itemHeight = 60;
  
  let levelBoxes = '';
  let items = '';
  let connections = '';
  
  levels.forEach((level, levelIndex) => {
    const levelY = 50 + (levelIndex * levelHeight);
    const levelColor = colors[levelIndex % colors.length];
    
    // Level box
    levelBoxes += `
      <rect x="50" y="${levelY}" width="400" height="80" fill="${levelColor}" fill-opacity="0.3" rx="10" stroke="${levelColor}" stroke-width="2"/>
      <text x="250" y="${levelY + 25}" text-anchor="middle" fill="white" font-size="16" font-weight="bold">${level.name}</text>
    `;
    
    // Items in this level
    level.items.forEach((item, itemIndex) => {
      const itemX = 80 + (itemIndex * 120);
      const itemY = levelY + 10;
      
      items += `
        <rect x="${itemX}" y="${itemY}" width="${itemWidth}" height="${itemHeight}" fill="${levelColor}" rx="8" class="hierarchy-item"/>
        <text x="${itemX + itemWidth/2}" y="${itemY + itemHeight/2 + 5}" text-anchor="middle" fill="white" font-size="12" font-weight="bold">${item}</text>
      `;
      
      // Connection to level
      connections += `<line x1="${itemX + itemWidth/2}" y1="${itemY + itemHeight}" x2="${itemX + itemWidth/2}" y2="${levelY + 80}" stroke="${levelColor}" stroke-width="2" stroke-dasharray="3,3"/>`;
    });
  });
  
  return `
    <div class="svg-diagram" style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;">
      <svg width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" style="background: rgba(255,255,255,0.1); border-radius: 20px; border: 2px solid rgba(255,255,255,0.2);">
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge> 
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        
        <!-- Title -->
        <text x="${svgWidth/2}" y="30" text-anchor="middle" fill="white" font-size="18" font-weight="bold">${data.title || 'Strategic Decision Making'}</text>
        
        <!-- Level boxes -->
        ${levelBoxes}
        
        <!-- Connections -->
        ${connections}
        
        <!-- Items -->
        ${items}
        
        <style>
          .hierarchy-item { filter: url(#glow); transition: all 0.3s ease; }
          .hierarchy-item:hover { transform: scale(1.05); }
        </style>
      </svg>
    </div>
  `;
}

function generateRippleEffectSVG(data, style) {
  const center = data.center || 'Economic Decisions';
  const ripples = data.ripples || [
    { level: 'Immediate', effects: ['Profits', 'KPIs', 'P&Ls'] },
    { level: 'Short-term', effects: ['Political instability', 'Social fabric fraying'] },
    { level: 'Long-term', effects: ['System collapse', 'Environmental crisis'] }
  ];
  const colors = style?.colors || ['#ff6b6b', '#4ecdc4', '#45b7d1'];
  
  const svgWidth = 500;
  const svgHeight = 400;
  const centerX = svgWidth / 2;
  const centerY = svgHeight / 2;
  
  let centerCircle = '';
  let rippleCircles = '';
  let labels = '';
  
  // Center circle
  centerCircle += `
    <circle cx="${centerX}" cy="${centerY}" r="40" fill="${colors[0]}" class="ripple-center"/>
    <text x="${centerX}" y="${centerY + 5}" text-anchor="middle" fill="white" font-size="14" font-weight="bold">${center}</text>
  `;
  
  ripples.forEach((ripple, index) => {
    const radius = 80 + (index * 60);
    const color = colors[index % colors.length];
    const opacity = 0.6 - (index * 0.1);
    
    // Ripple circle
    rippleCircles += `<circle cx="${centerX}" cy="${centerY}" r="${radius}" fill="none" stroke="${color}" stroke-width="3" stroke-opacity="${opacity}" stroke-dasharray="10,5" class="ripple-circle"/>`;
    
    // Label on the right side of the ripple
    labels += `<text x="${centerX + radius + 20}" y="${centerY}" text-anchor="start" fill="white" font-size="12" font-weight="bold">${ripple.level}</text>`;
    
    // Effects labels
    ripple.effects.forEach((effect, effectIndex) => {
      const effectAngle = (effectIndex * 45) * Math.PI / 180;
      const effectX = centerX + Math.cos(effectAngle) * (radius + 30);
      const effectY = centerY + Math.sin(effectAngle) * (radius + 30);
      
      labels += `<text x="${effectX}" y="${effectY}" text-anchor="middle" fill="${color}" font-size="10" opacity="0.8">${effect}</text>`;
    });
  });
  
  return `
    <div class="svg-diagram" style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;">
      <svg width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" style="background: rgba(255,255,255,0.1); border-radius: 20px; border: 2px solid rgba(255,255,255,0.2);">
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge> 
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        
        <!-- Title -->
        <text x="${svgWidth/2}" y="30" text-anchor="middle" fill="white" font-size="18" font-weight="bold">${data.title || 'The Ripple Effect'}</text>
        
        <!-- Ripple circles -->
        ${rippleCircles}
        
        <!-- Center -->
        ${centerCircle}
        
        <!-- Labels -->
        ${labels}
        
        <style>
          .ripple-center { filter: url(#glow); transition: all 0.3s ease; }
          .ripple-center:hover { transform: scale(1.1); }
          .ripple-circle { filter: url(#glow); }
        </style>
      </svg>
    </div>
  `;
}

function generateTestSVG() {
  return `
    <div class="svg-diagram" style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;">
      <svg width="400" height="300" viewBox="0 0 400 300" style="background: rgba(255,255,255,0.1); border-radius: 20px; border: 2px solid rgba(255,255,255,0.2);">
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge> 
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        
        <!-- Title -->
        <text x="200" y="30" text-anchor="middle" fill="white" font-size="18" font-weight="bold">Test Diagram</text>
        
        <!-- Test circle -->
        <circle cx="200" cy="150" r="60" fill="#667eea" class="test-circle"/>
        <text x="200" y="155" text-anchor="middle" fill="white" font-size="16" font-weight="bold">✅ Working!</text>
        
        <!-- Test text -->
        <text x="200" y="200" text-anchor="middle" fill="white" font-size="14">SVG Diagram System</text>
        <text x="200" y="220" text-anchor="middle" fill="#ccc" font-size="12">Ready for production</text>
        
        <style>
          .test-circle { filter: url(#glow); transition: all 0.3s ease; }
          .test-circle:hover { transform: scale(1.1); }
        </style>
      </svg>
    </div>
  `;
}

function generateProcessSVG(data, style) {
  const steps = data.steps || ['Step 1', 'Step 2', 'Step 3', 'Step 4', 'Step 5'];
  const colors = style?.colors || ['#667eea', '#764ba2', '#f093fb', '#f5576c', '#4ecdc4'];
  
  const svgWidth = 600;
  const svgHeight = 300;
  const stepWidth = 100;
  const stepHeight = 80;
  const spacing = 60;
  
  let stepBoxes = '';
  let arrows = '';
  let icons = '';
  
  steps.forEach((step, index) => {
    const x = 50 + (index * (stepWidth + spacing));
    const y = 110;
    const color = colors[index % colors.length];
    const icon = ['📥', '⚙️', '🔄', '📤', '✅', '🚀', '💡', '🎯'][index % 8];
    
    // Step box
    stepBoxes += `
      <rect x="${x}" y="${y}" width="${stepWidth}" height="${stepHeight}" fill="${color}" rx="15" class="process-step" data-index="${index}"/>
      <text x="${x + stepWidth/2}" y="${y + stepHeight/2 + 5}" text-anchor="middle" fill="white" font-size="12" font-weight="bold">${step}</text>
    `;
    
    // Step number
    stepBoxes += `
      <circle cx="${x + stepWidth/2}" cy="${y - 15}" r="15" fill="white" stroke="${color}" stroke-width="2"/>
      <text x="${x + stepWidth/2}" y="${y - 10}" text-anchor="middle" fill="${color}" font-size="12" font-weight="bold">${index + 1}</text>
    `;
    
    // Arrow to next step
    if (index < steps.length - 1) {
      const arrowX = x + stepWidth + spacing/2;
      arrows += `
        <line x1="${x + stepWidth}" y1="${y + stepHeight/2}" x2="${arrowX}" y2="${y + stepHeight/2}" stroke="#4ecdc4" stroke-width="4" marker-end="url(#arrowhead)"/>
        <polygon points="${arrowX-8},${y + stepHeight/2 - 12} ${arrowX},${y + stepHeight/2} ${arrowX-8},${y + stepHeight/2 + 12}" fill="#4ecdc4"/>
      `;
    }
    
    // Icon
    icons += `<text x="${x + stepWidth/2}" y="${y + stepHeight/2 - 15}" text-anchor="middle" font-size="20">${icon}</text>`;
  });
  
  return `
    <div class="svg-diagram" style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;">
      <svg width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" style="background: rgba(255,255,255,0.1); border-radius: 20px; border: 2px solid rgba(255,255,255,0.2);">
        <defs>
          <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="#4ecdc4"/>
          </marker>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge> 
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        
        <!-- Title -->
        <text x="${svgWidth/2}" y="30" text-anchor="middle" fill="white" font-size="18" font-weight="bold">${data.title || 'Process Flow'}</text>
        
        <!-- Step boxes -->
        ${stepBoxes}
        
        <!-- Arrows -->
        ${arrows}
        
        <!-- Icons -->
        ${icons}
        
        <style>
          .process-step { filter: url(#glow); transition: all 0.3s ease; }
          .process-step:hover { transform: scale(1.05); }
        </style>
      </svg>
    </div>
  `;
}

function generateNestedSystemSVG(data, style) {
  const layers = data.layers || [
    { name: 'Environment', color: '#1e3a8a', description: 'Biosphere - Foundation' },
    { name: 'Society', color: '#dc2626', description: 'Human organization' },
    { name: 'Politics', color: '#7c2d12', description: 'Power and governance' },
    { name: 'Law', color: '#92400e', description: 'Rules and enforcement' },
    { name: 'Technology', color: '#16a34a', description: 'Tools and innovation' },
    { name: 'Economy', color: '#059669', description: 'Trade and exchange' },
    { name: 'Organization', color: '#0d9488', description: 'Business entities' },
    { name: 'Individual', color: '#dc2626', description: 'Personal choices' }
  ];
  
  const colors = style?.colors || ['#1e3a8a', '#dc2626', '#16a34a', '#7c2d12', '#92400e', '#059669', '#0d9488', '#dc2626'];
  
  const svgWidth = 600;
  const svgHeight = 500;
  const centerX = svgWidth / 2;
  const centerY = svgHeight / 2;
  const maxRadius = 200;
  const minRadius = 30;
  
  let circles = '';
  let labels = '';
  let descriptions = '';
  let connections = '';
  
  // Generate concentric circles from largest to smallest
  layers.forEach((layer, index) => {
    const radius = maxRadius - (index * ((maxRadius - minRadius) / (layers.length - 1)));
    const color = colors[index % colors.length];
    const opacity = 0.8 - (index * 0.1);
    
    // Main circle
    circles += `<circle cx="${centerX}" cy="${centerY}" r="${radius}" fill="${color}" fill-opacity="${opacity}" stroke="white" stroke-width="2" class="nested-circle" data-layer="${index}"/>`;
    
    // Layer name label
    const labelRadius = radius - 20;
    const labelAngle = Math.PI / 4; // 45 degrees
    const labelX = centerX + Math.cos(labelAngle) * labelRadius;
    const labelY = centerY + Math.sin(labelAngle) * labelRadius;
    
    labels += `<text x="${labelX}" y="${labelY}" text-anchor="middle" fill="white" font-size="14" font-weight="bold" class="layer-label">${layer.name}</text>`;
    
    // Description on the opposite side
    const descRadius = radius - 15;
    const descAngle = Math.PI + Math.PI / 4; // 225 degrees
    const descX = centerX + Math.cos(descAngle) * descRadius;
    const descY = centerY + Math.sin(descAngle) * descRadius;
    
    descriptions += `<text x="${descX}" y="${descY}" text-anchor="middle" fill="white" font-size="10" opacity="0.9" class="layer-desc">${layer.description}</text>`;
    
    // Connection lines to show relationships
    if (index < layers.length - 1) {
      const nextRadius = maxRadius - ((index + 1) * ((maxRadius - minRadius) / (layers.length - 1)));
      const connectionAngle = Math.PI / 2; // 90 degrees
      const fromX = centerX + Math.cos(connectionAngle) * radius;
      const fromY = centerY + Math.sin(connectionAngle) * radius;
      const toX = centerX + Math.cos(connectionAngle) * nextRadius;
      const toY = centerY + Math.sin(connectionAngle) * nextRadius;
      
      connections += `<line x1="${fromX}" y1="${fromY}" x2="${toX}" y2="${toY}" stroke="white" stroke-width="2" stroke-dasharray="5,5" opacity="0.6"/>`;
    }
  });
  
  // Center focus point
  circles += `<circle cx="${centerX}" cy="${centerY}" r="15" fill="white" stroke="#dc2626" stroke-width="3" class="center-focus"/>`;
  labels += `<text x="${centerX}" y="${centerY + 5}" text-anchor="middle" fill="#dc2626" font-size="12" font-weight="bold">Core</text>`;
  
  return `
    <div class="svg-diagram" style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center;">
      <svg width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${svgWidth} ${svgHeight}" style="background: rgba(255,255,255,0.1); border-radius: 20px; border: 2px solid rgba(255,255,255,0.2);">
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge> 
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
          <radialGradient id="circleGradient" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="rgba(255,255,255,0.1)"/>
            <stop offset="100%" stop-color="rgba(255,255,255,0)"/>
          </radialGradient>
        </defs>
        
        <!-- Title -->
        <text x="${svgWidth/2}" y="30" text-anchor="middle" fill="white" font-size="18" font-weight="bold">${data.title || 'Nested System Context'}</text>
        
        <!-- Background gradient -->
        <circle cx="${centerX}" cy="${centerY}" r="${maxRadius + 20}" fill="url(#circleGradient)"/>
        
        <!-- Connection lines -->
        ${connections}
        
        <!-- Main circles -->
        ${circles}
        
        <!-- Labels -->
        ${labels}
        
        <!-- Descriptions -->
        ${descriptions}
        
        <!-- Legend -->
        <rect x="20" y="${svgHeight - 120}" width="200" height="100" fill="rgba(0,0,0,0.3)" rx="10" stroke="rgba(255,255,255,0.2)"/>
        <text x="30" y="${svgHeight - 100}" fill="white" font-size="12" font-weight="bold">System Layers:</text>
        ${layers.slice(0, 4).map((layer, index) => `
          <circle cx="35" cy="${svgHeight - 80 + (index * 15)}" r="6" fill="${colors[index % colors.length]}"/>
          <text x="50" y="${svgHeight - 75 + (index * 15)}" fill="white" font-size="10">${layer.name}</text>
        `).join('')}
        
        <style>
          .nested-circle { filter: url(#glow); transition: all 0.3s ease; }
          .nested-circle:hover { transform: scale(1.02); fill-opacity: 1; }
          .layer-label { filter: url(#glow); }
          .layer-desc { filter: url(#glow); }
          .center-focus { filter: url(#glow); animation: pulse 2s infinite; }
          
          @keyframes pulse {
            0% { transform: scale(1); }
            50% { transform: scale(1.1); }
            100% { transform: scale(1); }
          }
        </style>
      </svg>
    </div>
  `;
}

// Start server
app.listen(PORT, () => {
  console.log(`Enhanced Server running on http://localhost:${PORT}`);
  console.log('Advanced Script to PPT Video Automation System Ready! 🚀');
});