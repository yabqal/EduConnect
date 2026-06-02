"use client";

import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { QuestionType, type QuestionTypeValue } from "@/lib/api/enums";
import type { QuestionRecord } from "@/lib/api/assessment";

import QuestionCard from "./QuestionCard";

export type QuestionBuilderProps = {
  questions: QuestionRecord[];
  onChange?: (questions: QuestionRecord[]) => void;
  readOnly?: boolean;
};

const createEmptyQuestion = (orderIndex: number): QuestionRecord => ({
  text: "",
  questionType: QuestionType.MultipleChoice as QuestionTypeValue,
  options: ["", ""],
  correctAnswer: "",
  points: 10,
  orderIndex,
});

export default function QuestionBuilder({
  questions,
  onChange,
  readOnly = false,
}: QuestionBuilderProps) {
  const reindex = (items: QuestionRecord[]) =>
    items.map((question, index) => ({ ...question, orderIndex: index }));

  const handleAddQuestion = () => {
    if (!onChange) return;
    onChange([...questions, createEmptyQuestion(questions.length)]);
  };

  const handleUpdateQuestion = (index: number, updated: QuestionRecord) => {
    if (!onChange) return;
    const next = [...questions];
    next[index] = updated;
    onChange(next);
  };

  const handleDeleteQuestion = (index: number) => {
    if (!onChange) return;
    onChange(reindex(questions.filter((_, i) => i !== index)));
  };

  const handleMoveUp = (index: number) => {
    if (!onChange || index === 0) return;
    const next = [...questions];
    [next[index - 1], next[index]] = [next[index], next[index - 1]];
    onChange(reindex(next));
  };

  const handleMoveDown = (index: number) => {
    if (!onChange || index >= questions.length - 1) return;
    const next = [...questions];
    [next[index], next[index + 1]] = [next[index + 1], next[index]];
    onChange(reindex(next));
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        {questions.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            No questions added yet. Click below to add the first question.
          </div>
        ) : (
          questions.map((question, index) => (
            <QuestionCard
              key={question.questionId ?? `question-${index}`}
              index={index}
              totalQuestions={questions.length}
              question={question}
              onUpdate={readOnly ? () => {} : (updated) => handleUpdateQuestion(index, updated)}
              onDelete={readOnly ? () => {} : () => handleDeleteQuestion(index)}
              onMoveUp={!readOnly && index > 0 ? () => handleMoveUp(index) : undefined}
              onMoveDown={
                !readOnly && index < questions.length - 1 ? () => handleMoveDown(index) : undefined
              }
              readOnly={readOnly}
            />
          ))
        )}
      </div>

      {!readOnly ? (
        <Button
          type="button"
          variant="outline"
          onClick={handleAddQuestion}
          className="w-full border-dashed border-primary/50 text-primary hover:bg-primary/5 hover:text-primary"
        >
          <Plus className="mr-2 h-4 w-4" />
          Add New Question
        </Button>
      ) : null}
    </div>
  );
}
