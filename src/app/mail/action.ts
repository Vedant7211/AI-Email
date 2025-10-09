"use server";

import { streamText } from "ai";
import { groq } from "@ai-sdk/groq";

export async function generate(input: string) {
  console.log("input", input);
  
  try {
    const result = await streamText({
      model: groq("llama-3.1-8b-instant"),
      prompt: `
        You are a helpful AI embedded in a email client app that is used to answer questions about the emails in the inbox.
        ${input}
      `,
    });

    // Return the full text result
    let fullText = "";
    for await (const delta of result.textStream) {
      fullText += delta;
    }

    return { output: fullText };
  } catch (error) {
    console.error("Groq API Error:", error);
    
    // Return a helpful error message or fallback
    return { 
      output: "I'm currently unable to generate a response. Please make sure you have a valid Groq API key configured.",
      error: true 
    };
  }
}

export async function generateEmail(context: string, prompt: string) {
  console.log("context", context);
  console.log("prompt", prompt);
  
  try {
    const result = await streamText({
      model: groq("llama-3.1-8b-instant"),
      prompt: `
        You are a helpful AI assistant embedded in an email client app. 
        You help users compose emails based on their context and requirements.
        
        Context: ${context}
        
        User request: ${prompt}
        
        Generate a professional email response. Only return the email content, no additional formatting or explanations.
      `,
    });

    // Return the full text result
    let fullText = "";
    for await (const delta of result.textStream) {
      fullText += delta;
    }

    return { output: fullText };
  } catch (error) {
    console.error("Groq API Error:", error);
    
    // Return a helpful error message or fallback
    return { 
      output: "I'm currently unable to generate an email. Please make sure you have a valid Groq API key configured.",
      error: true 
    };
  }
}

// Function for line-by-line AI suggestions (ghost text)
export async function generateAISuggestion(currentText: string, context: string = "") {
  console.log("currentText", currentText);
  console.log("context", context);

  try {
    const result = await streamText({
      model: groq("llama-3.1-8b-instant"),
      prompt: `
        You are an AI autocomplete assistant helping someone write a REPLY to an email. 

        IMPORTANT: You are helping the RECIPIENT write back to the sender, NOT continuing the original email.

        Previous email(s) in the thread: ${context}
        
        Current reply being written: "${currentText}"
        
        Your job: Complete the current reply text with the next few words that would naturally follow.
        
        CRITICAL RULES:
        - You are helping write a REPLY/RESPONSE to the email thread above
        - Return ONLY the continuation text, nothing else
        - NO explanations, NO options, NO numbered lists
        - Maximum 10-15 words
        - Write from the perspective of someone RESPONDING to the email
        - If it's a greeting like "Hey" or "Hi", suggest addressing the sender appropriately
        - Don't repeat what's already written
        - Be conversational and relevant as a response
        
        Example contexts:
        If replying to a meeting invite: "Hey" → "thanks for the invitation, I'll be there."
        If replying to a question: "Hi" → "thanks for reaching out about this."
        If replying to an update: "Hey" → "thanks for letting me know about the maintenance."
        If replying to a request: "Hi" → "I'd be happy to help with that."
      `,
    });

    // Return the full text result
    let fullText = "";
    for await (const delta of result.textStream) {
      fullText += delta;
    }

    // Clean up the response - remove any explanations or formatting
    let cleanOutput = fullText.trim();
    
    // Remove common unwanted patterns
    cleanOutput = cleanOutput.replace(/^(Here are|Here's|Suggestion:|Output:)/i, '');
    cleanOutput = cleanOutput.replace(/^\d+\.\s*/, ''); // Remove numbered lists
    cleanOutput = cleanOutput.replace(/^[-*]\s*/, ''); // Remove bullet points
    //@ts-ignore
    cleanOutput = cleanOutput.split('\n')[0]; // Take only first line
    cleanOutput = cleanOutput.replace(/["""]/g, ''); // Remove quotes
    cleanOutput = cleanOutput.trim();

    return { output: cleanOutput };
  } catch (error) {
    console.error("Groq API Error:", error);

    // Return a helpful error message or fallback
    return {
      output: "",
      error: true,
    };
  }
}

// Function for full email generation
export async function generateAImail(prompt: string) {
  console.log("prompt", prompt);

  try {
    const result = await streamText({
      model: groq("llama-3.1-8b-instant"),
      prompt: `
        You are a helpful AI assistant embedded in an email client app. 
        You help users compose emails based on their requirements.
        
        User request: ${prompt}
        
        Generate a professional email response. Only return the email content, no additional formatting or explanations.
      `,
    });

    // Return the full text result
    let fullText = "";
    for await (const delta of result.textStream) {
      fullText += delta;
    }

    return { output: fullText };
  } catch (error) {
    console.error("Groq API Error:", error);

    // Return a helpful error message or fallback
    return {
      output:
        "I'm currently unable to generate an email. Please make sure you have a valid Groq API key configured.",
      error: true,
    };
  }
}


