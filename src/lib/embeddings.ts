// Option 1: Using Cohere for embeddings (recommended alternative)
// You'll need to install: npm install cohere-ai
// And add COHERE_API_KEY to your .env file

import { CohereClient } from "cohere-ai";

const cohere = new CohereClient({
  token: process.env.COHERE_API_KEY!,
});

export async function getEmbeddings(text: string): Promise<number[]> {
  try {
    const response = await cohere.embed({
      texts: [text.replace(/\n/g, " ")],
      model: "embed-english-v3.0", // or "embed-multilingual-v3.0" for multilingual
      inputType: "search_document", // or "search_query" depending on use case
    });

    return response.embeddings[0];
  } catch (error) {
    console.log("error calling cohere embeddings api", error);
    throw error;
  }
}

// Option 2: Using OpenAI embeddings (keep this if you want to stick with OpenAI for embeddings)
/*
import { OpenAI } from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY!,
});

export async function getEmbeddings(text: string): Promise<number[]> {
  try {
    const response = await openai.embeddings.create({
      model: "text-embedding-3-small", // Updated model (ada-002 is deprecated)
      input: text.replace(/\n/g, " "),
    });

    return response.data[0].embedding;
  } catch (error) {
    console.log("error calling openai embeddings api", error);
    throw error;
  }
}
*/

// Option 3: Using Voyage AI for embeddings
/*
// You'll need to install: npm install voyageai
// And add VOYAGE_API_KEY to your .env file

import { VoyageAIClient } from "voyageai";

const voyage = new VoyageAIClient({
  apiKey: process.env.VOYAGE_API_KEY!,
});

export async function getEmbeddings(text: string): Promise<number[]> {
  try {
    const response = await voyage.embed({
      input: [text.replace(/\n/g, " ")],
      model: "voyage-2", // or "voyage-large-2" for better quality
    });

    return response.data[0].embedding;
  } catch (error) {
    console.log("error calling voyage embeddings api", error);
    throw error;
  }
}
*/