import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";

import {
  forkStarter,
  listStarterCharacters,
  listStarterItems,
  listStarterScenes,
  type StarterKind,
} from "@/shared/storage/starterCatalogFork";
import { CHARACTER_KEYS } from "./useCharacters";
import { ITEM_KEYS, SCENE_ASSET_KEYS } from "./useAssets";

const STARTER_KEYS = {
  characters: ["starterCatalog", "characters"] as const,
  items: ["starterCatalog", "items"] as const,
  scenes: ["starterCatalog", "scenes"] as const,
};

export const useStarterCharacters = () =>
  useQuery({ queryKey: STARTER_KEYS.characters, queryFn: listStarterCharacters });

export const useStarterItems = () =>
  useQuery({ queryKey: STARTER_KEYS.items, queryFn: listStarterItems });

export const useStarterScenes = () =>
  useQuery({ queryKey: STARTER_KEYS.scenes, queryFn: listStarterScenes });

/** Fork 后同时失效官方清单与个人清单，副本立刻出现在“我的”里 */
const useForkStarter = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ kind, id }: { kind: StarterKind; id: string }) =>
      forkStarter(kind, id),
    onSuccess: () => {
      for (const queryKey of [
        STARTER_KEYS.characters,
        STARTER_KEYS.items,
        STARTER_KEYS.scenes,
        CHARACTER_KEYS.all,
        ITEM_KEYS.all,
        SCENE_ASSET_KEYS.all,
      ]) {
        qc.invalidateQueries({ queryKey });
      }
    },
  });
};

/** Fork 成功后跳到副本详情；失败时把存储层说的那句话原样告诉用户 */
export const useStarterFork = (kind: StarterKind, routeFor: (id: string) => string) => {
  const navigate = useNavigate();
  const mutation = useForkStarter();
  const [forkingId, setForkingId] = useState<string | null>(null);
  const fork = async (id: string) => {
    setForkingId(id);
    try {
      const newId = await mutation.mutateAsync({ kind, id });
      navigate(routeFor(newId));
    } catch (e) {
      alert(e instanceof Error ? e.message : "Fork 失败");
    } finally {
      setForkingId(null);
    }
  };
  return { fork, forkingId };
};
