import Groq from "groq-sdk";
import { PDFParse } from "pdf-parse";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

export async function POST(request) {
  try {
    const formData = await request.formData();
    const file = formData.get("resume");
    const jobDescription = formData.get("jobDescription");

    // Validate inputs
    if (!file || !(file instanceof Blob)) {
      return Response.json(
        { error: "Please upload a valid PDF file." },
        { status: 400 }
      );
    }

    if (!jobDescription || jobDescription.trim().length === 0) {
      return Response.json(
        { error: "Please provide a job description." },
        { status: 400 }
      );
    }

    // Validate file type
    if (file.type !== "application/pdf") {
      return Response.json(
        { error: "Only PDF files are accepted." },
        { status: 400 }
      );
    }

    // Validate file size (max 5MB)
    const MAX_SIZE = 5 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      return Response.json(
        { error: "File size must be less than 5MB." },
        { status: 400 }
      );
    }

    // Extract text from PDF using pdf-parse v2 API:
    // 1. Frontend sends the PDF file via FormData
    // 2. We get the raw bytes as ArrayBuffer from the Blob
    // 3. Convert to Uint8Array which pdf-parse v2 accepts via LoadParameters.data
    // 4. PDFParse class loads the document, then getText() extracts all text
    //    from every page and concatenates it into a single string
    const arrayBuffer = await file.arrayBuffer();
    const pdfParser = new PDFParse({ data: new Uint8Array(arrayBuffer) });
    const textResult = await pdfParser.getText();
    const resumeText = textResult.text;

    // Clean up pdf-parse resources
    await pdfParser.destroy();

    if (!resumeText || resumeText.trim().length === 0) {
      return Response.json(
        {
          error:
            "Could not extract text from the PDF. The file might be scanned/image-based.",
        },
        { status: 400 }
      );
    }

    // Call Groq API with structured prompt
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        {
          role: "system",
          content: `You are an expert ATS (Applicant Tracking System) analyzer and professional recruiter with 20 years of experience. Your task is to analyze a resume/CV against a specific job description.

You MUST respond ONLY with a valid JSON object. No markdown, no explanations, no extra text outside the JSON.

The JSON must follow this exact structure:
{
  "score": <number between 0-100 representing ATS match percentage>,
  "summary": "<a brief 2-3 sentence overall assessment>",
  "strengths": ["<strength 1>", "<strength 2>", ...],
  "weaknesses": ["<weakness 1>", "<weakness 2>", ...],
  "recommendations": ["<recommendation 1>", "<recommendation 2>", ...],
  "keywordMatches": ["<matched keyword 1>", "<matched keyword 2>", ...],
  "missingKeywords": ["<missing keyword 1>", "<missing keyword 2>", ...]
}

Rules for scoring:
- 90-100: Excellent match, resume is highly tailored for the position
- 75-89: Good match, minor improvements needed
- 60-74: Fair match, significant improvements recommended  
- 40-59: Below average match, major revisions needed
- 0-39: Poor match, resume needs complete overhaul for this position

Be thorough but concise. Each array should have 3-6 items. Respond ONLY with the JSON.`,
        },
        {
          role: "user",
          content: `Analyze the following resume against the job description.

=== RESUME/CV TEXT ===
${resumeText}

=== JOB DESCRIPTION ===
${jobDescription}

Provide your analysis as a JSON object.`,
        },
      ],
      model: "llama-3.3-70b-versatile",
      temperature: 0.3,
      max_tokens: 2048,
      response_format: { type: "json_object" },
    });

    // Parse AI response
    const aiResponse = chatCompletion.choices[0]?.message?.content;

    if (!aiResponse) {
      return Response.json(
        { error: "Failed to get a response from the AI service." },
        { status: 500 }
      );
    }

    const analysis = JSON.parse(aiResponse);

    return Response.json(analysis);
  } catch (error) {
    console.error("Analysis error:", error);

    if (error.message?.includes("API key")) {
      return Response.json(
        { error: "Invalid or missing API key. Please check your configuration." },
        { status: 401 }
      );
    }

    if (error.message?.includes("rate limit")) {
      return Response.json(
        { error: "Rate limit reached. Please try again in a moment." },
        { status: 429 }
      );
    }

    return Response.json(
      { error: "An unexpected error occurred. Please try again." },
      { status: 500 }
    );
  }
}
