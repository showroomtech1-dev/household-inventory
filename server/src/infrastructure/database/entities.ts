import { AuthCode } from "../../modules/accounts/entities/authCode.entity";
import { Household } from "../../modules/accounts/entities/household.entity";
import { HouseholdInvitation } from "../../modules/accounts/entities/householdInvitation.entity";
import { HouseholdMember } from "../../modules/accounts/entities/householdMember.entity";
import { UserSession } from "../../modules/accounts/entities/session.entity";
import { User } from "../../modules/accounts/entities/user.entity";
import { AiCredential } from "../../modules/ai/entities/aiCredential.entity";
import { AiCreditAccount } from "../../modules/ai/entities/aiCreditAccount.entity";
import { AiCreditTransaction } from "../../modules/ai/entities/aiCreditTransaction.entity";
import { AiSetting } from "../../modules/ai/entities/aiSetting.entity";
import { AiUsageLog } from "../../modules/ai/entities/aiUsageLog.entity";
import { Item } from "../../modules/catalogue/entities/item.entity";
import { ItemCategory } from "../../modules/catalogue/entities/itemCategory.entity";
import { CookedFood } from "../../modules/food/entities/cookedFood.entity";
import { CookedFoodIngredient } from "../../modules/food/entities/cookedFoodIngredient.entity";
import { IdempotencyKey } from "../../modules/idempotency/entities/idempotencyKey.entity";
import { HouseholdInventory } from "../../modules/inventory/entities/householdInventory.entity";
import { InventoryTransaction } from "../../modules/inventory/entities/inventoryTransaction.entity";
import { ShoppingList } from "../../modules/lists/entities/shoppingList.entity";
import { ShoppingListItem } from "../../modules/lists/entities/shoppingListItem.entity";
import { Market } from "../../modules/markets/entities/market.entity";
import { Meal } from "../../modules/meals/entities/meal.entity";
import { MealIngredient } from "../../modules/meals/entities/mealIngredient.entity";
import { MealStep, MealStepPhoto } from "../../modules/meals/entities/mealStep.entity";
import { EmailDelivery } from "../../modules/notifications/entities/emailDelivery.entity";
import { Notification } from "../../modules/notifications/entities/notification.entity";
import { NotificationPreference } from "../../modules/notifications/entities/notificationPreference.entity";
import { ShoppingReminder } from "../../modules/notifications/entities/shoppingReminder.entity";
import { PriceHistory } from "../../modules/prices/entities/priceHistory.entity";
import { ShoppingTrip } from "../../modules/trips/entities/shoppingTrip.entity";
import { ShoppingTripItem } from "../../modules/trips/entities/shoppingTripItem.entity";
import { TripCorrection } from "../../modules/trips/entities/tripCorrection.entity";
import { TripItemPhoto } from "../../modules/trips/entities/tripItemPhoto.entity";
import { TripItemReview } from "../../modules/trips/entities/tripItemReview.entity";
import { TripServiceCharge, TripServiceItem } from "../../modules/trips/entities/tripService.entity";

/** Explicit list: globbing breaks under tsx (Backend Guide §9.1). */
export const entities = [
  Household,
  HouseholdMember,
  HouseholdInvitation,
  User,
  UserSession,
  AuthCode,
  IdempotencyKey,
  ItemCategory,
  Item,
  Market,
  Meal,
  MealIngredient,
  MealStep,
  MealStepPhoto,
  CookedFood,
  CookedFoodIngredient,
  ShoppingList,
  ShoppingListItem,
  ShoppingTrip,
  ShoppingTripItem,
  TripCorrection,
  TripItemPhoto,
  TripItemReview,
  TripServiceCharge,
  TripServiceItem,
  HouseholdInventory,
  InventoryTransaction,
  PriceHistory,
  Notification,
  EmailDelivery,
  NotificationPreference,
  ShoppingReminder,
  AiCredential,
  AiCreditAccount,
  AiCreditTransaction,
  AiSetting,
  AiUsageLog,
];
