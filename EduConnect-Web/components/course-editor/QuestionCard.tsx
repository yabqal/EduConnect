"use client";

import { GripVertical, Minus, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { QUESTION_TYPE_LABELS, QuestionType, type QuestionTypeValue } from "@/lib/api/enums";
import type { QuestionRecord } from "@/lib/api/assessment";

export type QuestionCardProps = {
  question: QuestionRecord;
  index: number;
  totalQuestions: number;
  onUpdate: (updated: QuestionRecord) => void;
  onDelete: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  readOnly?: boolean;
};

export default function QuestionCard({
  question,
  index,
  onUpdate,
  onDelete,
  onMoveUp,
  readOnly = false,
}: QuestionCardProps) {
  const isMultipleChoice = question.questionType === QuestionType.MultipleChoice;

  const handleOptionChange = (optIndex: number, value: string) => {
    const newOptions = [...(question.options || [])];
    newOptions[optIndex] = value;
    onUpdate({ ...question, options: newOptions });
  };

  const handleAddOption = () => {
    onUpdate({
      ...question,
      options: [...(question.options || []), ""],
    });
  };

  const handleRemoveOption = (optIndex: number) => {
    const newOptions = question.options?.filter((_, i) => i !== optIndex) || [];
    onUpdate({ ...question, options: newOptions, correctAnswer: "" });
  };

  return (
    <div className="relative rounded-xl border border-border bg-card p-5 shadow-sm transition-all focus-within:ring-2 focus-within:ring-primary/20">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
            {index + 1}
          </div>
          <select
            className="h-8 rounded-md border border-input bg-transparent px-2 text-sm font-medium focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-70"
            value={question.questionType}
            onChange={(event) => {
              const nextType = Number(event.target.value) as QuestionTypeValue;
              onUpdate({
                ...question,
                questionType: nextType,
                options: nextType === QuestionType.MultipleChoice ? ["", ""] : [],
                correctAnswer: "",
              });
            }}
            disabled={readOnly}
          >
            {Object.values(QuestionType)
              .filter((value) => typeof value === "number")
              .map((value) => (
                <option key={`qtype-${value}`} value={value}>
                  {QUESTION_TYPE_LABELS[value as QuestionTypeValue]}
                </option>
              ))}
          </select>
        </div>

        {!readOnly ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onMoveUp}
              disabled={index === 0}
              className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
              title="Move up"
            >
              <GripVertical className="h-4 w-4" />
            </button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onDelete}
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        ) : null}
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <Label>Question text</Label>
          <Input
            value={question.text}
            onChange={(event) => onUpdate({ ...question, text: event.target.value })}
            placeholder="Type your question here..."
            className="font-medium"
            required
            readOnly={readOnly}
          />
        </div>

        {isMultipleChoice ? (
          <div className="space-y-3 rounded-lg border border-border/50 bg-muted/20 p-4">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Answer options
            </Label>
            <div className="space-y-2">
              {(question.options || []).map((option, optIndex) => (
                <div key={`opt-${optIndex}`} className="flex items-center gap-2">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border bg-background text-xs text-muted-foreground">
                    {String.fromCharCode(65 + optIndex)}
                  </div>
                  <Input
                    value={option}
                    onChange={(event) => handleOptionChange(optIndex, event.target.value)}
                    placeholder={`Option ${optIndex + 1}`}
                    className="h-9"
                    required
                    readOnly={readOnly}
                  />
                  {!readOnly && (question.options?.length || 0) > 2 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                      onClick={() => handleRemoveOption(optIndex)}
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
            {!readOnly ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddOption}
                className="mt-2 gap-2 text-xs"
              >
                <Plus className="h-3 w-3" />
                Add option
              </Button>
            ) : null}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Correct answer</Label>
            {isMultipleChoice ? (
              <select
                className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                value={question.correctAnswer || ""}
                onChange={(event) => onUpdate({ ...question, correctAnswer: event.target.value })}
                required
                disabled={readOnly}
              >
                <option value="" disabled>
                  Select correct option
                </option>
                {(question.options || []).map((option, optIndex) => (
                  <option key={`correct-${optIndex}`} value={option}>
                    {String.fromCharCode(65 + optIndex)}: {option || `Option ${optIndex + 1}`}
                  </option>
                ))}
              </select>
            ) : (
              <Input
                value={question.correctAnswer || ""}
                onChange={(event) => onUpdate({ ...question, correctAnswer: event.target.value })}
                placeholder="Exact correct answer"
                required
                readOnly={readOnly}
              />
            )}
          </div>
          <div className="space-y-2">
            <Label>Points</Label>
            <Input
              type="number"
              min={1}
              value={question.points}
              onChange={(event) =>
                onUpdate({ ...question, points: Number(event.target.value) || 1 })
              }
              required
              readOnly={readOnly}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
