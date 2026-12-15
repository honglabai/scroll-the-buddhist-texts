export interface FeatureFlags {
  aiStudy: boolean;
  sync: boolean;
  premium: boolean;
  publicComments: boolean;
}

export function getFeatureFlags(): FeatureFlags {
  const isDev =
    typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';
  const hasAiGateway = Boolean(process.env.EXPO_PUBLIC_AI_GATEWAY_URL?.trim());
  const aiStudyFlag = process.env.EXPO_PUBLIC_FEATURE_AI_STUDY;

  return {
    // Only expose the AI tab in production when a real gateway is configured or explicitly enabled
    aiStudy:
      aiStudyFlag === 'false'
        ? false
        : aiStudyFlag === 'true'
          ? true
          : hasAiGateway || isDev,
    sync: process.env.EXPO_PUBLIC_FEATURE_SYNC === 'true',
    premium: process.env.EXPO_PUBLIC_FEATURE_PREMIUM === 'true',
    publicComments: process.env.EXPO_PUBLIC_FEATURE_PUBLIC_COMMENTS === 'true',
  };
}
