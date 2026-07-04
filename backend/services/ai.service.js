import { GoogleGenAI } from "@google/genai";
import { ApiError } from "../utils/ApiError.js";

let client = null;

const getClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        throw new ApiError(503, "Gemini API key is not configured.");
    }

    if (!client) {
        client = new GoogleGenAI({ apiKey });
    }

    return client;
};

const MODEL = () => process.env.GEMINI_MODEL || "gemini-2.5-flash";

export const isAIConfigured = () => Boolean(process.env.GEMINI_API_KEY);

const generateJSON = async (prompt, schema) => {
    const ai = getClient();

    try {
        const response = await ai.models.generateContent({
            model: MODEL(),
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: schema,
                temperature: 0.6,
            },
        });

        let text = response.text();

        // Remove markdown code fences if Gemini returns them
        text = text.replace(/```json|```/g, "").trim();

        return JSON.parse(text);
    } catch (err) {
        console.error("Gemini JSON error:", err);

        throw new ApiError(
            502,
            "AI request failed. Please try again in a moment."
        );
    }
};

const generateText = async (prompt, temperature = 0.7) => {
    const ai = getClient();

    try {
        const response = await ai.models.generateContent({
            model: MODEL(),
            contents: prompt,
            config: {
                temperature,
            },
        });

        return response.text().trim();
    } catch (err) {
        console.error("Gemini text error:", err);

        throw new ApiError(
            502,
            "AI request failed. Please try again later."
        );
    }
};

export const generateLeadSummary = async (lead) => {
    const prompt = `
You are an expert B2B sales analyst for a CRM called TTP CRM.

Analyze the following sales lead and produce a concise assessment.

Lead Details:
- Name: ${lead.name || "N/A"}
- Company: ${lead.company || "N/A"}
- Email: ${lead.email || "N/A"}
- Current Pipeline Stage: ${lead.status || "New"}
- Potential Deal Value: $${lead.value || 0}
- Source: ${lead.source || "Unknown"}
- Notes: ${lead.notes || "None"}

Return JSON only.
`;

    const schema = {
        type: "object",
        properties: {
            summary: {
                type: "string",
                description: "2-3 sentence executive summary of the lead.",
            },
            riskScore: {
                type: "integer",
                description: "Risk of losing the deal (0-100).",
            },
            suggestedPriority: {
                type: "string",
                enum: ["Low", "Medium", "High"],
            },
            nextBestAction: {
                type: "string",
                description: "One concrete recommendation.",
            },
        },
        required: [
            "summary",
            "riskScore",
            "suggestedPriority",
            "nextBestAction",
        ],
    };

    return generateJSON(prompt, schema);
};

export const generateEmail = async ({
    lead,
    purpose,
    tone,
    sender,
}) => {
    const prompt = `
You are a senior sales representative writing on behalf of ${sender?.name || "our team"
        }${sender?.company ? ` at ${sender.company}` : ""}.

Write a personalized, professional, and concise sales email.

Purpose:
${purpose || "Follow up"}

Desired Tone:
${tone || "Friendly and professional"}

Recipient Details:
- Name: ${lead?.name || "there"}
- Company: ${lead?.company || "N/A"}
- Pipeline Stage: ${lead?.status || "New"}
- Context/Notes: ${lead?.notes || "None"}

Return JSON only with:
- subject
- body

Use \\n for line breaks.
Keep the email under 180 words.
Sign off as ${sender?.name || "The TTP CRM Team"}.
`;

    const schema = {
        type: "object",
        properties: {
            subject: {
                type: "string",
            },
            body: {
                type: "string",
            },
        },
        required: ["subject", "body"],
    };

    return generateJSON(prompt, schema);
};

export const generateSalesInsights = async (pipelineStats) => {
    const prompt = `
You are a revenue operations advisor.

Given this snapshot of a sales pipeline, identify:

1. What is working well.
2. What is at risk.
3. Concrete actions to improve conversions.

Pipeline Snapshot:

${JSON.stringify(pipelineStats, null, 2)}

Return JSON only.
`;

    const schema = {
        type: "object",
        properties: {
            headline: {
                type: "string",
                description: "One sentence summary of pipeline health.",
            },
            insights: {
                type: "array",
                description: "3-5 data-driven observations.",
                items: {
                    type: "string",
                },
            },
            recommendations: {
                type: "array",
                description: "3-5 prioritized recommendations.",
                items: {
                    type: "string",
                },
            },
            healthScore: {
                type: "integer",
                description: "Overall pipeline health (0-100).",
            },
        },
        required: [
            "headline",
            "insights",
            "recommendations",
            "healthScore",
        ],
    };

    return generateJSON(prompt, schema);
};

export { generateText };