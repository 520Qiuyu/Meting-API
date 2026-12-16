import type { AppPlatform } from './app.ts'

export type UserRole = 'admin' | 'user'

export interface CookieUserInfo {
    userId?: string | number | null
    nickname?: string
    avatarUrl?: string
    vipType?: number | string
    vipStage?: string
    vip_stage?: string
    isVip?: boolean
    isSvip?: boolean
    canPlayVip?: boolean
    canPlaySvip?: boolean
    svipType?: number | string
    membershipPending?: boolean
    [key: string]: unknown
}

/** 选号函数使用的最小 Cookie 形态，测试和请求上下文可用精简对象 */
export interface CookieSelectionCandidate {
    id?: string
    platform?: AppPlatform | string
    cookie?: string
    note?: string
    source?: string
    contributionKey?: string
    isActive?: boolean
    isValid?: boolean | null
    userInfo?: CookieUserInfo | null
    createdAt?: number | string
    updatedAt?: number | string
    fmPriority?: boolean
    [key: string]: unknown
}

export interface StoredCookie extends CookieSelectionCandidate {
    id: string
    platform: AppPlatform
    cookie: string
    note: string
    createdAt: number
    updatedAt: number
    createdBy: string
    isActive: boolean
    isValid: boolean | null
    validatedAt: number | null
    userInfo: CookieUserInfo | null
    validationError: string | null
    source: string
    contributionKey: string
    providerName: string
    contributionToken: string
    fmPriority?: boolean
    fmErrorCount?: number
    fmCooldownUntil?: number
    fmSuccessCount?: number
    requestSuccessCount?: number
    urlErrorCount?: number
    lastFailedSongmid?: string
    tencentVerificationSongmid?: string
    tencentCooldownUntil?: number
    tencentSliderCount?: number
    [key: string]: unknown
}

export interface CookieMetadata {
    source?: string
    contributionKey?: string
    legacyNote?: string
    providerName?: string
    contributionToken?: string
}

export interface CookieUpdateInput {
    cookie?: string
    note?: string
    source?: string
    contributionKey?: string
    providerName?: string
    contributionToken?: string
    isActive?: boolean
    isValid?: boolean | null
    validatedAt?: number | null
    userInfo?: CookieUserInfo | null
    validationError?: string | null
    fmPriority?: boolean
    [key: string]: unknown
}

export interface CookieFormatValidationResult {
    valid: boolean
    error?: string
}

export interface CookieValidationData {
    id: string
    isValid: boolean | null
    validatedAt: number | null
    userInfo: CookieUserInfo | null
    validationError: string | null
}

export interface StoreResult<T = undefined> {
    success: boolean
    error?: string
    validationError?: string
    data?: T
}

export interface OperationLog {
    id: string
    action: string
    details: string
    username: string
    timestamp: number
    ip: string
}

export interface LoginLock {
    lockedAt: number
    lockedUntil: number
    attempts: number
}

export interface UserRecord {
    username: string
    password: string
    role: UserRole
    createdAt: number
    createdBy?: string
    lastLogin?: number
    token?: string
    twoFactorEnabled?: boolean
    twoFactorSecret?: string
    twoFactorTempSecret?: string
}

export interface PublicUser {
    username: string
    role: UserRole
    createdAt: number
    lastLogin?: number
}

export interface AddUserInput {
    username: string
    password: string
    role?: UserRole
}

export interface UpdateUserInput {
    newUsername?: string
    password?: string
    role?: UserRole
}

export interface AuthenticatedUser {
    username: string
    role: UserRole
    token?: string
}

export interface AuthenticationResult extends StoreResult<AuthenticatedUser> {
    require2FA?: boolean
    locked?: boolean
    remainingMinutes?: number
}

export interface Setup2FAData {
    secret: string
    otpAuthUrl: string
}

export interface TwoFactorStatus {
    enabled: boolean
}

export interface StoreConfig {
    adminPath?: string
    webhookUrl?: string | null
    webhookEnabled?: boolean
    webhookContentType?: string
    webhookHeaders?: Record<string, string>
    webhookBodyTemplate?: string | null
    monitorEnabled?: boolean
    monitorInterval?: number
    qishuiSignerUrl?: string | null
    fmPriorityCookieIds?: Record<string, string>
}

export interface PublicStoreConfig {
    adminPath: string | null
    webhookUrl: string | null
    monitorEnabled: boolean
    monitorInterval: number
    qishuiSignerUrl: string | null
    fmPriorityCookieIds: Record<string, string>
}

export interface WebhookConfig {
    url: string | null
    enabled: boolean
    contentType: string
    headers: Record<string, string>
    bodyTemplate: string | null
}

export interface WebhookConfigInput {
    url?: string | null
    enabled?: boolean
    contentType?: string | null
    headers?: string | Record<string, string>
    bodyTemplate?: unknown
}

export interface MonitorConfig {
    enabled: boolean
    interval: number
}

export interface MonitorConfigInput {
    enabled?: boolean
    interval?: number | string
}

export interface MonitorLogRecord {
    id: string
    timestamp: number
    [key: string]: unknown
}

export interface MonitorLogInput {
    timestamp?: number
    [key: string]: unknown
}

export interface ApiLogRecord {
    id: string
    timestamp: number
    category: string
    method?: string
    path?: string
    status?: number
    code?: string
    platform?: string
    cookieId?: string
    error?: string
    [key: string]: unknown
}

export interface ApiLogInput {
    id?: string
    timestamp?: number
    category?: string
    method?: string
    path?: string
    status?: number
    code?: string
    platform?: string
    cookieId?: string
    error?: string
    [key: string]: unknown
}

export interface ApiTokenRecord {
    id: string
    name: string
    token: string
    permissions: string[]
    createdAt: number
    createdBy: string
    lastUsedAt: number | null
    usageCount: number
    [key: string]: unknown
}

export interface ApiTokenSummary {
    id: string
    name: string
    permissions: string[]
    createdAt: number
    createdBy: string
    lastUsedAt: number | null
    usageCount: number
}

export interface ApiTokenUpdateInput {
    name?: string
    permissions?: string[]
}

export interface ValidatedApiToken {
    valid: boolean
    tokenData?: ApiTokenRecord
}

export interface SecurityFileData {
    loginAttempts?: Record<string, number>
    lockedAccounts?: Record<string, LoginLock>
}
