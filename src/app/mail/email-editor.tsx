"use client";
import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import React from "react";
import TagInput from "./tag-input";
import GhostText from "./extension/ghost";

import { Text } from "@tiptap/extension-text";
import { EditorContent } from "@tiptap/react";
// Using native kbd element with Tailwind classes
import EditorMenubar from "./editor-menubar";
import { Separator } from "@radix-ui/react-separator";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import AiComposeButton from "./ai-compose-button";
import { generateAISuggestion } from "./action";
import useThreads from "../../hooks/use-threads";
import { useThread } from "../../hooks/use-thread";
import { turndown } from "@/lib/turndown";

type props = {
  subject: string;
  setSubject: (subject: string) => void;
  toValue: { label: string; value: string }[];
  setToValue: (toValue: { label: string; value: string }[]) => void;
  ccValue: { label: string; value: string }[];
  setCcValue: (ccValue: { label: string; value: string }[]) => void;
  handleSend: (value: string) => void;
  defaultToolbarExpanded: boolean;
  isSending: boolean;
};

const EmailEditor = ({
  subject,
  setSubject,
  toValue,
  setToValue,
  ccValue,
  setCcValue,
  handleSend,
  defaultToolbarExpanded,
  isSending,
}: props) => {
  const [value, setValue] = React.useState(" ");
  const [expanded, setExpanded] = React.useState(defaultToolbarExpanded);
  const [autoSuggestEnabled, setAutoSuggestEnabled] = React.useState(false);
  const [lastSuggestionTime, setLastSuggestionTime] = React.useState(0);

  // Get thread context
  const { account, threads } = useThreads();
  const [currentThreadId] = useThread();
  const thread = threads?.find((t) => t.id === currentThreadId);

  const aiSuggest = async (currentText: string, isManual: boolean = false) => {
    try {
      // Debounce automatic suggestions (but not manual ones)
      if (!isManual) {
        const now = Date.now();
        if (now - lastSuggestionTime < 1000) return; // Wait 1 second between auto suggestions
        setLastSuggestionTime(now);
      }

      // Get thread context for better suggestions
      let context = "";
      if (thread) {
        context = thread.emails
          .map(
            (m) =>
              `Subject: ${m.subject}\nFrom: ${m.from.address}\n\n${turndown.turndown(m.body ?? m.bodySnippet ?? "")}`,
          )
          .join("\n");

        // Add user name to context
        if (account?.name) {
          context += `\n\nMy name is: ${account.name}`;
        }
      }

      const { output } = await generateAISuggestion(currentText, context);
      if (editor && output && output.trim()) {
        // Set the ghost text suggestion
        editor.storage.ghostText.suggestion = output;
        // Force re-render to show the ghost text
        editor.view.dispatch(editor.view.state.tr);
      }
    } catch (error) {
      console.error("Error generating AI suggestion:", error);
    }
  };

  const toggleAutoSuggest = () => {
    setAutoSuggestEnabled(!autoSuggestEnabled);
    if (editor) {
      // Clear any existing suggestions when toggling
      editor.storage.ghostText.suggestion = "";
      editor.view.dispatch(editor.view.state.tr);
    }
  };

  const Customtext = Text.extend({
    addKeyboardShortcuts() {
      return {
        "Meta-j": () => {
          // Toggle auto-suggest mode
          toggleAutoSuggest();
          return true;
        },
      };
    },
  });

  const editor = useEditor({
    autofocus: false,
    extensions: [StarterKit, Customtext, GhostText],
    immediatelyRender: true,
    onUpdate: ({ editor }) => {
      setValue(editor.getHTML());
      
      // Auto-suggest if enabled and there's text
      if (autoSuggestEnabled) {
        const currentText = editor.getText();
        if (currentText.trim().length > 2) { // Only suggest if more than 2 characters
          // Clear existing suggestion first
          editor.storage.ghostText.suggestion = "";
          // Debounced suggestion
          setTimeout(() => {
            void aiSuggest(currentText, false);
          }, 500);
        }
      }
    },
  });

  if (!editor) return null;

  return (
    <div>
      <div className="flex border-b p-4 py-2">
        <EditorMenubar editor={editor} />
      </div>
      <div className="space-y-2 p-4 pb-0">
        {expanded && (
          <>
            <TagInput
              placeholder="Add Recipients"
              label="To"
              value={toValue}
              onChange={setToValue}
            />
            <TagInput
              defaultValues={[]}
              placeholder="Add Recipients"
              label="Cc"
              value={ccValue}
              onChange={setCcValue}
            />
            <Input
              placeholder="Subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
          </>
        )}

        <div className="flex items-center gap-2">
          <div
            className="cursor-pointer"
            onClick={() => setExpanded(!expanded)}
          >
            <span className="font-medium text-green-600">Draft </span>
          </div>
          <AiComposeButton
            isComposing={true}
            onGenerate={(generatedContent) => {
              if (editor) {
                // Clear any existing ghost text
                editor.storage.ghostText.suggestion = "";
                // Set the content with streaming effect
                editor.commands.setContent(generatedContent);
                setValue(generatedContent);
              }
            }}
          />
        </div>
      </div>

      <div className="prose w-full px-4">
        <EditorContent editor={editor} value={value} />
      </div>

      <Separator />
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-sm">
          Tip: Press{" "}
          <kbd className="rounded-sm border border-gray-200 bg-gray-100 px-2 py-1.5 text-xs font-semibold text-gray-800">
            Cmd + J
          </kbd>{" "}
          for AI suggestions, then{" "}
          <kbd className="rounded-sm border border-gray-200 bg-gray-100 px-2 py-1.5 text-xs font-semibold text-gray-800">
            Tab
          </kbd>{" "}
          to accept or{" "}
          <kbd className="rounded-sm border border-gray-200 bg-gray-100 px-2 py-1.5 text-xs font-semibold text-gray-800">
            Esc
          </kbd>{" "}
          to dismiss
        </span>
        <Button onClick={() => handleSend(value)} disabled={isSending}>
          Send
        </Button>
      </div>
    </div>
  );
};

export default EmailEditor;
