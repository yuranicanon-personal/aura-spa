import { GoogleGenAI, Type } from "@google/genai";
import { BodyMeasurement } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function analyzeFacialImage(base64Image: string) {
  const model = ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: "image/jpeg",
            data: base64Image.split(',')[1] || base64Image
          }
        },
        {
          text: `Analyze this facial image for a spa treatment. 
          Detect and score (0-100) the following:
          1. Skin texture (smoothness, pores)
          2. Spots/Pigmentation
          3. Acne/Blemishes
          4. Dark circles
          5. Fine lines.
          
          Also provide specific recommendations for treatments like "Deep Cleansing", "Hydration", "Glow Therapy", or "Anti-aging".`
        }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          scores: {
            type: Type.OBJECT,
            properties: {
              texture: { type: Type.NUMBER },
              pigmentation: { type: Type.NUMBER },
              acne: { type: Type.NUMBER },
              darkCircles: { type: Type.NUMBER },
              fineLines: { type: Type.NUMBER }
            },
            required: ["texture", "pigmentation", "acne", "darkCircles", "fineLines"]
          },
          recommendations: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ["scores", "recommendations"]
      }
    }
  });

  const result = await model;
  return JSON.parse(result.text || '{}');
}

export async function simulateTreatment(
  base64Image: string, 
  treatmentType: string, 
  sessions: number,
  timeMonths: number = 1,
  measurements?: BodyMeasurement
) {
  const measurementContext = measurements ? `
  Current Body Measurements:
  - Weight: ${measurements.weight}kg
  - Waist: ${measurements.waist}cm
  - Hip: ${measurements.hip}cm
  - Abdomen: ${measurements.abdomen}cm
  - Thigh: ${measurements.thigh}cm
  - Arm: ${measurements.arm}cm
  ` : '';

  const model = ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: "image/jpeg",
            data: base64Image.split(',')[1] || base64Image
          }
        },
        {
          text: `Simulate the visual result of a ${treatmentType} treatment after ${sessions} sessions over a period of ${timeMonths} months. 
          ${measurementContext}
          The result should be subtle, realistic, and proportional to the parameters:
          - More sessions and more time should show progressively better results.
          - If facial: improve texture, reduce spots, add glow, and soften fine lines.
          - If body: subtle contouring, skin tightening, and localized reduction based on the provided measurements.
          - 1 session should show almost no change (just a slight "glow").
          - 12 sessions over 6 months should show significant but natural improvement.
          Return ONLY the edited image.`
        }
      ]
    }
  });

  const result = await model;
  const candidate = result.candidates?.[0];
  if (!candidate?.content?.parts) {
    console.error("Simulation failed: No content in response", result);
    throw new Error("Simulation failed: No content in response");
  }

  for (const part of candidate.content.parts) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return null;
}
