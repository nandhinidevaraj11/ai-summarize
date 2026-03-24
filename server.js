const express = require("express");
const multer = require("multer");
const cors = require("cors");
const fs = require("fs");
const dotenv = require("dotenv");
const pdfParse = require("pdf-parse");
const mammoth = require("mammoth");
const { GoogleGenAI } = require("@google/genai");
dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const upload = multer({ dest: "uploads/" });
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});
app.get("/", (req, res) => {
    res.send("AI Document Summarizer Backend Running");
});

app.post("/summarize", upload.single("file"), async (req, res) => {
    try {
        
        if (!req.file) {
            return res.status(400).json({ 
                error: "No file uploaded" 
            });
        }
    const filePath = req.file.path;
    const fileType = req.file.mimetype;
    let text = "";

    if (fileType === "application/pdf") {
        const buffer = fs.readFileSync(filePath);
        const data = await pdfParse(buffer);
        text = data.text;
    } else if (fileType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
        const result = await mammoth.extractRawText({ path: filePath });
        text = result.value;
    } else {
        return res.status(400).json({ error: "Only PDF and DOCX files are supported" });
    }
    text = text.substring(0, 6000);
    const prompt = `Summarize the following document.
    provide:
    1.  ShortSummary
    2.  KeyPoints
    3.  Important Insights
    Document:
    ${text}`;
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt
    });
    const summary = response.text;
    res.json({ 
        summary: summary 
    });
}catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
}
});
app.listen(5000, () => {
    console.log("Server running on http://localhost:5000");
});