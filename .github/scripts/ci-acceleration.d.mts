export interface RepositoryRef {
  readonly full_name: string
}

export interface ReviewUser {
  readonly login?: string
  readonly id?: number
  readonly type?: string
}

export interface PullRequest {
  readonly state?: string
  readonly number?: number
  readonly base?: { readonly ref?: string }
  readonly user?: ReviewUser
  readonly head?: {
    readonly sha?: string
    readonly repo?: RepositoryRef | null
  }
  readonly labels?: readonly { readonly name?: string }[]
}

export interface PullRequestReview {
  readonly id?: number
  readonly user?: ReviewUser
  readonly state?: string
  readonly commit_id?: string
  readonly body?: string
  readonly submitted_at?: string
}

export interface ReferencedWorkflow {
  readonly path?: string
  readonly sha?: string
}

export interface WorkflowRun {
  readonly id?: number
  readonly workflow_id?: number
  readonly name?: string
  readonly display_title?: string
  readonly event?: string
  readonly head_sha?: string
  readonly head_branch?: string
  readonly status?: string
  readonly conclusion?: string | null
  readonly created_at?: string
  readonly updated_at?: string
  readonly run_number?: number
  readonly run_attempt?: number
  readonly path?: string
  readonly referenced_workflows?: readonly ReferencedWorkflow[] | null
  readonly head_repository?: RepositoryRef | null
}

export interface WorkflowContentFile {
  readonly type: string
  readonly sha?: string
  readonly content?: string
}

export interface WorkflowContentResponse {
  readonly data?: WorkflowContentFile | readonly WorkflowContentFile[]
}

export interface AzureJob {
  readonly name?: string
  readonly conclusion?: string | null
}

export interface AzureWorkflowRun {
  readonly id?: number
  readonly status?: string
  readonly run_attempt?: number
}

export interface TrustedReviewContext {
  readonly repository: RepositoryRef
  readonly pullNumber: number
  readonly headSha: string
  readonly workflowRunUrl?: string
  readonly workflowRunUrls?: readonly string[]
}

export interface CiRequestedInput {
  readonly runAttempt: number
  readonly hasRunCiLabel: boolean
}

export interface AuthorizationResult {
  readonly authorized: boolean
  /** Always the inverse of authorized; retained for callers that consume the result directly. */
  readonly failJob: boolean
  readonly reason: string
}

export interface ProfileReviewAuthorizationInput {
  readonly owner: string
  readonly repo: string
  readonly repository: RepositoryRef
  readonly defaultBranch: string
  readonly headSha: string
  readonly pullNumber: number
  readonly review: PullRequestReview
  readonly reviewRun: WorkflowRun
}

export interface ProfileReviewAuthorizationResult {
  readonly authorized: boolean
  readonly reason: string
}

export interface GetContentRequest {
  readonly owner: string
  readonly repo: string
  readonly path: string
  readonly ref: string
}

export interface ListPullRequestsAssociatedWithCommitRequest {
  readonly owner: string
  readonly repo: string
  readonly commit_sha: string
  readonly per_page: number
}

export interface GetPullRequestRequest {
  readonly owner: string
  readonly repo: string
  readonly pull_number: number
}

export interface ListPullRequestReviewsRequest extends GetPullRequestRequest {
  readonly per_page: number
}

export interface ListWorkflowRunsRequest {
  readonly owner: string
  readonly repo: string
  readonly workflow_id: string
  readonly head_sha?: string
  readonly status?: string
  readonly per_page: number
}

export interface GetWorkflowRunRequest {
  readonly owner: string
  readonly repo: string
  readonly run_id: number
}

export interface GetWorkflowRequest {
  readonly owner: string
  readonly repo: string
  readonly workflow_id: string
}

export type NamedRequest<TRequest> = ((request: TRequest) => Promise<unknown>) & {
  readonly name: string
}

export interface ListPullRequestCommitsRequest extends GetPullRequestRequest {
  readonly per_page: number
}

export interface CompareCommitsRequest {
  readonly owner: string
  readonly repo: string
  readonly basehead: string
}

export interface ListCommitStatusesRequest {
  readonly owner: string
  readonly repo: string
  readonly ref: string
  readonly per_page: number
}

export interface CommitStatus {
  readonly id?: number
  readonly context?: string
  readonly state?: string
  readonly description?: string | null
  readonly target_url?: string | null
  readonly created_at?: string
  readonly creator?: ReviewUser | null
}

export interface PaginatedRequestParameters {
  readonly owner: string
  readonly repo: string
  readonly per_page: number
  readonly commit_sha?: string
  readonly pull_number?: number
  readonly workflow_id?: string
  readonly head_sha?: string
  readonly status?: string
  readonly ref?: string
}

export type PaginatedRequest =
  | NamedRequest<ListPullRequestsAssociatedWithCommitRequest>
  | NamedRequest<ListPullRequestReviewsRequest>
  | NamedRequest<ListWorkflowRunsRequest>
  | NamedRequest<ListPullRequestCommitsRequest>
  | NamedRequest<ListCommitStatusesRequest>

export interface GitHubLike {
  readonly rest: {
    readonly repos: {
      getContent: (request: GetContentRequest) => Promise<WorkflowContentResponse>
      listPullRequestsAssociatedWithCommit: NamedRequest<ListPullRequestsAssociatedWithCommitRequest>
      /** Required only to prove a carried-forward size-only partial review. */
      compareCommitsWithBasehead?: (request: CompareCommitsRequest) => Promise<{
        readonly data: {
          readonly status?: string
          readonly behind_by?: number
          readonly merge_base_commit?: { readonly sha?: string }
        }
      }>
      /** Required only to prove a carried-forward size-only partial review. */
      listCommitStatusesForRef?: NamedRequest<ListCommitStatusesRequest>
    }
    readonly pulls: {
      get: (request: GetPullRequestRequest) => Promise<{ readonly data: PullRequest }>
      listReviews: NamedRequest<ListPullRequestReviewsRequest>
      /** Required only to prove a carried-forward size-only partial review. */
      listCommits?: NamedRequest<ListPullRequestCommitsRequest>
    }
    readonly actions: {
      listWorkflowRuns: NamedRequest<ListWorkflowRunsRequest>
      getWorkflowRun: (request: GetWorkflowRunRequest) => Promise<{ readonly data: WorkflowRun }>
      getWorkflow: (request: GetWorkflowRequest) => Promise<{
        readonly data: { readonly id?: number; readonly path?: string; readonly state?: string }
      }>
    }
  }
  paginate: (request: PaginatedRequest, parameters: PaginatedRequestParameters) => Promise<unknown[]>
  request?: (
    route: string,
    parameters?: Record<string, unknown>,
  ) => Promise<{ readonly data: unknown }>
}

export interface CoreLike {
  setFailed: (message: string) => void
  info?: (message: string) => void
}

export interface SizePartialCiException {
  readonly pullNumber: number
  readonly reason: string
}

export const CI_ACCELERATION_HELPER_PATH: string
export const REVIEW_LEDGER_MARKER_PREFIX: string
export const REVIEW_LEDGER_HEADING: string
export const TRUSTED_REVIEW_AUTHOR: string
export const TRUSTED_REVIEW_AUTHOR_ID: number
export const TRUSTED_REVIEW_AUTHOR_TYPE: string
export const DEPENDABOT_LOGIN: string
export const TRUSTED_REVIEW_WORKFLOW_ID: number
export const TRUSTED_OPENROUTER_CALLER_PATH: string
export const TRUSTED_RECOVERY_WORKFLOW_PATH: string
export const TRUSTED_RECOVERY_WORKFLOW_BLOB_SHA: string
export const TRUSTED_REUSABLE_REVIEW_WORKFLOW: string
export const TRUSTED_REUSABLE_REVIEW_WORKFLOW_SHA: string
export const TRUSTED_PROFILE_CONSUMER_OWNER: string
export const TRUSTED_PROFILE_CONSUMER_REPO: string
export const TRUSTED_PROFILE_CONSUMER_PATH: string
export const PROFILE_CONSUMER_MAX_BYTES: number
export const TRUSTED_LEGACY_AZURE_SOURCE_WORKFLOW_BLOB_SHA: string
export const TRUSTED_STAGED_AZURE_SOURCE_WORKFLOW_BLOB_SHAS: ReadonlySet<string>
/** Temporary allowlist; remove each entry after its PR merges. Empty since #880 merged. */
export const SIZE_PARTIAL_CI_EXCEPTIONS: readonly SizePartialCiException[]
export const OPENROUTER_FIRST_PASS_STATUS_CONTEXT: string
export const OPENROUTER_FIRST_PASS_CARRIED_FORWARD_DESCRIPTION: string
export const EXPENSIVE_AZURE_JOB_NAMES: ReadonlySet<string>
export const REQUIRED_EXPENSIVE_AZURE_JOB_NAMES: ReadonlySet<string>
export const REQUIRED_AZURE_CONTROLLER_JOB_NAMES: ReadonlySet<string>

export function classifyAzureControllerSourceJobs(
  jobs: readonly AzureJob[],
  runConclusion: string | null | undefined,
): { readonly legacy: boolean; readonly failed: readonly string[]; readonly ready: boolean }
export function azureControllerPrResultSuccess(input: {
  readonly newerConclusion?: string | null
  readonly legacyResult: boolean
  readonly legacyGateSuccess: boolean
  readonly sourceReady: boolean
  readonly deployResult: string | undefined
  readonly dastResult: string | undefined
}): boolean
export function azureSourceWorkflowBlobAllowed(
  headFile: WorkflowContentResponse | undefined,
  defaultBranchFile: WorkflowContentResponse | undefined,
  legacyBackstop?: boolean,
  stagedBlobShas?: ReadonlySet<string>,
): boolean
export function azureSourceCheckExternalId(runId: number, runAttempt: number): string
export function azureSourceCheckIsNewer(
  check: { readonly external_id?: string | null },
  runId: number,
  runAttempt: number,
): boolean
export function newestAzureSourceCheck<T extends {
  readonly external_id?: string | null
  readonly status?: string | null
  readonly conclusion?: string | null
}>(checks: readonly T[]): T | undefined
export function sourceWorkflowHasLegacyClose(source: string): boolean
export function sourceWorkflowHasLegacyDeploy(source: string): boolean
export function previewDeploymentSkipReason(
  pullRequest: PullRequest,
  input: {
    readonly repository: RepositoryRef
    readonly defaultBranch: string
    readonly expectedHeadSha: string
  },
): string | undefined
export function productionDeploymentSkipReason(
  liveHeadSha: string | undefined,
  expectedHeadSha: string,
): string | undefined

export function workflowRunUrl(owner: string, repo: string, runId: number): string
export function parseWorkflowRunIdFromUrl(url: string): number | undefined
export function terminalSameRepositoryWorkflowRunUrl(
  review: PullRequestReview,
  repository: RepositoryRef,
): string | undefined
export function newestWorkflowRun(runs: readonly WorkflowRun[]): WorkflowRun | undefined
export function exactHeadBotReview(review: PullRequestReview, headSha: string): boolean
export function reviewReferencesAuthoritativeRun(review: PullRequestReview, workflowRunUrl: string): boolean
export function findTrustedCleanReview(
  reviews: readonly PullRequestReview[],
  context: TrustedReviewContext,
): PullRequestReview | undefined
export function reviewRunSkipReason(workflowRun: WorkflowRun, repository: RepositoryRef): string | undefined
export function reviewDispatchRunSkipReason(workflowRun: WorkflowRun, repository: RepositoryRef): string | undefined
export function workflowBlobMatchesDefaultBranch(
  headFile: WorkflowContentResponse | undefined,
  defaultBranchFile: WorkflowContentResponse | undefined,
): boolean
export function azureRunSkipReason(workflowRun: WorkflowRun): string | undefined
export function pullRequestSkipReason(
  pullRequest: PullRequest,
  repository: RepositoryRef,
  expectedHeadSha: string,
): string | undefined
export function isDependabotPullRequest(pullRequest: PullRequest): boolean
export function isCiRequested(input: CiRequestedInput): boolean
export function ledgerWorkflowRunUrlsFromReview(
  review: PullRequestReview,
  context: { readonly repository: RepositoryRef; readonly pullNumber: number; readonly headSha: string },
): readonly string[]
export function collectProvenanceReviewRuns(
  github: GitHubLike,
  input: {
    readonly owner: string
    readonly repo: string
    readonly repository: RepositoryRef
    readonly defaultBranch: string
    readonly expectedHeadSha: string
    readonly pullNumber: number
    readonly reviews: readonly PullRequestReview[]
    readonly allowDispatch?: boolean
  },
): Promise<{
  readonly provenanceReviewRuns: WorkflowRun[]
  readonly defaultCaller: WorkflowContentResponse | undefined
  readonly error: string | undefined
}>
export function sizePartialCiException(
  pullNumber: number | undefined,
  exceptions?: readonly SizePartialCiException[],
): SizePartialCiException | undefined
export function sizeOnlyPartialReview(
  review: PullRequestReview,
  context: { readonly repository: RepositoryRef; readonly pullNumber: number },
): { readonly commitId: string; readonly workflowRunUrl: string } | undefined
export function isAllowlistedSizePartialReview(
  review: PullRequestReview,
  context: {
    readonly repository: RepositoryRef
    readonly pullNumber: number
    readonly exceptions?: readonly SizePartialCiException[]
  },
): boolean
export function authorizeExactHeadPullRequest(
  github: GitHubLike,
  core: CoreLike,
  input: {
    readonly owner: string
    readonly repo: string
    readonly repository: RepositoryRef
    readonly defaultBranch: string
    readonly eventPr: PullRequest
    readonly runAttempt: number
    readonly sizePartialCiExceptions?: readonly SizePartialCiException[]
  },
): Promise<AuthorizationResult>
export function authorizeReviewProfile(
  github: GitHubLike,
  input: ProfileReviewAuthorizationInput,
): Promise<ProfileReviewAuthorizationResult>
export function isExpensiveAzureJob(job: AzureJob): boolean
export function hasOnlySkippedExpensiveAzureJobs(jobs: readonly AzureJob[]): boolean
export function hasActiveOrRealAzureWork(
  runs: readonly AzureWorkflowRun[],
  jobLists: ReadonlyMap<number, readonly AzureJob[]>,
): boolean
