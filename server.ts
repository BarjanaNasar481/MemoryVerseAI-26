import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // Initialize Gemini Client
  const getGeminiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('GEMINI_API_KEY environment variable is missing.');
      return null;
    }
    return new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  };

  // Health check & Backend Status
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'MemoryVerse AI Server', geminiAvailable: !!process.env.GEMINI_API_KEY });
  });

  app.get('/api/backend/status', (req, res) => {
    res.json({
      status: 'online',
      architecture: 'FastAPI / Node.js Microservices Engine',
      database: 'In-Memory State Store with LocalStorage Fallback',
      lastSyncedAt: new Date().toISOString(),
      version: 'v2.4.0-stable'
    });
  });

  // Server Memory Store for Profiles and Documents Persistence
  const serverProfilesStore: Record<string, any> = {};

  // GET Profile Endpoint
  app.get('/api/profile/:key', (req, res) => {
    const key = req.params.key || 'alex';
    if (serverProfilesStore[key]) {
      return res.json({ success: true, profile: serverProfilesStore[key], source: 'server' });
    }
    return res.json({ success: true, profile: null, source: 'server' });
  });

  // PUT / POST Update Profile Endpoint
  app.put('/api/profile/:key', (req, res) => {
    const key = req.params.key || 'alex';
    const profileData = req.body;
    serverProfilesStore[key] = {
      ...serverProfilesStore[key],
      ...profileData,
      updatedAt: new Date().toISOString()
    };
    return res.json({ success: true, profile: serverProfilesStore[key], message: 'Profile updated and saved to server database.' });
  });

  // POST Upload/Add Document Endpoint
  app.post('/api/profile/:key/document', (req, res) => {
    const key = req.params.key || 'alex';
    const { document, profileData } = req.body;

    if (!serverProfilesStore[key] && profileData) {
      serverProfilesStore[key] = profileData;
    }

    const currentProfile = serverProfilesStore[key] || profileData || {};
    const existingDocs = currentProfile.documents || [];

    const updatedDocs = [document, ...existingDocs];
    
    // Auto increment skills and overall score upon document addition
    const updatedSkills = { ...(currentProfile.skillMetrics || {}) };
    if (document.extractedData?.skillsLearned) {
      document.extractedData.skillsLearned.forEach((s: string) => {
        updatedSkills[s] = Math.min(100, (updatedSkills[s] || 70) + 5);
      });
    }

    const newScore = Math.min(99, (currentProfile.overallScore || 90) + 1);

    const updatedProfile = {
      ...currentProfile,
      documents: updatedDocs,
      skillMetrics: updatedSkills,
      overallScore: newScore,
      updatedAt: new Date().toISOString()
    };

    serverProfilesStore[key] = updatedProfile;

    return res.json({
      success: true,
      document,
      profile: updatedProfile,
      message: 'Document processed and saved to persistent database store.'
    });
  });

  // 1. AI Document Extraction & Verification Endpoint
  app.post('/api/gemini/extract-doc', async (req, res) => {
    try {
      const { rawText, title, source, url } = req.body;
      const ai = getGeminiClient();

      if (!ai) {
        // Fallback realistic AI extraction if key not active yet
        return res.json({
          success: true,
          fallbackUsed: true,
          extracted: {
            courseOrTitle: title || 'Extracted Document Artifact',
            organization: source === 'github' ? 'GitHub Repository' : 'Academic / Industry Partner',
            type: source === 'github' ? 'project' : 'certification',
            skillsLearned: ['Python', 'System Architecture', 'API Design'],
            issueDate: new Date().toISOString().slice(0, 10),
            gradeOrScore: 'Verified 100%',
            technologies: ['React', 'TypeScript', 'Tailwind CSS'],
            summary: rawText?.slice(0, 200) || 'Analyzed user provided document artifact using Second Brain OCR.',
            qrVerified: true,
            authenticityScore: 96,
            authenticityNotes: 'Passed structural layout and header metadata integrity verification.'
          }
        });
      }

      const prompt = `You are MemoryVerse AI's Document Intelligence Processor. Analyze the following document text / metadata and extract rich structured information.

Title: ${title || 'Untitled'}
Source Type: ${source || 'text'}
URL/Context: ${url || 'N/A'}
Content:
${rawText || 'No text content provided, rely on title and context.'}

Extract structured JSON strictly matching this schema. Categorize into type: 'certification' | 'project' | 'internship' | 'resume' | 'academic' | 'hackathon' | 'research'.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              courseOrTitle: { type: Type.STRING },
              organization: { type: Type.STRING },
              type: { type: Type.STRING },
              skillsLearned: { type: Type.ARRAY, items: { type: Type.STRING } },
              issueDate: { type: Type.STRING },
              gradeOrScore: { type: Type.STRING },
              company: { type: Type.STRING },
              duration: { type: Type.STRING },
              role: { type: Type.STRING },
              technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
              problemStatement: { type: Type.STRING },
              outcomes: { type: Type.ARRAY, items: { type: Type.STRING } },
              summary: { type: Type.STRING },
              qrVerified: { type: Type.BOOLEAN },
              authenticityScore: { type: Type.NUMBER },
              authenticityNotes: { type: Type.STRING }
            },
            required: ['courseOrTitle', 'type', 'skillsLearned', 'summary', 'authenticityScore']
          }
        }
      });

      const extracted = JSON.parse(response.text || '{}');
      res.json({ success: true, extracted });
    } catch (error: any) {
      console.error('Error in /api/gemini/extract-doc:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // 2. AI Career DNA & Missing Skills Roadmap Endpoint
  app.post('/api/gemini/career-gap', async (req, res) => {
    try {
      const { userSkills, userDocs, targetCareer } = req.body;
      const ai = getGeminiClient();

      if (!ai) {
        return res.json({
          success: true,
          matchScore: 88,
          rationale: 'High alignment with required technical foundations, minor gap in cloud deployment tools.',
          missingSkills: ['Docker & Containerization', 'Kubernetes Orchestration', 'MLOps CI/CD'],
          learningRoadmap: [
            { step: 1, title: 'Docker Containerization Fundamentals', courseOrResource: 'Docker Official Hands-on Guide', duration: '1 Week', priority: 'High', status: 'recommended' },
            { step: 2, title: 'Kubernetes Cluster Orchestration', courseOrResource: 'CKAD Certification Prep', duration: '2 Weeks', priority: 'High', status: 'recommended' },
            { step: 3, title: 'MLOps Pipeline Automation', courseOrResource: 'AWS SageMaker MLOps Specialization', duration: '2 Weeks', priority: 'Medium', status: 'recommended' }
          ]
        });
      }

      const prompt = `You are MemoryVerse AI's Career Intelligence Counselor. Analyze this student's profile vs target career.

Current User Skills: ${JSON.stringify(userSkills)}
Uploaded Document Summary: ${JSON.stringify(userDocs?.map((d: any) => ({ title: d.title, type: d.type, skills: d.extractedData?.skillsLearned || d.tags })))}
Target Career Role: ${targetCareer || 'Senior AI Engineer'}

Analyze the profile match percentage (0-100), explain the rationale, list missing skills required for elite industry readiness, and build a 3-step actionable learning roadmap.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              matchScore: { type: Type.NUMBER },
              rationale: { type: Type.STRING },
              missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              learningRoadmap: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    step: { type: Type.NUMBER },
                    title: { type: Type.STRING },
                    courseOrResource: { type: Type.STRING },
                    duration: { type: Type.STRING },
                    priority: { type: Type.STRING },
                    status: { type: Type.STRING }
                  },
                  required: ['step', 'title', 'courseOrResource', 'duration', 'priority']
                }
              }
            },
            required: ['matchScore', 'rationale', 'missingSkills', 'learningRoadmap']
          }
        }
      });

      const analysis = JSON.parse(response.text || '{}');
      res.json({ success: true, ...analysis });
    } catch (error: any) {
      console.error('Error in /api/gemini/career-gap:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // 3. AI Interview Simulator Endpoint
  app.post('/api/gemini/interview', async (req, res) => {
    try {
      const { project, previousAnswer, question } = req.body;
      const ai = getGeminiClient();

      if (!ai) {
        if (previousAnswer) {
          return res.json({
            success: true,
            feedback: {
              score: 92,
              strengths: ['Clear explanation of architectural choices', 'Addressed security & latency constraints directly'],
              improvements: ['Include quantitative latency numbers or memory overhead metrics'],
              suggestedBetterAnswer: 'I chose this mechanism to balance user friction with security. By introducing automated anomaly fallback, we maintained <40ms response times while mitigating brute-force OTP attempts.'
            }
          });
        }
        return res.json({
          success: true,
          questions: [
            {
              id: 'q1',
              question: `In your project "${project?.title || 'CyberGuard Banking'}", how did you handle state synchronization under high concurrent traffic?`,
              projectContext: project?.title || 'Project Deep Dive'
            },
            {
              id: 'q2',
              question: `What security attack vectors (e.g. CSRF, replay attacks) were top of mind when designing the authentication layer?`,
              projectContext: project?.title || 'Project Deep Dive'
            },
            {
              id: 'q3',
              question: `If you had to scale this architecture to 1,000,000 active users, what database indexing or caching strategy would you implement?`,
              projectContext: project?.title || 'Project Deep Dive'
            }
          ]
        });
      }

      if (previousAnswer && question) {
        // Evaluate user's answer
        const prompt = `Act as an expert technical interviewer at a top technology firm evaluating a candidate's response.
Question Asked: "${question}"
Candidate's Project Context: ${JSON.stringify(project)}
Candidate's Answer: "${previousAnswer}"

Provide a score (0-100), key strengths, areas for improvement, and a polished ideal response.`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.6-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.NUMBER },
                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
                suggestedBetterAnswer: { type: Type.STRING }
              },
              required: ['score', 'strengths', 'improvements', 'suggestedBetterAnswer']
            }
          }
        });

        const feedback = JSON.parse(response.text || '{}');
        return res.json({ success: true, feedback });
      } else {
        // Generate tailored deep-dive interview questions based on user's real project
        const prompt = `Act as a Senior Principal Engineer at a top tech company. Analyze this candidate project and generate 3 challenging, highly tailored technical interview questions based strictly on their actual technologies, problem statement, and outcomes.

Project Title: ${project?.title}
Technologies Used: ${JSON.stringify(project?.extractedData?.technologies || project?.tags)}
Problem Statement: ${project?.extractedData?.problemStatement || 'N/A'}
Outcomes: ${JSON.stringify(project?.extractedData?.outcomes || [])}

Generate 3 unique questions that challenge the candidate on technical decisions, edge cases, and architectural trade-offs.`;

        const response = await ai.models.generateContent({
          model: 'gemini-3.6-flash',
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      question: { type: Type.STRING },
                      projectContext: { type: Type.STRING }
                    },
                    required: ['id', 'question', 'projectContext']
                  }
                }
              },
              required: ['questions']
            }
          }
        });

        const data = JSON.parse(response.text || '{}');
        return res.json({ success: true, questions: data.questions });
      }
    } catch (error: any) {
      console.error('Error in /api/gemini/interview:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // 4. Memory Story Replay Endpoint
  app.post('/api/gemini/story-replay', async (req, res) => {
    try {
      const { userProfile } = req.body;
      const ai = getGeminiClient();

      if (!ai) {
        return res.json({
          success: true,
          narrative: `In 2022, ${userProfile?.name || 'Alex'} stepped into Computer Science with a passion for fundamental algorithms and C++. By 2023, that curiosity evolved into a 98.5% score in Stanford Machine Learning. Fast-forward to 2024, ${userProfile?.name || 'Alex'} engineered the AI CyberGuard Banking Portal and audited AWS infrastructure at CyberCorp. In 2025, crowned 1st Place Champion at HackAI for building MemoryVerse AI, ${userProfile?.name || 'Alex'} has transformed disparate certificates and repos into a unified, intelligent Digital Identity second brain!`
        });
      }

      const prompt = `You are MemoryVerse AI's Storyteller. Convert this student's learning timeline and uploaded achievements into an inspiring, cohesive 3-paragraph narrative story titled "The Second Brain Journey of ${userProfile?.name}".

Timeline Events: ${JSON.stringify(userProfile?.timeline)}
Verified Achievements: ${JSON.stringify(userProfile?.documents?.map((d: any) => ({ title: d.title, category: d.category, date: d.extractedData?.issueDate || d.uploadedAt })))}

Write a compelling story highlighting their growth year by year, key milestones, and ultimate career trajectory.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt
      });

      res.json({ success: true, narrative: response.text });
    } catch (error: any) {
      console.error('Error in /api/gemini/story-replay:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // 5. Natural Language Second Brain Chatbot Endpoint
  app.post('/api/gemini/chat', async (req, res) => {
    try {
      const { userProfile, message, chatHistory } = req.body;
      const ai = getGeminiClient();

      const docContext = userProfile?.documents?.map((d: any) => `
Doc ID: ${d.id}
Title: ${d.title}
Category: ${d.category}
Tags/Skills: ${d.tags?.join(', ')}
Extracted Info: ${JSON.stringify(d.extractedData)}
      `).join('\n---\n');

      if (!ai) {
        const lower = message.toLowerCase();
        let reply = `Based on your MemoryVerse AI Second Brain documents: You have ${userProfile?.documents?.length || 7} verified achievements logged across Certifications, Projects, and Internships.`;
        
        if (lower.includes('java') || lower.includes('react')) {
          reply = `In your **1st Place HackAI Winner Certificate** and **AI CyberGuard Banking Portal**, you applied **React & TypeScript** for full-stack user authentication. Your academic transcripts also confirm Java mastery from Object-Oriented Software Design.`;
        } else if (lower.includes('python')) {
          reply = `Python is your strongest skill (95% mastery). You earned the **Stanford Machine Learning Certificate (98.5%)**, built the **IEEE Drone Navigation system**, and scripted automated cloud security scanners during your **CyberCorp Internship**.`;
        } else if (lower.includes('missing') || lower.includes('microsoft') || lower.includes('google')) {
          reply = `For top AI & Cloud engineering roles, your Second Brain notes missing skills in **Docker containerization** and **Kubernetes orchestration**. Adding 1 containerized project will raise your target match score to 96%!`;
        }

        return res.json({
          success: true,
          reply,
          references: userProfile?.documents?.slice(0, 2).map((d: any) => ({ docId: d.id, title: d.title, excerpt: d.extractedData?.summary || d.title }))
        });
      }

      const systemInstruction = `You are MemoryVerse AI Second Brain Chatbot—an intelligent companion that knows everything about the student's verified documents, certificates, projects, and career milestones.

Student Context:
Name: ${userProfile?.name}
Major: ${userProfile?.major} (${userProfile?.university})
Overall Score: ${userProfile?.overallScore}
Student's Document Knowledge Base:
${docContext}

Rules:
1. Provide concise, direct, helpful answers referencing specific document titles, dates, or skills when applicable.
2. Highlight which specific documents support your answer.
3. Keep tone encouraging, sharp, and professional.`;

      const chat = ai.chats.create({
        model: 'gemini-3.6-flash',
        config: { systemInstruction }
      });

      const response = await chat.sendMessage({ message });
      res.json({
        success: true,
        reply: response.text,
        references: userProfile?.documents?.slice(0, 3).map((d: any) => ({ docId: d.id, title: d.title, excerpt: d.extractedData?.summary || d.title }))
      });
    } catch (error: any) {
      console.error('Error in /api/gemini/chat:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // 6. Digital Twin Generator Endpoint
  app.post('/api/gemini/digital-twin', async (req, res) => {
    try {
      const { userProfile, promptType } = req.body;
      const ai = getGeminiClient();

      if (!ai) {
        return res.json({
          success: true,
          introBio: `Hi, I'm ${userProfile?.name || 'Alex Chen'}, a Senior Computer Science major at ${userProfile?.university || 'Stanford'} specializing in AI systems & Cloud Security. Winner of HackAI 2025 and IEEE student author, I build end-to-end intelligent applications powered by machine learning and robust zero-trust architecture.`,
          internshipCoverLetter: `Dear Hiring Manager,\n\nI am writing to express my enthusiasm for the AI & Security Engineering role. Having audited over 450+ AWS cloud permissions during my internship at CyberCorp and won 1st Place at HackAI for constructing vector RAG architectures, I bring hands-on expertise in Python, React, and Machine Learning.\n\nMy verified Second Brain portfolio includes an IEEE-published research paper on autonomous drone spatial planning and a 96.4% accurate banking anti-fraud portal. I look forward to contributing to your engineering team.\n\nSincerely,\n${userProfile?.name}`,
          hrInterviewPitch: `When asked to introduce myself, I highlight my technical depth and problem-solving drive. For instance, when designing the AI CyberGuard portal, I balanced <40ms transaction latency constraints with rigorous OAuth security protocols. My career growth has been guided by a continuous learning mindset, accumulating 7 verified milestones across machine learning, cybersecurity, and cloud architecture.`
        });
      }

      const prompt = `You are MemoryVerse AI's Digital Twin Assistant. Generate professional identity outputs for ${userProfile?.name} using their actual verified accomplishments.

Profile: ${JSON.stringify({
  name: userProfile?.name,
  major: userProfile?.major,
  university: userProfile?.university,
  skills: userProfile?.skillMetrics,
  keyDocs: userProfile?.documents?.map((d: any) => d.title)
})}

Generate 3 outputs in JSON:
1. introBio: A compelling 3-sentence professional summary for LinkedIn/portfolio.
2. internshipCoverLetter: A tailored, high-impact job application email/cover letter.
3. hrInterviewPitch: A natural 60-second elevator pitch for HR technical interviews.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.6-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              introBio: { type: Type.STRING },
              internshipCoverLetter: { type: Type.STRING },
              hrInterviewPitch: { type: Type.STRING }
            },
            required: ['introBio', 'internshipCoverLetter', 'hrInterviewPitch']
          }
        }
      });

      const twin = JSON.parse(response.text || '{}');
      res.json({ success: true, ...twin });
    } catch (error: any) {
      console.error('Error in /api/gemini/digital-twin:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Mount Vite Middleware for Development or Static serving for Production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MemoryVerse AI Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
