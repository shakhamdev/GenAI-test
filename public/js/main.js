// Global variables
let currentStep = 1;
let totalSteps = 7;
let currentSlides = [];
let currentPPTId = null;
let currentVoiceovers = [];
let currentIntroVideo = null;
let currentOutroVideo = null;
let currentPPTVideo = null;

// Initialize GSAP animations when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    initializeGSAPAnimations();
    setupEventListeners();
    updateOverallProgress();
});

// GSAP Animation Initialization
function initializeGSAPAnimations() {
    // Header animation
    gsap.fromTo('.header', 
        { y: -50, opacity: 0 },
        { y: 0, opacity: 1, duration: 1.2, ease: "power2.out" }
    );

    // Animate first step
    gsap.fromTo('#step1', 
        { x: -50, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.8, ease: "power2.out", delay: 0.3 }
    );

    // Setup scroll animations for workflow steps
    if (typeof ScrollTrigger !== 'undefined') {
        gsap.registerPlugin(ScrollTrigger);
        
        gsap.utils.toArray('.workflow-step').forEach((step, index) => {
            gsap.fromTo(step,
                { x: -50, opacity: 0 },
                {
                    x: 0,
                    opacity: 1,
                    duration: 0.8,
                    ease: "power2.out",
                    scrollTrigger: {
                        trigger: step,
                        start: "top 80%",
                        end: "bottom 20%",
                        toggleActions: "play none none reverse"
                    }
                }
            );
        });
    } else {
        console.log('⚠️ ScrollTrigger not available, using basic animations');
        // Fallback animations without ScrollTrigger
        gsap.utils.toArray('.workflow-step').forEach((step, index) => {
            gsap.fromTo(step,
                { x: -50, opacity: 0 },
                { x: 0, opacity: 1, duration: 0.8, ease: "power2.out", delay: index * 0.1 }
            );
        });
    }

    // Animate progress bar
    gsap.fromTo('.overall-progress', 
        { y: 100, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8, ease: "power2.out", delay: 0.5 }
    );
}

// Event Listeners Setup
function setupEventListeners() {
    // Speech rate slider
    const speechRateSlider = document.getElementById('speechRate');
    const speechRateValue = document.getElementById('speechRateValue');
    
    if (speechRateSlider && speechRateValue) {
        speechRateSlider.addEventListener('input', function() {
            speechRateValue.textContent = this.value + 'x';
        });
    }

    // Input focus animations
    const inputs = document.querySelectorAll('input, textarea, select');
    inputs.forEach(input => {
        input.addEventListener('focus', function() {
            gsap.to(this, { scale: 1.02, duration: 0.3, ease: "power2.out" });
        });
        
        input.addEventListener('blur', function() {
            gsap.to(this, { scale: 1, duration: 0.3, ease: "power2.out" });
        });
    });
}

// Workflow Functions
async function refineScript() {
    const rawScript = document.getElementById('rawScript').value;
    const title = document.getElementById('presentationTitle').value;
    const theme = document.getElementById('theme').value;

    if (!rawScript.trim()) {
        showError('Please enter a script to refine.');
        return;
    }

    if (!title.trim()) {
        showError('Please enter a presentation title.');
        return;
    }

    showLoadingModal('Refining Script', 'Processing your script with AI...');

    try {
        const response = await fetch('/api/refine-script', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ rawScript, title, theme })
        });

        const data = await response.json();

        if (data.success) {
            hideLoadingModal();
            console.log('✅ API Response received:', data);
            console.log('✅ Slides data:', data.slides);
            console.log('✅ Slides count:', data.slides ? data.slides.length : 'undefined');
            
            currentSlides = data.slides;
            
            // Display refined script
            const refinedScriptElement = document.getElementById('refinedScript');
            if (refinedScriptElement) {
                refinedScriptElement.textContent = data.refinedScript;
                console.log('✅ Refined script displayed');
            } else {
                console.error('❌ refinedScript element not found');
            }
            
            // Display slides preview
            console.log('🎯 About to display slides preview...');
            displaySlidesPreview(data.slides);
            
            // Wait a moment for slides to render, then animate to next step
            setTimeout(() => {
                console.log('🔄 About to animate to step 2...');
                console.log('🔍 Checking slides container before transition...');
                const slidesContainer = document.getElementById('slidesContainer');
                if (slidesContainer) {
                    console.log('🔍 Slides container found:', slidesContainer);
                    console.log('🔍 Slides container display:', slidesContainer.style.display);
                    console.log('🔍 Slides container children count:', slidesContainer.children.length);
                    console.log('🔍 Slides container innerHTML length:', slidesContainer.innerHTML.length);
                }
                animateToStep(2);
            }, 1000); // Increased delay to 1 second
            
            showSuccess('Script refined successfully! Generated ' + data.slides.length + ' slides.');
        } else {
            throw new Error(data.error || 'Failed to refine script');
        }
    } catch (error) {
        hideLoadingModal();
        showError('Error refining script: ' + error.message);
    }
}

function displaySlidesPreview(slides) {
    console.log('🎯 Displaying slides preview:', slides);
    console.log('🎯 Slides type:', typeof slides);
    console.log('🎯 Slides length:', slides ? slides.length : 'undefined');
    
    const container = document.getElementById('slidesContainer');
    if (!container) {
        console.error('❌ slidesContainer not found!');
        return;
    }
    
    // Add a visual indicator that the function is working
    container.innerHTML = '<div style="color: red; font-size: 20px; text-align: center; padding: 20px;">🔄 Loading slides...</div>';
    
    // Small delay to ensure the loading message is visible
    setTimeout(() => {
        container.innerHTML = '';

        if (!slides || slides.length === 0) {
            console.log('⚠️ No slides to display');
            container.innerHTML = `
                <div class="no-slides-message">
                    <h3>No slides generated</h3>
                    <p>Please try refining your script again.</p>
                </div>
            `;
            return;
        }

            slides.forEach((slide, index) => {
            console.log(`📄 Slide ${index + 1}:`, slide);
            console.log(`📄 Slide ${index + 1} title:`, slide.title);
            console.log(`📄 Slide ${index + 1} bulletPoints:`, slide.bulletPoints);
            console.log(`📄 Slide ${index + 1} diagram:`, slide.diagram);
            console.log(`📄 Slide ${index + 1} image:`, slide.image);
            
            const slideCard = document.createElement('div');
            slideCard.className = 'slide-card';
            
            // Enhanced slide preview with bullet points, diagrams, and images
            slideCard.innerHTML = `
                <h4>${slide.title || 'Untitled Slide'}</h4>
                <div class="slide-details">
                    <div class="bullet-points-preview">
                        <h5>Bullet Points:</h5>
                        <ul>
                            ${(slide.bulletPoints && Array.isArray(slide.bulletPoints) && slide.bulletPoints.length > 0) ? 
                                slide.bulletPoints.map(point => `<li>${point}</li>`).join('') :
                                (slide.content ? `<li>${slide.content}</li>` : '<li>No content available</li>')
                            }
                        </ul>
                    </div>
                    <div class="visual-elements">
                        <div class="diagram-info">
                            <strong>Diagram:</strong> ${slide.diagram || 'Flowchart'}
                        </div>
                        <div class="image-info">
                            <strong>Image:</strong> ${slide.image || 'Professional concept'}
                        </div>
                    </div>
                    <div class="slide-meta">
                        <span class="animation">🎬 ${slide.animation || 'fadeIn'}</span>
                        <span class="duration">⏱️ ${slide.duration || 5}s</span>
                    </div>
                </div>
            `;

            console.log(`🔍 Slide ${index + 1} HTML created:`, slideCard.innerHTML.substring(0, 100) + '...');

            // Add GSAP animation
            gsap.fromTo(slideCard,
                { y: 30, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.6, ease: "power2.out", delay: index * 0.1 }
            );

            container.appendChild(slideCard);
            console.log(`🔍 Slide ${index + 1} appended to container. Container now has ${container.children.length} children`);
        });
        
        console.log('✅ Slides display completed');
        console.log('🔍 Final container state:', container);
        console.log('🔍 Final container innerHTML length:', container.innerHTML.length);
        console.log('🔍 Final container children count:', container.children.length);
        
        // Add a visual indicator that slides are loaded
        const indicator = document.createElement('div');
        indicator.style.cssText = 'color: green; font-size: 18px; text-align: center; padding: 10px; background: #e8f5e8; border: 2px solid green; border-radius: 5px; margin: 10px 0;';
        indicator.textContent = `✅ ${slides.length} slides loaded successfully!`;
        container.appendChild(indicator);
        
        console.log('🔍 Added visual indicator');
    }, 100); // Small delay to ensure loading message is visible
}

async function generatePPT() {
    const title = document.getElementById('presentationTitle').value;
    const theme = document.getElementById('theme').value;

    showLoadingModal('Generating PPT', 'Creating PowerPoint with GSAP animations...');

    try {
        const response = await fetch('/api/generate-ppt', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                slides: currentSlides, 
                title, 
                theme, 
                rawScript: document.getElementById('rawScript').value 
            })
        });

        const data = await response.json();

        if (data.success) {
            hideLoadingModal();
            currentPPTId = data.pptId;
            
            // Show PPT preview
            const pptPreview = document.getElementById('pptPreview');
            const pptFrame = document.getElementById('pptFrame');
            
            pptFrame.src = data.pptPath;
            pptPreview.style.display = 'block';
            
            // Animate PPT preview appearance
            gsap.fromTo(pptPreview,
                { y: 30, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.8, ease: "power2.out" }
            );
            
            // Animate to next step
            animateToStep(3);
            
            showSuccess('PPT generated successfully with animations!');
        } else {
            throw new Error(data.error || 'Failed to generate PPT');
        }
    } catch (error) {
        hideLoadingModal();
        showError('Error generating PPT: ' + error.message);
    }
}

async function generateVoiceovers() {
    const voiceType = document.getElementById('voiceType').value;
    const speechRate = document.getElementById('speechRate').value;

    showLoadingModal('Generating Voiceovers', 'Creating TTS voiceovers for each slide...');

    try {
        const response = await fetch('/api/generate-voiceovers', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ slides: currentSlides, pptId: currentPPTId })
        });

        const data = await response.json();

        if (data.success) {
            hideLoadingModal();
            currentVoiceovers = data.voiceovers;
            
            // Show progress bar
            const progressContainer = document.getElementById('voiceoverProgress');
            progressContainer.style.display = 'block';
            
            // Animate progress
            animateProgress('progressFill', 100, 2000);
            
            // Animate to next step
            animateToStep(4);
            
            showSuccess('Voiceovers generated successfully!');
        } else {
            throw new Error(data.error || 'Failed to generate voiceovers');
        }
    } catch (error) {
        hideLoadingModal();
        showError('Error generating voiceovers: ' + error.message);
    }
}

async function startVideoRecording() {
    const videoQuality = document.getElementById('videoQuality').value;
    const frameRate = document.getElementById('frameRate').value;

    showLoadingModal('Starting Recording', 'Preparing to record PPT video with animations...');

    try {
        const response = await fetch('/api/record-ppt-video', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ pptId: currentPPTId, voiceovers: currentVoiceovers })
        });

        const data = await response.json();

        if (data.success) {
            hideLoadingModal();
            currentPPTVideo = data.videoPath;
            
            // Show recording status
            const recordingStatus = document.getElementById('recordingStatus');
            recordingStatus.style.display = 'block';
            
            // Simulate recording progress
            setTimeout(() => {
                recordingStatus.style.display = 'none';
                showSuccess('PPT video recorded successfully!');
                animateToStep(5);
            }, 3000);
        } else {
            throw new Error(data.error || 'Failed to start video recording');
        }
    } catch (error) {
        hideLoadingModal();
        showError('Error starting video recording: ' + error.message);
    }
}

async function generateHeyGenVideos() {
    const title = document.getElementById('presentationTitle').value;
    const videoStyle = document.getElementById('videoStyle').value;
    const duration = document.getElementById('videoDuration').value;

    showLoadingModal('Generating HeyGen Videos', 'Creating intro and outro videos...');

    try {
        const response = await fetch('/api/generate-heygen-videos', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ title, description: 'AI-generated presentation', pptId: currentPPTId })
        });

        const data = await response.json();

        if (data.success) {
            hideLoadingModal();
            currentIntroVideo = data.introVideo;
            currentOutroVideo = data.outroVideo;
            
            // Show progress
            const progressContainer = document.getElementById('heygenProgress');
            progressContainer.style.display = 'block';
            
            // Animate progress
            animateProgress('heygenProgressFill', 100, 2500);
            
            // Animate to next step
            animateToStep(6);
            
            showSuccess('HeyGen videos generated successfully!');
        } else {
            throw new Error(data.error || 'Failed to generate HeyGen videos');
        }
    } catch (error) {
        hideLoadingModal();
        showError('Error generating HeyGen videos: ' + error.message);
    }
}

async function combineFinalVideo() {
    const outputName = document.getElementById('outputName').value || 'final_presentation';
    const quality = document.getElementById('finalQuality').value;

    showLoadingModal('Combining Videos', 'Assembling final video with intro, PPT, and outro...');

    try {
        const response = await fetch('/api/combine-videos', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                introVideo: currentIntroVideo, 
                pptVideo: currentPPTVideo, 
                outroVideo: currentOutroVideo, 
                outputName 
            })
        });

        const data = await response.json();

        if (data.success) {
            hideLoadingModal();
            
            // Show progress
            const progressContainer = document.getElementById('finalProgress');
            progressContainer.style.display = 'block';
            
            // Animate progress
            animateProgress('finalProgressFill', 100, 3000);
            
            // Show results
            setTimeout(() => {
                showFinalResults(data.finalVideoPath);
            }, 3000);
        } else {
            throw new Error(data.error || 'Failed to combine videos');
        }
    } catch (error) {
        hideLoadingModal();
        showError('Error combining videos: ' + error.message);
    }
}

// Helper Functions
function animateToStep(stepNumber) {
    console.log(`🔄 animateToStep called: currentStep=${currentStep}, targetStep=${stepNumber}`);
    
    // Hide current step
    const currentStepElement = document.getElementById(`step${currentStep}`);
    if (currentStepElement) {
        console.log(`🔄 Hiding current step ${currentStep}`);
        gsap.to(currentStepElement, { 
            x: 50, 
            opacity: 0, 
            duration: 0.5, 
            ease: "power2.in",
            onComplete: () => {
                currentStepElement.style.display = 'none';
                console.log(`🔄 Current step ${currentStep} hidden, now showing step ${stepNumber}`);
                showStep(stepNumber);
            }
        });
    } else {
        console.log(`⚠️ Current step ${currentStep} element not found, directly showing step ${stepNumber}`);
        showStep(stepNumber);
    }
}

function showStep(stepNumber) {
    console.log(`🔄 Showing step ${stepNumber}`);
    currentStep = stepNumber;
    
    // Show new step
    const newStepElement = document.getElementById(`step${stepNumber}`);
    if (newStepElement) {
        console.log(`✅ Found step ${stepNumber} element:`, newStepElement);
        newStepElement.style.display = 'block';
        
        // Force a reflow to ensure the element is visible
        newStepElement.offsetHeight;
        
        gsap.fromTo(newStepElement,
            { x: -50, opacity: 0 },
            { x: 0, opacity: 1, duration: 0.8, ease: "power2.out" }
        );
        
        // Check if slides container is visible
        if (stepNumber === 2) {
            const slidesContainer = document.getElementById('slidesContainer');
            if (slidesContainer) {
                console.log(`🔍 Slides container found:`, slidesContainer);
                console.log(`🔍 Slides container display:`, slidesContainer.style.display);
                console.log(`🔍 Slides container children count:`, slidesContainer.children.length);
                console.log(`🔍 Slides container innerHTML length:`, slidesContainer.innerHTML.length);
                console.log(`🔍 Slides container computed style:`, window.getComputedStyle(slidesContainer));
                
                // Force the container to be visible
                slidesContainer.style.display = 'block';
                slidesContainer.style.visibility = 'visible';
                slidesContainer.style.opacity = '1';
                
                console.log(`🔍 After forcing visibility - display:`, slidesContainer.style.display);
            }
        }
    } else {
        console.error(`❌ Step ${stepNumber} element not found!`);
    }
    
    updateOverallProgress();
}

function updateOverallProgress() {
    const progress = (currentStep / totalSteps) * 100;
    const progressFill = document.getElementById('overallProgressFill');
    const progressText = document.getElementById('overallProgressText');
    
    gsap.to(progressFill, { width: progress + '%', duration: 0.8, ease: "power2.out" });
    progressText.textContent = `Step ${currentStep} of ${totalSteps}`;
}

function animateProgress(elementId, targetPercent, duration) {
    const element = document.getElementById(elementId);
    if (element) {
        gsap.to(element, { width: targetPercent + '%', duration: duration / 1000, ease: "power2.out" });
    }
}

function showLoadingModal(title, message) {
    const modal = document.getElementById('loadingModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalMessage = document.getElementById('modalMessage');
    
    modalTitle.textContent = title;
    modalMessage.textContent = message;
    modal.style.display = 'flex';
    
    gsap.fromTo(modal,
        { opacity: 0, scale: 0.8 },
        { opacity: 1, scale: 1, duration: 0.3, ease: "power2.out" }
    );
}

function hideLoadingModal() {
    const modal = document.getElementById('loadingModal');
    gsap.to(modal, { 
        opacity: 0, 
        scale: 0.8, 
        duration: 0.3, 
        ease: "power2.in",
        onComplete: () => {
            modal.style.display = 'none';
        }
    });
}

function showSuccess(message) {
    // Create success notification
    const notification = document.createElement('div');
    notification.className = 'success-notification';
    notification.innerHTML = `
        <div class="notification-content">
            <span class="notification-icon">✓</span>
            <span class="notification-message">${message}</span>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // Animate in
    gsap.fromTo(notification,
        { y: -100, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, ease: "power2.out" }
    );
    
    // Remove after 3 seconds
    setTimeout(() => {
        gsap.to(notification, { 
            y: -100, 
            opacity: 0, 
            duration: 0.5, 
            ease: "power2.in",
            onComplete: () => {
                document.body.removeChild(notification);
            }
        });
    }, 3000);
}

function showError(message) {
    // Create error notification
    const notification = document.createElement('div');
    notification.className = 'error-notification';
    notification.innerHTML = `
        <div class="notification-content">
            <span class="notification-icon">✗</span>
            <span class="notification-message">${message}</span>
        </div>
    `;
    
    document.body.appendChild(notification);
    
    // Animate in
    gsap.fromTo(notification,
        { y: -100, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, ease: "power2.out" }
    );
    
    // Remove after 5 seconds
    setTimeout(() => {
        gsap.to(notification, { 
            y: -100, 
            opacity: 0, 
            duration: 0.5, 
            ease: "power2.in",
            onComplete: () => {
                document.body.removeChild(notification);
            }
        });
    }, 5000);
}

function showFinalResults(videoPath) {
    // Hide all workflow steps
    for (let i = 1; i <= totalSteps; i++) {
        const step = document.getElementById(`step${i}`);
        if (step) step.style.display = 'none';
    }
    
    // Show results section
    const resultsSection = document.getElementById('resultsSection');
    resultsSection.style.display = 'block';
    
    // Animate results appearance
    gsap.fromTo(resultsSection,
        { y: 50, opacity: 0, scale: 0.9 },
        { y: 0, opacity: 1, scale: 1, duration: 1, ease: "power2.out" }
    );
    
    // Update progress to 100%
    updateOverallProgress();
    
    // Set download link
    const downloadLink = document.getElementById('downloadLink');
    downloadLink.href = videoPath;
    downloadLink.download = 'final_presentation.mp4';
    
    showSuccess('🎉 Video creation complete! Your final video is ready for download.');
}

function viewPPTFullscreen() {
    const pptFrame = document.getElementById('pptFrame');
    if (pptFrame.requestFullscreen) {
        pptFrame.requestFullscreen();
    } else if (pptFrame.webkitRequestFullscreen) {
        pptFrame.webkitRequestFullscreen();
    } else if (pptFrame.msRequestFullscreen) {
        pptFrame.msRequestFullscreen();
    }
}

// Test function to verify slide generation
function testSlideGeneration() {
    console.log('🧪 Testing slide generation...');
    console.log('🧪 Function called successfully');
    
    // Simple test to see if JavaScript is working
    alert('🧪 Test button clicked! JavaScript is working.');
    
    try {
        const testSlides = [
        {
            id: 1,
            title: "Test Slide 1",
            bulletPoints: ["Point 1", "Point 2", "Point 3", "Point 4", "Point 5"],
            diagram: "Test diagram description",
            image: "Test image description",
            animation: "fadeIn",
            duration: 8,
            backgroundColor: "gradient",
            textColor: "white"
        },
        {
            id: 2,
            title: "Test Slide 2",
            bulletPoints: ["Another point 1", "Another point 2", "Another point 3", "Another point 4", "Another point 5"],
            diagram: "Another test diagram",
            image: "Another test image",
            animation: "slideIn",
            duration: 8,
            backgroundColor: "gradient",
            textColor: "white"
        }
    ];
    
        console.log('🧪 Test slides:', testSlides);
        displaySlidesPreview(testSlides);
        console.log('🧪 Test completed successfully');
    } catch (error) {
        console.error('❌ Error in test function:', error);
        alert('Test failed: ' + error.message);
    }
}

// Add notification styles dynamically
const notificationStyles = `
    .success-notification,
    .error-notification {
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 10px;
        color: white;
        font-weight: 600;
        z-index: 3000;
        box-shadow: 0 10px 25px rgba(0,0,0,0.2);
        max-width: 400px;
    }
    
    .success-notification {
        background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%);
    }
    
    .error-notification {
        background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
    }
    
    .notification-content {
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    .notification-icon {
        font-size: 1.2em;
        font-weight: bold;
    }
`;

const styleSheet = document.createElement('style');
styleSheet.textContent = notificationStyles;
document.head.appendChild(styleSheet);
