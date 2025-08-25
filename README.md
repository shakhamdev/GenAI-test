# Script to PPT Video Automation System

A powerful Node.js-based automation system that transforms raw scripts into professional PowerPoint presentations with animations, voiceovers, and final video output using GSAP animations and modern web technologies.

## 🚀 Features

- **AI-Powered Script Refinement**: Uses OpenAI API to enhance and structure raw scripts
- **Dynamic PPT Generation**: Creates HTML-based presentations with GSAP animations
- **Professional Voiceovers**: Generates TTS voiceovers for each slide
- **Animation Preservation**: Records PPT animations as MP4 video
- **HeyGen Integration**: Creates professional intro/outro videos
- **Video Assembly**: Combines all components into final MP4 output
- **Modern UI/UX**: Beautiful, responsive interface with smooth animations

## 🛠️ Tech Stack

- **Backend**: Node.js + Express
- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Animations**: GSAP (GreenSock Animation Platform)
- **AI Integration**: OpenAI API
- **Video Generation**: HeyGen API
- **Video Processing**: FFmpeg
- **Styling**: SCSS with modern CSS features

## 📋 Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- FFmpeg installed on your system
- OpenAI API key
- HeyGen API key (optional)

## 🚀 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd script-to-ppt-video-automation
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp env.example .env
   ```
   
   Edit `.env` file with your API keys:
   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   HEYGEN_API_KEY=your_heygen_api_key_here
   PORT=3000
   ```

4. **Install FFmpeg**
   
   **Windows:**
   - Download from [FFmpeg official site](https://ffmpeg.org/download.html)
   - Add to PATH environment variable
   
   **macOS:**
   ```bash
   brew install ffmpeg
   ```
   
   **Linux (Ubuntu/Debian):**
   ```bash
   sudo apt update
   sudo apt install ffmpeg
   ```

5. **Create required directories**
   ```bash
   mkdir uploads generated output
   ```

## 🎯 Usage

### 1. Start the Server
```bash
# Development mode with auto-reload
npm run dev

# Production mode
npm start
```

### 2. Open the Application
Navigate to `http://localhost:3000` in your browser.

### 3. Workflow Steps

#### Step 1: Input Script
- Paste your raw script
- Enter presentation title
- Select theme (Professional, Creative, Minimal, Corporate)

#### Step 2: Script Refinement
- AI processes and structures your script
- Preview generated slides
- Review content organization

#### Step 3: PPT Generation
- Creates HTML-based presentation with GSAP animations
- Customizable themes and layouts
- Preview before proceeding

#### Step 4: Voiceover Generation
- Generate TTS voiceovers for each slide
- Customize voice type and speech rate
- Sync audio with slide content

#### Step 5: Video Recording
- Record PPT with animations as MP4
- Choose video quality and frame rate
- Preserve all GSAP animations

#### Step 6: HeyGen Videos
- Create professional intro/outro videos
- Customize style and duration
- AI-generated content based on your script

#### Step 7: Final Assembly
- Combine all video components
- Choose output quality settings
- Download final MP4 video

## 🔧 Configuration

### OpenAI API Setup
1. Get API key from [OpenAI Platform](https://platform.openai.com/)
2. Add to `.env` file
3. Configure model preferences

### HeyGen API Setup
1. Sign up at [HeyGen](https://heygen.com/)
2. Get API key from dashboard
3. Add to `.env` file

### Custom Themes
Modify `server.js` to add custom themes:
```javascript
const themes = {
  custom: {
    background: 'linear-gradient(45deg, #ff6b6b, #4ecdc4)',
    fontFamily: 'Arial, sans-serif',
    colors: { primary: '#ff6b6b', secondary: '#4ecdc4' }
  }
};
```

## 📁 Project Structure

```
script-to-ppt-video-automation/
├── public/                 # Frontend assets
│   ├── css/               # Stylesheets
│   │   └── main.css      # Main CSS with animations
│   ├── js/                # JavaScript files
│   │   └── main.js       # Main frontend logic
│   └── index.html         # Main HTML interface
├── server.js              # Express server and API endpoints
├── package.json           # Dependencies and scripts
├── env.example            # Environment variables template
├── README.md              # This file
├── uploads/               # User uploads
├── generated/             # Generated PPTs and audio
└── output/                # Final video outputs
```

## 🎨 Customization

### Adding New Animations
Extend GSAP animations in `public/js/main.js`:
```javascript
// Custom slide transition
function customSlideTransition(element) {
  gsap.fromTo(element, 
    { rotation: 360, scale: 0 },
    { rotation: 0, scale: 1, duration: 1, ease: "back.out" }
  );
}
```

### Custom TTS Voices
Modify TTS generation in `server.js`:
```javascript
async function generateTTS(text, pptId, slideIndex) {
  // Integrate with Azure Speech, AWS Polly, or other TTS services
  const audioPath = await azureTTS.generate(text, voiceType);
  return audioPath;
}
```

### Video Quality Settings
Adjust video settings in the frontend:
```javascript
const videoSettings = {
  '720p': { width: 1280, height: 720, bitrate: '2000k' },
  '1080p': { width: 1920, height: 1080, bitrate: '4000k' },
  '4k': { width: 3840, height: 2160, bitrate: '8000k' }
};
```

## 🚨 Troubleshooting

### Common Issues

1. **FFmpeg not found**
   - Ensure FFmpeg is installed and in PATH
   - Check installation with `ffmpeg -version`

2. **API key errors**
   - Verify API keys in `.env` file
   - Check API quotas and billing

3. **Video recording issues**
   - Ensure browser supports MediaRecorder API
   - Check browser permissions for screen recording

4. **Memory issues with large files**
   - Increase Node.js memory limit: `node --max-old-space-size=4096 server.js`
   - Process videos in smaller chunks

### Performance Optimization

- Use lower video quality for testing
- Process videos in background jobs
- Implement video compression
- Add caching for generated content

## 🔒 Security Considerations

- Store API keys securely in environment variables
- Implement rate limiting for API endpoints
- Validate user inputs
- Secure file uploads
- Add authentication for production use

## 📈 Scaling

### Production Deployment
- Use PM2 or similar process manager
- Implement Redis for caching
- Add load balancing
- Use CDN for static assets
- Implement database for user management

### Background Processing
- Use Bull or similar job queue
- Implement worker processes
- Add progress tracking
- Handle long-running tasks

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Make changes
4. Add tests
5. Submit pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- GSAP for powerful animations
- OpenAI for AI capabilities
- HeyGen for video generation
- FFmpeg for video processing

## 📞 Support

For support and questions:
- Create an issue in the repository
- Check the troubleshooting section
- Review the configuration options

---

**Happy automating! 🎬✨**
