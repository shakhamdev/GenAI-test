# 🚀 Quick Start Guide

Get your Script to PPT Video Automation system running in 5 minutes!

## ⚡ Super Quick Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure API Keys
Copy `env.example` to `.env` and add your keys:
```bash
cp env.example .env
```

Edit `.env` with your API keys:
```env
OPENAI_API_KEY=sk-your-openai-key-here
HEYGEN_API_KEY=your-heygen-key-here
```

### 3. Start the Server
```bash
npm start
```

### 4. Open in Browser
Navigate to: `http://localhost:3000`

## 🎯 Test the System

### Quick Test Script
Use this sample script to test the system:

```
Welcome to our presentation about artificial intelligence. AI is transforming industries worldwide. Machine learning algorithms are becoming more sophisticated. The future of AI looks promising with new developments in neural networks. Companies are investing heavily in AI research and development. The impact of AI on society will be profound and far-reaching.
```

### Test Workflow
1. **Paste the script** in Step 1
2. **Enter title**: "AI Revolution"
3. **Select theme**: Professional
4. **Click "Refine Script"**
5. **Review generated slides**
6. **Continue through each step**

## 🔧 Troubleshooting

### Common Issues & Solutions

| Issue | Solution |
|-------|----------|
| "Module not found" | Run `npm install` |
| "API key error" | Check `.env` file |
| "FFmpeg not found" | Install FFmpeg and add to PATH |
| "Port already in use" | Change PORT in `.env` |

### Windows Users
- Use `start.bat` for easy startup
- Install FFmpeg from official website
- Add FFmpeg to system PATH

### macOS Users
```bash
brew install ffmpeg
npm install
npm start
```

### Linux Users
```bash
sudo apt install ffmpeg
npm install
npm start
```

## 📱 What You'll See

- **Beautiful UI** with smooth GSAP animations
- **7-step workflow** guiding you through the process
- **Real-time progress** tracking
- **Professional output** with animations preserved

## 🎬 Expected Output

Your final video will include:
1. **HeyGen Intro** (5-10 seconds)
2. **PPT with Voiceovers** (preserving all animations)
3. **HeyGen Outro** (5-10 seconds)
4. **Combined MP4** ready for download

## 🚨 Important Notes

- **First run** may take longer due to dependency downloads
- **API calls** require valid keys and internet connection
- **Video generation** depends on HeyGen API availability
- **Large files** may take time to process

## 🆘 Need Help?

1. Check the main [README.md](README.md)
2. Verify all prerequisites are installed
3. Check API key configuration
4. Ensure FFmpeg is in PATH

---

**Ready to automate? Let's go! 🎉**
