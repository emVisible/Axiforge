import type {
  CharacterRef,
  RelationChange,
  RelationsMeta,
  RuntimeVariables,
} from "@axiforge/core";
import { PLAYER_RELATION_REF, relationBandLabel } from "@axiforge/core";
import { HeartHandshake } from "lucide-react";
import { getImageUrl } from "@/shared/lib/imageUrl";

interface PlayerRelationPanelProps {
  relations: RelationsMeta | null;
  characters: readonly CharacterRef[];
  relationships: RuntimeVariables["relationships"];
  events?: readonly RelationChange[];
  onClose: () => void;
}

const PLAYER_ALIASES = [PLAYER_RELATION_REF, "玩家", "你"];

function findBucket(
  relationships: RuntimeVariables["relationships"],
  from: string,
  to: string,
  characters: readonly CharacterRef[],
): Record<string, unknown> | null {
  const nameOf = (ref: string) =>
    characters.find((character) => character.id === ref)?.name;
  const fromCandidates = [from, nameOf(from)].filter((v): v is string => !!v);
  const toCandidates = [to, nameOf(to)].filter((v): v is string => !!v);
  for (const a of fromCandidates) {
    for (const b of toCandidates) {
      const bucket = relationships?.[a]?.[b];
      if (bucket) return bucket;
    }
  }
  return null;
}

export default function PlayerRelationPanel({
  relations,
  characters,
  relationships,
  events = [],
  onClose,
}: PlayerRelationPanelProps) {
  const nameOf = (ref: string) => {
    if (PLAYER_ALIASES.includes(ref)) return "你";
    return characters.find((character) => character.id === ref)?.name ?? ref;
  };
  const imageOf = (ref: string) =>
    characters.find((character) => character.id === ref)?.imagePath ?? null;
  const playerPairs = relations?.pairs.filter(
    (pair) => pair.from === PLAYER_RELATION_REF || pair.to === PLAYER_RELATION_REF,
  );
  const shownPairs = playerPairs?.length ? playerPairs : relations?.pairs ?? [];

  return (
    <div
      className="absolute inset-0 z-50 flex animate-fade-in flex-col bg-black/95 backdrop-blur-sm"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="flex items-center justify-between border-b border-white/5 p-6">
        <div>
          <h2 className="flex items-center gap-2 text-sm tracking-wider text-white/60">
            <HeartHandshake className="h-4 w-4" strokeWidth={1.75} />
            关系
          </h2>
          <p className="mt-1 text-2xs text-white/50">
            只展示作者定义的关系；词是作者给的，不是系统推断的。
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-sm text-white/50 hover:text-white/70"
        >
          关闭
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-6">
        {!relations || shownPairs.length === 0 ? (
          <p className="py-20 text-center text-sm text-white/50">
            这部作品还没有关系页。
          </p>
        ) : (
          <div className="mx-auto grid max-w-3xl gap-3 sm:grid-cols-2">
            {shownPairs.map((pair) => {
              const fromPlayer = pair.from === PLAYER_RELATION_REF;
              const otherRef = fromPlayer ? pair.to : pair.from;
              const bucket = findBucket(relationships, pair.from, pair.to, characters);
              const imagePath = imageOf(otherRef);
              return (
                <article
                  key={pair.id}
                  className="rounded-xl border border-white/8 bg-white/[0.025] p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/[0.04] text-sm text-white/50">
                      {imagePath ? (
                        <img
                          src={getImageUrl(imagePath) ?? undefined}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        nameOf(otherRef).slice(0, 1)
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-sm text-white/80">{nameOf(otherRef)}</h3>
                      <p className="text-2xs text-white/50">
                        {fromPlayer ? "你对 TA" : "TA 对你"}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 space-y-2">
                    {relations.dimensions.map((dimension) => {
                      const raw = bucket?.[dimension.id];
                      const value =
                        typeof raw === "number"
                          ? raw
                          : pair.initial[dimension.id] ?? dimension.default;
                      const band = relationBandLabel(dimension, value);
                      return (
                        <div
                          key={dimension.id}
                          className="flex items-center justify-between rounded-lg bg-white/[0.025] px-2.5 py-1.5 text-2xs"
                        >
                          <span className="text-white/50">{dimension.label}</span>
                          <span className="text-white/70">{band ?? "—"}</span>
                        </div>
                      );
                    })}
                  </div>
                  {(() => {
                    const latest = [...events]
                      .reverse()
                      .find((event) => event.from === pair.from && event.to === pair.to);
                    if (!latest) return null;
                    const label =
                      relations.dimensions.find((dimension) => dimension.id === latest.field)
                        ?.label ?? latest.field;
                    return (
                      <p className="mt-3 text-2xs text-white/60">
                        最近：{label} {latest.delta > 0 ? "+" : ""}
                        {latest.delta}
                        {latest.clamped ? "（已按范围截断）" : ""}
                      </p>
                    );
                  })()}
                  {pair.notes && (
                    <p className="mt-3 border-l border-white/10 pl-2 text-2xs leading-relaxed text-white/50">
                      {pair.notes}
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
