import { AppError } from "../../../shared/errors/AppError";
import { normaliseName } from "../../../shared/domain/text";
import type { Actor } from "../../../shared/http/actor";
import { todayIn } from "../../../shared/utils/dates";
import { MarketService } from "../../markets/services/market.service";
import { notes } from "../domain/draftItems";
import { fit } from "../domain/lenient";
import { LIST_JSON_SCHEMA, LIST_SYSTEM, listPrompt, listReply } from "../domain/listDraft";
import { MEAL_JSON_SCHEMA, MEAL_SYSTEM, mealPrompt, mealReply, tidyMeal } from "../domain/mealDraft";
import { RECEIPT_JSON_SCHEMA, RECEIPT_SYSTEM, receiptPrompt, receiptReply, usableDate } from "../domain/receiptDraft";
import { tidyUnitHint, UNIT_HINT_JSON_SCHEMA, UNIT_HINT_SYSTEM, unitHintPrompt, unitHintReply } from "../domain/unitHint";
import type { ListDraftDTO, MealDraftDTO, ReceiptDraftDTO, UnitHintDTO } from "../dto/ai.dto";
import type { ListDraftInput, MealDraftInput, ReceiptDraftInput, UnitHintInput } from "../validators/ai.schema";
import { AiService } from "./ai.service";
import { DraftContextService } from "./draftContext.service";

const MAX_MARKETS = 50;

/** Drafts and suggestions, and nothing else: none of these saves anything. The ordinary form does that when the person is happy with it. */
export class DraftService {
  static Instance = new DraftService();
  constructor(
    private readonly ai = AiService.Instance,
    private readonly context = DraftContextService.Instance,
    private readonly markets = MarketService.Instance,
  ) {}

  async meal(actor: Actor, input: MealDraftInput): Promise<MealDraftDTO> {
    const known = await this.context.knownItems(actor);
    const reply = await this.ai.generateJson(actor, { feature: "meal_draft", system: MEAL_SYSTEM, prompt: mealPrompt(input, known), schema: mealReply, schemaName: "meal", jsonSchema: MEAL_JSON_SCHEMA, reasoning: "low" });
    const ingredients = await this.context.items(actor, reply.data.ingredients, 60);
    return { ...tidyMeal(reply.data), ingredients: ingredients.map((i) => ({ ...i, note: fit(i.note, 200) })), ...this.context.meta(reply) };
  }

  async list(actor: Actor, input: ListDraftInput): Promise<ListDraftDTO> {
    const known = await this.context.knownItems(actor);
    const reply = await this.ai.generateJson(actor, { feature: "list_draft", system: LIST_SYSTEM, prompt: listPrompt(input.text, known), schema: listReply, schemaName: "shopping_list", jsonSchema: LIST_JSON_SCHEMA, reasoning: "low" });
    const items = await this.context.items(actor, reply.data.items, 200);
    return { items, unclear: notes(reply.data.unclear, 20), ...this.context.meta(reply) };
  }

  /** How an item is usually bought. Only its name is sent. */
  async unitHint(actor: Actor, input: UnitHintInput): Promise<UnitHintDTO> {
    const reply = await this.ai.generateJson(actor, {
      feature: "unit_hint",
      system: UNIT_HINT_SYSTEM,
      prompt: unitHintPrompt(input.name),
      schema: unitHintReply,
      schemaName: "unit_hint",
      jsonSchema: UNIT_HINT_JSON_SCHEMA,
      reasoning: "low",
    });
    return { options: tidyUnitHint(reply.data), ...this.context.meta(reply) };
  }

  async receipt(actor: Actor, input: ReceiptDraftInput): Promise<ReceiptDraftDTO> {
    const today = todayIn(actor.timeZone);
    const [known, { data: markets }] = await Promise.all([this.context.knownItems(actor), this.markets.list(actor, { page: 1, limit: MAX_MARKETS })]);
    const reply = await this.ai.generateJson(actor, {
      feature: "receipt_draft",
      system: RECEIPT_SYSTEM,
      prompt: receiptPrompt(
        today,
        markets.map((m) => m.name),
        known,
      ),
      images: input.images,
      imagesRequired: true,
      schema: receiptReply,
      schemaName: "receipt",
      jsonSchema: RECEIPT_JSON_SCHEMA,
    });
    const { shopName, date, total, unclear } = reply.data;
    const items = (await this.context.items(actor, reply.data.items, 200)).map((i) => ({ ...i, totalPrice: i.totalPrice === null ? null : Math.min(1_000_000_000, Math.round(i.totalPrice * 100) / 100) }));
    if (!items.length) throw AppError.unprocessable("No shopping could be read from that. Try a clearer photo with the whole receipt in view.");
    const name = fit(shopName, 120);
    return {
      marketId: markets.find((m) => normaliseName(m.name) === normaliseName(name))?.id ?? null,
      marketName: name,
      shoppedOn: usableDate(date, today),
      items,
      receiptTotal: total,
      itemsTotal: Math.round(items.reduce((sum, i) => sum + (i.totalPrice ?? 0), 0) * 100) / 100,
      unclear: notes(unclear, 20),
      ...this.context.meta(reply),
    };
  }
}
