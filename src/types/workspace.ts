import type { ValidatedWorkload } from "@/types/workload";

export interface CloudWorkspaceSummary {
  id: string;
  name: string;
  catalogVersion: string;
  lastVerifiedDate: string;
  workloadCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CloudWorkspaceDetail {
  id: string;
  name: string;
  catalogVersion: string;
  lastVerifiedDate: string;
  createdAt: string;
  updatedAt: string;
  workloads: ValidatedWorkload[];
}

export interface SharedReportMeta {
  id: string;
  workspaceId: string;
  reportTitle: string;
  tokenPrefix: string;
  catalogVersion: string;
  catalogVerifiedDate: string;
  createdAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
  isRevoked: boolean;
  isExpired: boolean;
}

export type PublicSharedReportResult =
  | {
      status: "valid";
      reportTitle: string;
      workloads: ValidatedWorkload[];
      catalogVersion: string;
      catalogVerifiedDate: string;
      createdAt: string;
      expiresAt: string | null;
    }
  | {
      status: "not_found" | "revoked" | "expired";
    };
