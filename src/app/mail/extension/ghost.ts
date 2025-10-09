import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "prosemirror-state";
import { Decoration, DecorationSet } from "prosemirror-view";

const GhostText = Extension.create<{
  suggestion: string;
}>({
  name: "ghostText",

  addStorage() {
    return {
      suggestion: "",
    };
  },

  addKeyboardShortcuts() {
    return {
      Tab: () => {
        if (this.storage.suggestion) {
          this.editor.commands.insertContent(this.storage.suggestion);
          this.storage.suggestion = "";
          this.editor.view.dispatch(this.editor.view.state.tr);
          return true;
        }
        return false;
      },
      Escape: () => {
        if (this.storage.suggestion) {
          this.storage.suggestion = "";
          this.editor.view.dispatch(this.editor.view.state.tr);
          return true;
        }
        return false;
      },
    };
  },

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("ghostText"),
        props: {
          decorations: (state) => {
            if (!this.storage.suggestion) return DecorationSet.empty;

            const { from } = state.selection;
            
            // Create widget decoration for ghost text
            const decoration = Decoration.widget(from, () => {
              const span = document.createElement("span");
              span.className = "ghost-text-suggestion";
              span.textContent = this.storage.suggestion;
              span.style.cssText = `
                color: #9CA3AF;
                opacity: 0.6;
                pointer-events: none;
                font-style: italic;
                user-select: none;
                position: relative;
                white-space: pre-wrap;
              `;
              return span;
            });

            return DecorationSet.create(state.doc, [decoration]);
          },
        },
        view: () => ({
          update: (view, prevState) => {
            // Add global CSS for ghost text styling
            if (!document.querySelector('#ghost-text-styles')) {
              const style = document.createElement('style');
              style.id = 'ghost-text-styles';
              style.textContent = `
                .ghost-text-suggestion {
                  color: #9CA3AF !important;
                  opacity: 0.6 !important;
                  pointer-events: none !important;
                  font-style: italic !important;
                  user-select: none !important;
                  white-space: pre-wrap !important;
                }
                
                /* Dark mode support */
                .dark .ghost-text-suggestion {
                  color: #6B7280 !important;
                }
                
                /* Ensure it doesn't interfere with editor */
                .ProseMirror .ghost-text-suggestion {
                  display: inline;
                  background: transparent;
                  border: none;
                  outline: none;
                }
              `;
              document.head.appendChild(style);
            }
          },
        }),
      }),
    ];
  },
});

export default GhostText;
