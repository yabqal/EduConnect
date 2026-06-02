"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { 
  Bold, 
  Italic, 
  Underline, 
  List, 
  ListOrdered, 
  Heading1, 
  Heading2, 
  Quote 
} from "lucide-react";

type Props = {
  content: string;
  onChange: (html: string) => void;
};

export default function TiptapEditor({ content, onChange }: Props) {
  const editorRef = useRef<HTMLDivElement>(null);
  
  const [activeStates, setActiveStates] = useState({
    bold: false,
    italic: false,
    underline: false,
    h1: false,
    h2: false,
    bulletList: false,
    orderedList: false,
    blockquote: false,
  });

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== content) {
      editorRef.current.innerHTML = content ?? "";
    }
  }, [content]);

  const checkActiveFormats = () => {
    if (typeof window === "undefined" || !editorRef.current) return;

    const isBold = document.queryCommandState("bold");
    const isItalic = document.queryCommandState("italic");
    const isUnderline = document.queryCommandState("underline");
    const isBulletList = document.queryCommandState("insertUnorderedList");
    const isOrderedList = document.queryCommandState("insertOrderedList");

    let isH1 = false;
    let isH2 = false;
    let isBlockquote = false;

    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const parentNode = selection.getRangeAt(0).startContainer.parentNode as HTMLElement | null;
      if (parentNode) {
        const closestBlock = parentNode.closest("h1, h2, blockquote");
        if (closestBlock) {
          const tagName = closestBlock.tagName.toLowerCase();
          isH1 = tagName === "h1";
          isH2 = tagName === "h2";
          isBlockquote = tagName === "blockquote";
        }
      }
    }

    setActiveStates({
      bold: isBold,
      italic: isItalic,
      underline: isUnderline,
      h1: isH1,
      h2: isH2,
      bulletList: isBulletList,
      orderedList: isOrderedList,
      blockquote: isBlockquote,
    });
  };

  const execCommand = (command: string, value: string = "") => {
    document.execCommand(command, false, value);
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
    checkActiveFormats();
  };

  // Bulletproof Block Tag Format Switching Handler
  const toggleBlockTag = (tagType: "H1" | "H2" | "BLOCKQUOTE") => {
    const isActive = 
      (tagType === "H1" && activeStates.h1) ||
      (tagType === "H2" && activeStates.h2) ||
      (tagType === "BLOCKQUOTE" && activeStates.blockquote);

    if (isActive) {
      // Turn back into standard text paragraph element cleanly
      document.execCommand("formatBlock", false, "P");
      
      // Fallback fallback loop cleanup for browser engine nesting issues
      const selection = window.getSelection();
      if (selection && selection.rangeCount > 0) {
        const parentNode = selection.getRangeAt(0).startContainer.parentNode as HTMLElement | null;
        const targetElement = parentNode?.closest(tagType.toLowerCase());
        if (targetElement && targetElement.parentNode) {
          while (targetElement.firstChild) {
            targetElement.parentNode.insertBefore(targetElement.firstChild, targetElement);
          }
          targetElement.parentNode.removeChild(targetElement);
        }
      }
    } else {
      // Activate formatting layout wrapper node cleanly
      document.execCommand("formatBlock", false, tagType);
    }

    if (editorRef.current) {
      onChange(editorRef.current.innerHTML);
    }
    checkActiveFormats();
  };

  return (
    <div className="space-y-3 rounded-md border border-input bg-background p-1 shadow-sm">
      <div className="flex flex-wrap gap-1 border-b pb-1">
        <Button 
          size="icon" 
          variant={activeStates.bold ? "secondary" : "ghost"} 
          className={`h-8 w-8 transition ${activeStates.bold ? "text-primary bg-muted shadow-sm" : "text-muted-foreground hover:text-foreground"}`} 
          type="button" 
          onClick={() => execCommand("bold")}
          title="Bold"
        >
          <Bold className="h-4 w-4" />
        </Button>
        <Button 
          size="icon" 
          variant={activeStates.italic ? "secondary" : "ghost"} 
          className={`h-8 w-8 transition ${activeStates.italic ? "text-primary bg-muted shadow-sm" : "text-muted-foreground hover:text-foreground"}`} 
          type="button" 
          onClick={() => execCommand("italic")}
          title="Italic"
        >
          <Italic className="h-4 w-4" />
        </Button>
        <Button 
          size="icon" 
          variant={activeStates.underline ? "secondary" : "ghost"} 
          className={`h-8 w-8 transition ${activeStates.underline ? "text-primary bg-muted shadow-sm" : "text-muted-foreground hover:text-foreground"}`} 
          type="button" 
          onClick={() => execCommand("underline")}
          title="Underline"
        >
          <Underline className="h-4 w-4" />
        </Button>

        <div className="h-6 w-[1px] bg-border my-1 mx-1" />

        <Button 
          size="icon" 
          variant={activeStates.h1 ? "secondary" : "ghost"} 
          className={`h-8 w-8 transition ${activeStates.h1 ? "text-primary bg-muted shadow-sm" : "text-muted-foreground hover:text-foreground"}`} 
          type="button" 
          onClick={() => toggleBlockTag("H1")}
          title="Heading 1"
        >
          <Heading1 className="h-4 w-4" />
        </Button>
        <Button 
          size="icon" 
          variant={activeStates.h2 ? "secondary" : "ghost"} 
          className={`h-8 w-8 transition ${activeStates.h2 ? "text-primary bg-muted shadow-sm" : "text-muted-foreground hover:text-foreground"}`} 
          type="button" 
          onClick={() => toggleBlockTag("H2")}
          title="Heading 2"
        >
          <Heading2 className="h-4 w-4" />
        </Button>

        <div className="h-6 w-[1px] bg-border my-1 mx-1" />

        <Button 
          size="icon" 
          variant={activeStates.bulletList ? "secondary" : "ghost"} 
          className={`h-8 w-8 transition ${activeStates.bulletList ? "text-primary bg-muted shadow-sm" : "text-muted-foreground hover:text-foreground"}`} 
          type="button" 
          onClick={() => execCommand("insertUnorderedList")}
          title="Bullet List"
        >
          <List className="h-4 w-4" />
        </Button>
        <Button 
          size="icon" 
          variant={activeStates.orderedList ? "secondary" : "ghost"} 
          className={`h-8 w-8 transition ${activeStates.orderedList ? "text-primary bg-muted shadow-sm" : "text-muted-foreground hover:text-foreground"}`} 
          type="button" 
          onClick={() => execCommand("insertOrderedList")}
          title="Numbered List"
        >
          <ListOrdered className="h-4 w-4" />
        </Button>
        <Button 
          size="icon" 
          variant={activeStates.blockquote ? "secondary" : "ghost"} 
          className={`h-8 w-8 transition ${activeStates.blockquote ? "text-primary bg-muted shadow-sm" : "text-muted-foreground hover:text-foreground"}`} 
          type="button" 
          onClick={() => toggleBlockTag("BLOCKQUOTE")}
          title="Blockquote"
        >
          <Quote className="h-4 w-4" />
        </Button>
      </div>

      <div
        ref={editorRef}
        contentEditable
        className="min-h-[300px] w-full rounded-md px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring prose prose-sm max-w-none overflow-y-auto [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_blockquote]:border-l-4 [&_blockquote]:border-border [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:my-2 [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:my-3 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:my-2"
        onInput={(e) => {
          onChange(e.currentTarget.innerHTML);
          checkActiveFormats();
        }}
        onSelect={checkActiveFormats} 
        onKeyUp={checkActiveFormats}  
        style={{ outline: "none" }}
      />
    </div>
  );
}