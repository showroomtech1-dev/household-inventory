import { AI_PROVIDER_LABELS, type AiErrorKind, type AiProviderId } from "../../../infrastructure/ai/aiProvider";
import { AppError } from "../../../shared/errors/AppError";
import type { AiKeyScope } from "./features";

export type AiFailureReason = "no_key" | "no_credits" | "key_rejected" | "provider_account" | "busy" | "model_rejected" | "refused" | "bad_output" | "unreachable";

/** What a person is told. The vendor's own words never get this far. */
export class AiRequestError extends AppError {
  override readonly data: { reason: AiFailureReason };
  constructor(
    message: string,
    statusCode: number,
    public readonly reason: AiFailureReason,
  ) {
    super(message, statusCode);
    this.name = "AiRequestError";
    this.data = { reason };
  }
}

export const noKey = () => new AiRequestError("AI isn't set up yet. Add an API key in Settings to use it.", 503, "no_key");
export const noCredits = () => new AiRequestError("You're out of AI tokens. Ask whoever runs HomeStock for more, or add your own API key in Settings.", 402, "no_credits");
export const badOutput = (model: string) => new AiRequestError(`"${model}" didn't answer in a form HomeStock can use. Try again, or choose another model in Settings.`, 502, "bad_output");

export function explain(kind: AiErrorKind, provider: AiProviderId, model: string, source: AiKeyScope): AiRequestError {
  const name = AI_PROVIDER_LABELS[provider];
  const whose = source === "own" ? "your" : "HomeStock's shared";
  switch (kind) {
    case "auth":
      return new AiRequestError(`${name} rejected ${whose} API key. It may have been revoked or run out of credit.`, 502, "key_rejected");
    case "account":
      return new AiRequestError(
        `${name} refused this because of the account behind ${whose} API key: the model "${model}" may need a higher plan, or the quota or balance has run out. Check the account with ${name}, or choose another model.`,
        502,
        "provider_account",
      );
    case "rate_limit":
      return new AiRequestError(`${name} is limiting requests on ${whose} API key right now. Try again in a minute.`, 503, "busy");
    case "invalid_request":
      return new AiRequestError(`${name} couldn't run this with the model "${model}". Choose another model in Settings.`, 502, "model_rejected");
    case "refused":
      return new AiRequestError("The AI declined to answer this.", 422, "refused");
    case "truncated":
      return new AiRequestError("The AI's answer was cut off before it finished. Try again.", 502, "bad_output");
    default:
      return new AiRequestError(`${name} didn't respond. Try again in a moment.`, 502, "unreachable");
  }
}
