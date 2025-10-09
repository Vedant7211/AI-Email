'use client'

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import React from 'react'
import { generateEmail } from "./action"
import { Bot } from "lucide-react"
import { Textarea } from "@/components/ui/textarea"
import useThreads from "../../hooks/use-threads"
import { useThread } from "../../hooks/use-thread"
import { turndown } from '@/lib/turndown'

type Props = {
  onGenerate: (value: string) => void
  isComposing?: boolean
}

const AIComposeButton = (props: Props) => {
  const [prompt, setPrompt] = React.useState('')
  const [open, setOpen] = React.useState(false)
  const [isGenerating, setIsGenerating] = React.useState(false)
  const { account, threads } = useThreads()
  const [threadId] = useThread();
  const thread = threads?.find(t => t.id === threadId)

  // Client-side streaming simulation function
  const simulateStreaming = async (text: string, onChunk: (chunk: string) => void) => {
    const words = text.split(' ');
    const chunkSize = Math.max(1, Math.floor(words.length / 20)); // Split into ~20 chunks
    
    let currentText = '';
    for (let i = 0; i < words.length; i += chunkSize) {
      const chunk = words.slice(i, i + chunkSize).join(' ') + (i + chunkSize < words.length ? ' ' : '');
      currentText += chunk;
      onChunk(currentText);
      // Add a small delay to simulate streaming
      await new Promise(resolve => setTimeout(resolve, 50));
    }
  }

  // Simple non-streaming approach
  // const aiGenerate = async (prompt: string) => {
  //   if (!prompt.trim()) return;
    
  //   setIsGenerating(true);
  //   try {
  //     let context: string | undefined = ''
      
  //     if (!props.isComposing) {
  //       context = thread?.emails.map(m => 
  //         `Subject: ${m.subject}\nFrom: ${m.from.address}\n\n${turndown.turndown(m.body ?? m.bodySnippet ?? '')}`
  //       ).join('\n')
  //     }

  //     // Clear the current content first
  //     props.onGenerate('');

  //     const { output } = await generateEmail(
  //       context + `\n\nMy name is: ${account?.name}`, 
  //       prompt
  //     )
      
  //     props.onGenerate(output);

  //     setOpen(false);
  //     setPrompt('');
  //   } catch (error) {
  //     console.error("Error generating email:", error);
  //     alert("Error generating email. Please try again.");
  //   } finally {
  //     setIsGenerating(false);
  //   }
  // }

  // Streaming approach with client-side simulation
  const aiGenerateWithStreaming = async (prompt: string) => {
    if (!prompt.trim()) return;
    
    setIsGenerating(true);
    try {
      let context: string | undefined = ''
      
      if (!props.isComposing) {
        context = thread?.emails.map(m => 
          `Subject: ${m.subject}\nFrom: ${m.from.address}\n\n${turndown.turndown(m.body ?? m.bodySnippet ?? '')}`
        ).join('\n')
      }

      // Clear the current content first
      props.onGenerate('');

      // Get the full response first
      const { output } = await generateEmail(
        context + `\n\nMy name is: ${account?.name}`, 
        prompt
      )

      // Then simulate streaming on the client side
      await simulateStreaming(output, (chunk: string) => {
        props.onGenerate(chunk);
      });

      setOpen(false);
      setPrompt('');
    } catch (error) {
      console.error("Error generating email:", error);
      alert("Error generating email. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="icon" variant="outline">
          <Bot className="size-5" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>AI Smart Compose</DialogTitle>
          <DialogDescription>
            Describe what you want to write and AI will generate content for you.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., Write a professional follow-up email about the meeting..."
            rows={4}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => aiGenerateWithStreaming(prompt)}
              disabled={!prompt.trim() || isGenerating}
            >
              {isGenerating ? "Generating..." : "Generate"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default AIComposeButton
