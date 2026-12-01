import type { ProjectBundle } from "./storage/records";
import { uuid } from "./storage/sqlite/rows";

/**
 * 角色 id 重映射（导入端把包内角色落到新库、拿到新 id 后改写全部引用）。
 *
 * 工程数据里指向角色的位置：指令的 `characterId`（say/show/hide/move）、
 * 条件与效果 `key` 的**每一个点号分段**、项目级 `codexScope` 与 `actors` 两个列表、
 * 以及 `roles[].characterRefId`。逐处硬编码会随指令集演进而漏改，故对 JSON 结构做一次遍历按字段名改写。
 *
 * **2026-10-01 复审补上两处（改前实测两处都漏，且都是静默的）**：
 * ① `key` 原先只重映射**第一个**点号分段。而 `relationship` 的键是**三段**的
 *    `charA.charB.field`——条件侧 `conditions.ts` 与效果侧 `applyEffects` 都按 `split(".")` 取
 *    `[charA, charB, field]`，于是 `charB` 保留**导出方机器上**的角色 id：
 *    导入后关系账本挂在一个不存在的角色下，而那条关系从此读写不到。
 *    实测：`char-1.char-2.trust` → `NEW1.char-2.trust`。
 * ② `actors`（`compiler.ts::extractActors` 里 `explicit` 优先，是作者可写的覆盖值）
 *    是存在 `narrativeData` 里的角色 id 列表，与已被重映射的 `codexScope` 完全同类，却没有分支。
 *    实测：`["char-1","char-2"]` 原样穿过。
 * 改法：分段**逐段**查表（`map` 里没有的分段原样保留）——
 * `flag`/`memory`/`state`/`codex` 的首段是命名空间而不是角色 id，
 * 而角色 id 是 UUID 或 slug，不会正好等于那些命名空间，所以逐段查表是安全的。
 */
export function remapCharacterIds(
  project: ProjectBundle,
  map: Readonly<Record<string, string>>,
): ProjectBundle {
  if (Object.keys(map).length === 0) return project;

  const idOf = (id: string): string => map[id] ?? id;
  /** 逐个点号分段查表重映射（`relationship` 的键有三段，见文件头） */
  const keyOf = (key: string): string =>
    key
      .split(".")
      .map((seg) => map[seg] ?? seg)
      .join(".");
  const walk = (value: unknown): unknown => {
    if (Array.isArray(value)) {
      return value.map((item) => (typeof item === "string" ? item : walk(item)));
    }
    if (!value || typeof value !== "object") return value;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (k === "characterId" && typeof v === "string") out[k] = idOf(v);
      else if (k === "key" && typeof v === "string") out[k] = keyOf(v);
      // `codexScope` 与 `actors` 都是角色 id 列表，语义完全相同，必须同一分支
      else if ((k === "codexScope" || k === "actors") && Array.isArray(v))
        out[k] = v.map((x) => (typeof x === "string" ? idOf(x) : x));
      else out[k] = walk(v);
    }
    return out;
  };

  return {
    ...project,
    nodes: project.nodes.map((n) => ({
      ...n,
      narrativeData: walk(n.narrativeData) as Record<string, unknown>,
    })),
    roles: project.roles.map((r) => ({ ...r, characterRefId: idOf(r.characterRefId) })),
    relations: project.relations
      ? {
          ...project.relations,
          pairs: project.relations.pairs.map((pair) => {
            const from = idOf(pair.from);
            const to = idOf(pair.to);
            return { ...pair, id: `${from}.${to}`, from, to };
          }),
        }
      : project.relations,
    world: project.world
      ? {
          ...project.world,
          places: project.world.places.map((place) => ({
            ...place,
            characterRefs: place.characterRefs.map(idOf),
            unlockCondition: walk(place.unlockCondition) as typeof place.unlockCondition,
          })),
        }
      : project.world,
    manuscript: project.manuscript
      ? {
          ...project.manuscript,
          chapters: project.manuscript.chapters.map((chapter) => ({
            ...chapter,
            ...(chapter.refs
              ? {
                  refs: chapter.refs.map((ref) =>
                    ref.kind === "character"
                      ? { ...ref, id: idOf(ref.id) }
                      : ref.kind === "relation"
                        ? { ...ref, id: keyOf(ref.id) }
                        : ref,
                  ),
                }
              : {}),
          })),
        }
      : project.manuscript,
  };
}

/** 世界志里的场景引用按导入后的新场景 id 改写。 */
export function remapWorldSceneRefs(
  project: ProjectBundle,
  map: Readonly<Record<string, string>>,
): ProjectBundle {
  if (!project.world || Object.keys(map).length === 0) return project;
  return {
    ...project,
    world: {
      ...project.world,
      places: project.world.places.map((place) => ({
        ...place,
        sceneRefs: place.sceneRefs.map((ref) => map[ref] ?? ref),
      })),
    },
  };
}

/** 稿本里的场景引用按导入后的新场景 id 改写；角色/关系引用由 `remapCharacterIds` 处理。 */
export function remapManuscriptSceneRefs(
  project: ProjectBundle,
  map: Readonly<Record<string, string>>,
): ProjectBundle {
  if (!project.manuscript || Object.keys(map).length === 0) return project;
  return {
    ...project,
    manuscript: {
      ...project.manuscript,
      chapters: project.manuscript.chapters.map((chapter) => ({
        ...chapter,
        ...(chapter.refs
          ? {
              refs: chapter.refs.map((ref) =>
                ref.kind === "scene" ? { ...ref, id: map[ref.id] ?? ref.id } : ref,
              ),
            }
          : {}),
      })),
    },
  };
}

/**
 * 节点与边的 id 重映射（导入端把包内的图落到**另一个工程**时必须换身份）。
 *
 * 为什么需要它：`project_nodes.id` 与 `project_edges.id` 在 DDL 里都是**全局**
 * `TEXT PRIMARY KEY`（不是 `(project_id, id)` 复合键）。`remapCharacterIds` 只换角色身份，
 * 节点与边原样插入 ⇒ 同一个 `.axsp` 在这台机器上导第二次时，第二条 INSERT 撞主键，
 * `saveNarrative` 的整批事务回滚，用户看到的是"导入失败"，而不是"导入了两份"。
 * （`MemoryStorageProvider` 只查同一次 payload 内的重复 id、跨工程不查，
 * 所以这条缺陷与它的判据都必须落在真 SQLite 上，否则内存宿主给的是假的绿。）
 *
 * 只动身份，不动内容：`editorData` / `narrativeData` 一字不改——图内部的跳转按 **Beat 标题**寻址
 * （ADR-016），节点 id 只存在于 `edges` 的两端，所以重映射必须**同时**改写边的
 * `source`/`target`；漏掉那一半就把"撞主键"换成了"边悬空"，而那比失败更安静。
 * id 取自存储行 id 的唯一权威 `rows.ts::uuid`，不在这里另造第二个生成器。
 */
export function remapNodeIds(project: ProjectBundle): ProjectBundle {
  const nodeIdMap = new Map<string, string>();
  const nodes = project.nodes.map((n) => {
    const next = { ...n, id: uuid() };
    nodeIdMap.set(n.id, next.id);
    return next;
  });
  const edges = project.edges.map((e) => ({
    ...e,
    id: uuid(),
    source: nodeIdMap.get(e.source) ?? e.source,
    target: nodeIdMap.get(e.target) ?? e.target,
  }));
  // choice 的 `to` 也是节点身份（编译器优先读脚本里的 options，而不是边）。
  // 只换边不换它，导入后的分支会指向导出方机器上的旧 id ⇒ 点选项没有下一拍。
  const remapChoice = (to: unknown): unknown =>
    typeof to === "string" ? (nodeIdMap.get(to) ?? to) : to;
  const remapNarrative = (narrativeData: Record<string, unknown>): Record<string, unknown> => {
    const script = narrativeData.script;
    const choices = narrativeData.choices;
    const nextScript = Array.isArray(script)
      ? script.map((item) => {
          if (!item || typeof item !== "object" || (item as { op?: unknown }).op !== "choice") {
            return item;
          }
          const options = (item as { options?: unknown }).options;
          if (!Array.isArray(options)) return item;
          return {
            ...item,
            options: options.map((option) =>
              option && typeof option === "object"
                ? { ...option, to: remapChoice((option as { to?: unknown }).to) }
                : option,
            ),
          };
        })
      : script;
    const nextChoices = Array.isArray(choices)
      ? choices.map((choice) =>
          choice && typeof choice === "object"
            ? {
                ...choice,
                target_node_id: remapChoice(
                  (choice as { target_node_id?: unknown }).target_node_id,
                ),
              }
            : choice,
        )
      : choices;
    const next: Record<string, unknown> = { ...narrativeData, script: nextScript };
    if (choices !== undefined) next.choices = nextChoices;
    return next;
  };
  return {
    ...project,
    nodes: nodes.map((n) => ({ ...n, narrativeData: remapNarrative(n.narrativeData) })),
    edges,
    manuscript: project.manuscript
      ? {
          ...project.manuscript,
          chapters: project.manuscript.chapters.map((chapter) => ({
            ...chapter,
            ...(chapter.beatId
              ? { beatId: nodeIdMap.get(chapter.beatId) ?? chapter.beatId }
              : {}),
          })),
        }
      : project.manuscript,
  };
}

/**
 * 指令里的素材 ref 重映射（导入端把包内的音频/背景落到接收方 ref 后改写）。
 *
 * `.axsp` 的素材表与脚本是同一份包里的两半：`collectAssetRefs` 把 `@bg` / `@bgm` / `@se` /
 * `@voice` 的本地 ref 收进资产表，导入侧 `saveAsset` 会得到一份新的 ref。若不回写这里，
 * 工程能导入、音频却指向导出方机器的旧文件名——表现是“声音没了但没有任何报错”。
 */
export function remapInstructionAssets(
  project: ProjectBundle,
  map: Readonly<Record<string, string>>,
): ProjectBundle {
  if (Object.keys(map).length === 0) return project;
  const refOf = (value: unknown): unknown =>
    typeof value === "string" ? (map[value] ?? value) : value;

  return {
    ...project,
    meta: {
      ...project.meta,
      coverImage: refOf(project.meta.coverImage) as string | null,
    },
    nodes: project.nodes.map((node) => {
      const script = (node.narrativeData as { script?: unknown }).script;
      if (!Array.isArray(script)) return node;
      return {
        ...node,
        narrativeData: {
          ...node.narrativeData,
          script: script.map((item) => {
            if (!item || typeof item !== "object") return item;
            const inst = item as Record<string, unknown>;
            if (inst.op === "bg") return { ...inst, image: refOf(inst.image) };
            if (inst.op === "bgm") return { ...inst, track: refOf(inst.track) };
            if (inst.op === "ambience") return { ...inst, track: refOf(inst.track) };
            if (inst.op === "se") return { ...inst, sound: refOf(inst.sound) };
            if (inst.op === "voice") return { ...inst, sound: refOf(inst.sound) };
            return item;
          }),
        },
      };
    }),
    world: project.world
      ? {
          ...project.world,
          pages: project.world.pages.map((page) => ({
            ...page,
            image: refOf(page.image) as string | null,
          })),
          places: project.world.places.map((place) => ({
            ...place,
            icon: refOf(place.icon) as string | null,
            ambience: refOf(place.ambience) as string | null,
            bgm: refOf(place.bgm) as string | null,
          })),
        }
      : project.world,
  };
}
