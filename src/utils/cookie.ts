import store from "../store/index.ts";

/** 后台列表展示用的 Cookie 精简视图：截断 cookie、规范化来源与备注、附带 FM 优先标记 */
export const formatCookieForDisplay = cookie => {
  const {
    id,
    platform,
    createdAt,
    updatedAt,
    createdBy,
    isActive,
    isValid,
    validatedAt,
    userInfo,
    validationError,
    urlErrorCount,
    tencentSliderCount,
    requestSuccessCount,
    fmSuccessCount,
  } = cookie;
  const legacyContribution = String(cookie.note || "").startsWith("contribution:");
  const providerName = String(cookie.providerName || cookie.createdBy || "").trim();
  const note = legacyContribution ? `首页共享 · ${providerName || "匿名用户"}` : cookie.note;
  let cookiePreview = cookie.cookie;
  if (cookiePreview.length > 50) {
    cookiePreview = cookiePreview.substring(0, 50) + "...";
  }
  return {
    id,
    platform,
    cookiePreview,
    note,
    providerName,
    source: cookie.source || (legacyContribution ? "contribution" : "admin"),
    createdAt,
    updatedAt,
    createdBy,
    isActive,
    isValid,
    validatedAt,
    userInfo,
    validationError,
    urlErrorCount: urlErrorCount || 0,
    tencentSliderCount: Number(tencentSliderCount) || 0,
    requestSuccessCount: Number(requestSuccessCount) || 0,
    fmSuccessCount: Number(fmSuccessCount) || 0,
    fmPriority: store.getFmPriorityCookieId(platform) === id,
  };
};
