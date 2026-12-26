import { zodResolver } from "@hookform/resolvers/zod"
import { useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { z } from "zod"
import { useAiKeyActions, useAiKeyModels } from "../../../hooks/useAiKeys"
import type { AiKey, AiKeyScope, AiModel, AiProviderId } from "../../../types/ai.types"
import type { ValidationError } from "../../../types/api.types"
import { PROVIDER_LABELS, PROVIDER_LINKS } from "../../../utils/ai"
import { errorMessage, fieldErrors } from "../../../utils/errors"
import { noteField } from "../../../utils/formSchemas"
import { options } from "../../../utils/labels"
import { FormError } from "../../shared/Alert"
import { Button } from "../../shared/Button"
import { Input, PasswordInput, Select } from "../../shared/Field"
import { ModelGuide } from "./ModelGuide"
import { ModelSelect } from "./ModelSelect"

/** Mirrors the backend addKeySchema and updateKeySchema. An empty key while changing one means "keep it". */
const schema = z.object({
  provider: z.enum(Object.keys(PROVIDER_LABELS) as [AiProviderId, ...AiProviderId[]]),
  name: noteField(60),
  apiKey: z.string().trim().max(500, "That key is too long"),
  baseUrl: noteField(500),
  model: z.string().min(1, "Choose a model"),
})
type Values = z.input<typeof schema>
const start = (key: AiKey | null): Values => ({ provider: key?.provider ?? "anthropic", name: key?.name ?? "", apiKey: "", baseUrl: key?.baseUrl ?? "", model: key?.model ?? "" })

/** Adding: check the key, then pick from the models it opens. Changing: the saved key stays unless a new one is typed. */
export function AiKeyForm({ scope, current, onClose }: { scope: AiKeyScope; current: AiKey | null; onClose: () => void }) {
  const { check, add, update } = useAiKeyActions(scope)
  const saved = useAiKeyModels(scope, current?.id ?? null)
  const [found, setFound] = useState<AiModel[] | null>(null)
  const { register, control, handleSubmit, formState, getValues, setValue, setError, clearErrors } = useForm<Values, unknown, z.output<typeof schema>>({ resolver: zodResolver(schema), defaultValues: start(current) })
  const { errors } = formState
  const provider = useWatch({ control, name: "provider" })
  const [general, setGeneral] = useState<string | null>(null)
  const models = found ?? (current ? (saved.data ?? []) : null)

  /** Key and address problems belong beside their field. */
  const show = (message: string, fields: ValidationError[]) => {
    const own = fields.filter((f) => f.field === "apiKey" || f.field === "baseUrl")
    own.forEach((f) => setError(f.field as "apiKey" | "baseUrl", { message: f.message }))
    setGeneral(own.length ? null : message)
  }
  // A list belongs to the key it was loaded with.
  const stale = () => {
    clearErrors()
    setGeneral(null)
    if (current) return
    setFound(null)
    setValue("model", "")
  }
  const load = async () => {
    const v = getValues()
    clearErrors()
    setGeneral(null)
    if (v.provider !== "ollama" && v.apiKey.trim().length < 10) return setError("apiKey", { message: v.apiKey.trim() ? "That key looks too short. Copy the whole key." : "Paste the key first" })
    const res = await check.runAsync({ provider: v.provider, apiKey: v.apiKey.trim(), baseUrl: v.baseUrl.trim() || null }).catch((err: unknown) => {
      show(errorMessage(err), fieldErrors(err))
      return null
    })
    if (!res) return
    if (!res.length) return setGeneral("That key works, but the provider listed no models for it.")
    setFound(res)
  }
  const submit = (v: z.output<typeof schema>) => {
    setGeneral(null)
    const done = { onSuccess: onClose, onError: (err: unknown) => show(errorMessage(err), fieldErrors(err)) }
    if (current) update.run({ id: current.id, name: v.name, model: v.model, baseUrl: provider === "ollama" ? v.baseUrl : undefined, apiKey: v.apiKey || undefined }, done)
    else add.run({ provider: v.provider, name: v.name, apiKey: v.apiKey, baseUrl: provider === "ollama" ? v.baseUrl : null, model: v.model }, done)
  }
  return (
    <form onSubmit={(e) => void handleSubmit(submit)(e)} noValidate autoComplete="off" className="space-y-4 pb-[env(safe-area-inset-bottom)]">
      {!current && <Select label="Provider" options={options(PROVIDER_LABELS)} {...register("provider", { onChange: stale })} data-cy="ai-key-provider" />}
      <PasswordInput
        label={current ? "New API key (optional)" : "API key"}
        autoComplete="off"
        spellCheck={false}
        placeholder={current?.keyLast4 ? `Ends in ${current.keyLast4}` : undefined}
        hint={
          <>
            {current ? "Leave empty to keep the saved one. " : "Stored encrypted and never shown again. "}
            <a href={PROVIDER_LINKS[provider].keys} target="_blank" rel="noreferrer" className="font-semibold text-link hover:underline">
              Where to get one
            </a>
          </>
        }
        error={errors.apiKey?.message}
        {...register("apiKey", { onChange: stale })}
        data-cy="ai-key-value"
      />
      {provider === "ollama" && (
        <Input
          label="Server address (optional)"
          type="url"
          inputMode="url"
          autoComplete="off"
          placeholder="https://ollama.com"
          hint="Leave empty for Ollama Cloud. Your own server must be reachable from the internet."
          error={errors.baseUrl?.message}
          {...register("baseUrl", { onChange: stale })}
          data-cy="ai-key-address"
        />
      )}
      {!models && (
        <Button className="w-full" loading={check.loading} onClick={() => void load()} data-cy="ai-key-check">
          Check key and load models
        </Button>
      )}
      {models && (
        <>
          <Controller
            control={control}
            name="model"
            render={({ field }) => (
              <ModelSelect
                label="Model"
                value={field.value}
                onChange={field.onChange}
                models={models}
                favourites={current?.favoriteModels}
                loading={saved.loading}
                hint={saved.error ?? undefined}
                error={errors.model?.message}
                data-cy="ai-key-model"
              />
            )}
          />
          <ModelGuide provider={provider} />
          <Input label="Name (optional)" placeholder="e.g. Family account" maxLength={60} error={errors.name?.message} {...register("name")} data-cy="ai-key-name" />
        </>
      )}
      <FormError message={general} />
      {models && (
        <Button type="submit" className="w-full" loading={add.loading || update.loading} data-cy="ai-key-save">
          {current ? "Save changes" : "Save key"}
        </Button>
      )}
    </form>
  )
}
