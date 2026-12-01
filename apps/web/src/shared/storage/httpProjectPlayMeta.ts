import { projectApi } from "@/shared/api/editor";

/** 关系/世界志/稿本都住在 play_meta；读改写集中在这一处，避免各写一份合并顺序。 */
export async function saveProjectPlayMeta(
  id: string,
  patch: Record<string, unknown>,
): Promise<void> {
  const current = await projectApi.get(id);
  await projectApi.update(id, {
    play_meta: { ...current.play_meta, ...patch },
  });
}
