"use client";

import { useState } from "react";
import { Info, Sparkles, Wand2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const EXAMPLE_DESCRIPTION =
  "We run a customer support chatbot using OpenAI models, handling approximately 40,000 chats per month. We also classify around 200,000 support tickets every month.";

export function PlainEnglishIntakeSection() {
  const [description, setDescription] = useState("");
  const [attemptedExtraction, setAttemptedExtraction] = useState(false);

  const handleExtractClick = () => {
    setAttemptedExtraction(true);
  };

  const handleInsertExample = () => {
    setDescription(EXAMPLE_DESCRIPTION);
    setAttemptedExtraction(false);
  };

  return (
    <section
      id="plain-english-intake"
      aria-labelledby="plain-english-heading"
      className="pb-16 pt-4"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <Card className="border-slate-200 bg-white">
          <CardHeader className="border-b border-slate-100 pb-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700 border border-teal-200/70">
                  <Wand2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <CardTitle id="plain-english-heading" className="text-lg">
                    Describe your AI workload in plain English.
                  </CardTitle>
                  <CardDescription className="mt-0.5">
                    Preview the natural-language intake flow ahead of Day 2 AI
                    extraction integration.
                  </CardDescription>
                </div>
              </div>
              <Badge variant="amber">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>AI Extraction — Coming Day 2</span>
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 pt-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label htmlFor="plain-english-textarea">
                  Workload Description
                </Label>
                <button
                  type="button"
                  onClick={handleInsertExample}
                  className="text-xs font-medium text-teal-700 hover:text-teal-800 hover:underline"
                >
                  Insert example text
                </button>
              </div>
              <Textarea
                id="plain-english-textarea"
                rows={5}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (attemptedExtraction) setAttemptedExtraction(false);
                }}
                placeholder={EXAMPLE_DESCRIPTION}
                className="resize-y"
              />
              <p className="text-xs text-slate-500">
                Example: &ldquo;{EXAMPLE_DESCRIPTION}&rdquo;
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <Button
                type="button"
                variant="secondary"
                onClick={handleExtractClick}
              >
                <Sparkles className="h-4 w-4 text-teal-700" aria-hidden="true" />
                Extract Workloads with AI
              </Button>
              <span className="text-xs text-slate-500">
                Day 1 UI placeholder — no external LLM API call is active yet.
              </span>
            </div>

            {attemptedExtraction && (
              <div
                role="status"
                className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-950"
              >
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <p className="font-semibold">
                    AI workload extraction is coming in Day 2
                  </p>
                  <p className="text-xs leading-relaxed text-amber-900">
                    {description.trim().length > 0
                      ? "Your plain-English description is captured in the editor, and automatic extraction into structured workload rows will be wired to the LLM schema pipeline in the next development stage. For now, add or edit workloads directly in the form above."
                      : "Automatic extraction from plain English will be enabled in Day 2. You can draft your description here anytime, or configure your workloads directly in the structured form above."}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
