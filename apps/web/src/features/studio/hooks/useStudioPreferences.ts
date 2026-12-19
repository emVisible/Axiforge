import { useSyncExternalStore } from "react";

import {
  getStudioPreferences,
  subscribeStudioPreferences,
  type StudioPreferences,
} from "@/shared/lib/studioPreferences";

/**
 * 读工作室偏好。数据层是「纯数据 + 订阅」，这一层只把它接进 React。
 */
export function useStudioPreferences(): StudioPreferences {
  return useSyncExternalStore(
    subscribeStudioPreferences,
    getStudioPreferences,
    getStudioPreferences,
  );
}
