// FIX: Update import to use the correct '@google/genai' package instead of the deprecated '@google/ai-studio-sdk'.
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { CelebrityMatch, GeminiResponse } from '../types';

const prompt = `
You are a highly sophisticated facial recognition AI expert. You will receive a photo of a person. Your task is to analyze the image to create a comprehensive and accurate facial model.

Your methodology is as follows:
1. Analyze the image to map key facial coordinates and features. This includes face shape (oval, square, etc.), eye shape and spacing, nose width and structure, lip fullness, jawline definition, and forehead height.
2. Compare this facial map against your extensive database of celebrities.
3. Identify the top 5 celebrities that the user most closely resembles.
4. For each celebrity match, find a publicly accessible, high-quality image URL of that celebrity where their pose and expression are similar to the user's photo. The URL must link directly to an image file.
5. For each match, provide a detailed breakdown of facial alignment scores. This must be an array of objects, each detailing a specific facial feature and its similarity score as an integer percentage. The required features to analyze are 'Face Shape', 'Eye Structure', 'Nose & Philtrum', and 'Mouth & Jawline'. For features like 'Eye Structure', provide an optional 'details' array containing more granular sub-features and their individual scores (e.g., for 'Eye Structure', sub-features could include 'Interocular Distance', 'Eye Shape', 'Eyebrow Arc').
6. Calculate the overall "likeness_percentage" as a weighted average of these individual scores. This must be an integer between 70 and 100.
7. Provide a brief, one-sentence justification for each match, highlighting the most prominent shared features.

Your final output must be a JSON object that strictly adheres to the provided schema. Do not include any text outside of the JSON structure.
`;

const subFeatureSchema = {
    type: Type.OBJECT,
    properties: {
        name: { type: Type.STRING, description: "Name of the sub-feature, e.g., 'Eye Shape', 'Nose Width', or 'Jawline Definition'." },
        score: { type: Type.INTEGER, description: "Similarity score for this sub-feature." }
    },
    required: ['name', 'score']
};

const facialAlignmentSchema = {
    type: Type.OBJECT,
    properties: {
        feature: { type: Type.STRING, description: "Name of the main facial feature category, e.g., 'Eye Structure'." },
        score: { type: Type.INTEGER, description: "Overall similarity score for this entire feature category." },
        details: {
            type: Type.ARRAY,
            items: subFeatureSchema,
            description: "An optional array of more granular sub-features and their specific scores."
        }
    },
    required: ['feature', 'score']
};


const celebritySchema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    likeness_percentage: { type: Type.INTEGER },
    reason: { type: Type.STRING },
    celebrity_photo_url: { type: Type.STRING, description: "A direct URL to a high-quality image of the celebrity that matches the user's pose and expression." },
    facial_alignment_details: {
        type: Type.ARRAY,
        items: facialAlignmentSchema
    }
  },
  required: ['name', 'likeness_percentage', 'reason', 'celebrity_photo_url', 'facial_alignment_details']
};

export const findCelebrityLookalikes = async (
  image: { base64: string; mimeType: string }
): Promise<CelebrityMatch[]> => {
  if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set.");
  }
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  try {
    const imagePart = {
      inlineData: { data: image.base64, mimeType: image.mimeType }
    };

    const response: GenerateContentResponse = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [imagePart, { text: prompt }]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            celebrities: {
              type: Type.ARRAY,
              items: celebritySchema
            }
          },
          required: ['celebrities']
        }
      }
    });

    if (response.text) {
        const parsedResponse: GeminiResponse = JSON.parse(response.text);
        if (parsedResponse.celebrities && parsedResponse.celebrities.length > 0) {
            return parsedResponse.celebrities;
        }
    }
    
    throw new Error("The AI could not identify any celebrity matches. The photo might be unclear or not contain a clear face.");

  } catch (error) {
    console.error("Error calling Gemini API:", error);
    if (error instanceof Error && error.message.includes('SAFETY')) {
        throw new Error("The uploaded image was blocked for safety reasons. Please try a different photo.");
    }
    throw new Error("Failed to analyze the image with AI. Please try again later.");
  }
};