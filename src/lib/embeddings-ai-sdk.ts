// Using AI SDK with different providers for embeddings
import { openai } from '@ai-sdk/openai';
import { embed } from 'ai';

// Option 1: Keep using OpenAI with AI SDK (recommended if you want to stick with OpenAI)
export async function getEmbeddings(text: string): Promise<number[]> {
  try {
    const { embedding } = await embed({
      model: openai.embedding('text-embedding-3-small'), // Updated model
      value: text.replace(/\n/g, " "),
    });

    return embedding;
  } catch (error) {
    console.log("error calling openai embeddings api", error);
    throw error;
  }
}

// Note: Groq doesn't offer embedding models through AI SDK
// They focus on fast inference for chat/completion models only

// If you want to use Groq for chat but need embeddings, 
// you can use the OpenAI function above for embeddings
// and use Groq for other AI tasks like this:

/*
import { groq } from '@ai-sdk/groq';
import { generateText } from 'ai';

export async function generateWithGroq(prompt: string) {
  const { text } = await generateText({
    model: groq('llama-3.1-70b-versatile'),
    prompt,
  });
  
  return text;
}
*/