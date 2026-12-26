import { RotateCcw, Undo2 } from "lucide-react"
import { useState } from "react"
import { useMealDraft } from "../../hooks/useAi"
import type { MealDraft, MealDraftInput } from "../../types/ai.types"
import { type AiMarks, mergeMeal } from "../../utils/aiDraft"
import type { ItemValue } from "../../utils/formSchemas"
import type { Unit } from "../../utils/units"
import { Button } from "../shared/Button"
import { Input, Textarea } from "../shared/Field"
import { AiDraftButton, AiError, MadeWith } from "./AiDraftButton"
import { AiPanel } from "./AiPanel"

interface MealValues {
  name: string
  description: string
  servings: string
  isFavourite: boolean
  ingredients: { item: ItemValue; quantity: string; unit: Unit; note: string }[]
}
interface Props {
  read: () => MealValues
  fill: (values: MealValues) => void
  marks: AiMarks
  onMarks: (marks: AiMarks) => void
}
const asInput = (v: MealValues): MealDraftInput["current"] => ({
  name: v.name.slice(0, 120),
  description: v.description.slice(0, 1000),
  servings: v.servings.slice(0, 10),
  ingredients: v.ingredients.filter((i) => i.item.name.trim()).map((i) => ({ name: i.item.name.slice(0, 120), quantity: i.quantity.slice(0, 20), unit: i.unit })),
})

/** Describe a meal, and the form below is filled in for checking. Saving it is still up to the person. */
export function MealAssistant({ read, fill, marks, onMarks }: Props) {
  const draft = useMealDraft()
  const [words, setWords] = useState("")
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [answered, setAnswered] = useState<MealDraftInput["answers"]>([])
  const [result, setResult] = useState<MealDraft | null>(null)
  /** The form as it was before the AI first touched it. */
  const [original, setOriginal] = useState<MealValues | null>(null)

  const ask = (current: MealValues, given: MealDraftInput["answers"], earlier: AiMarks) =>
    draft.run(
      { description: words.trim(), answers: given, current: asInput(current) },
      {
        onSuccess: (d) => {
          // Read again: the form may have been edited while this was on its way.
          const now = read()
          const merged = mergeMeal(now, d, earlier)
          setOriginal((o) => o ?? now)
          fill(merged.values)
          onMarks(merged.marks)
          setResult(d)
          setAnswered(given)
          setAnswers({})
        },
      },
    )
  const update = () => {
    const given = (result?.followUpQuestions ?? []).filter((q) => answers[q]?.trim()).map((question) => ({ question, answer: answers[question].trim() }))
    ask(read(), [...answered, ...given].slice(-10), marks)
  }
  const restore = () => {
    if (original) fill(original)
    onMarks({})
    setOriginal(null)
    setResult(null)
    setAnswered([])
    setAnswers({})
  }
  const anyAnswer = Object.values(answers).some((a) => a.trim())
  const ready = words.trim().length >= 2
  return (
    <AiPanel title="Describe it instead" hint="Say what you cook and the form fills in for you to check." className="mb-6" data-cy="meal-assistant">
      <Textarea label="What do you cook?" rows={3} maxLength={2000} placeholder="e.g. Jollof rice for 8 with chicken, using 2 derica of rice" value={words} onChange={(e) => setWords(e.target.value)} data-cy="meal-assistant-words" />
      {!result && (
        <AiDraftButton
          feature="meal_draft"
          loading={draft.loading}
          disabled={!ready}
          onClick={() => ask(read(), [], {})}
          invitation="AI can fill this form in from a sentence, but it isn't set up yet. You can still fill it in yourself below."
          disclosure={(p) => `Sends your words, this form and the names of your items to ${p}. Nothing is saved until you save the meal.`}
          data-cy="meal-assistant-draft"
        >
          Fill in the form
        </AiDraftButton>
      )}
      {result && (
        <>
          <p role="status" className="text-sm font-medium text-fg">
            The form below is filled in. Check it, then save.
          </p>
          {result.followUpQuestions.length > 0 && (
            <div className="space-y-3">
              <p className="text-sm text-fg-muted">Answer any of these to improve it:</p>
              {result.followUpQuestions.map((q) => (
                <Input key={q} label={q} maxLength={500} value={answers[q] ?? ""} onChange={(e) => setAnswers((a) => ({ ...a, [q]: e.target.value }))} data-cy="meal-assistant-answer" />
              ))}
            </div>
          )}
          <AiDraftButton
            feature="meal_draft"
            loading={draft.loading}
            disabled={!ready || !anyAnswer}
            onClick={update}
            invitation="AI isn't set up any more."
            disclosure={(p) => `Sends your words, your answers and this form to ${p}.`}
            data-cy="meal-assistant-update"
          >
            Update the form
          </AiDraftButton>
          <div className="flex flex-wrap gap-2.5">
            <Button variant="secondary" size="sm" disabled={draft.loading || !ready} onClick={() => ask(original ?? read(), [], marks)} icon={<RotateCcw className="size-4" aria-hidden />} data-cy="meal-assistant-regenerate">
              Try again from my words
            </Button>
            <Button variant="secondary" size="sm" disabled={draft.loading} onClick={restore} icon={<Undo2 className="size-4" aria-hidden />} data-cy="meal-assistant-restore">
              Put back what I had
            </Button>
          </div>
          <MadeWith model={result.model} tokens={result.creditsCharged} />
        </>
      )}
      <AiError message={draft.error} error={draft.rawError} />
    </AiPanel>
  )
}
