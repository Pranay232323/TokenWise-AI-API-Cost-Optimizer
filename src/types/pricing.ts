import type { ProviderId, TaskType } from "@/types/workload";

export type PricingStatus =
  | "verified"
  | "unavailable"
  | "unknown"
  | "not_applicable";

export type ModelAvailabilityStatus =
  | "active"
  | "deprecated"
  | "enterprise_only"
  | "self_hosted";

export type ModelQualityTier = "frontier" | "balanced" | "economy";

export interface ModelPricingRecord {
  providerId: ProviderId;
  modelId: string;
  displayName: string;
  inputPricePer1M: number | null;
  outputPricePer1M: number | null;
  cachedInputPricePer1M: number | null;
  batchInputPricePer1M: number | null;
  batchOutputPricePer1M: number | null;
  currency: "USD";
  pricingUnit: "per_1M_tokens";
  effectiveDate: string | null;
  lastVerifiedDate: string;
  officialSourceUrl: string;
  availabilityStatus: ModelAvailabilityStatus;
  pricingStatus: PricingStatus;
  statusReason?: string;
  cacheSupportNote: string;
  batchSupportNote: string;
  qualityTier: ModelQualityTier;
  supportedTaskTypes: readonly TaskType[];
  tieredPricingNote?: string;
}

export interface PricingCatalogMetadata {
  catalogVersion: string;
  lastVerifiedDate: string;
  currency: "USD";
  pricingUnit: "per_1M_tokens";
}
