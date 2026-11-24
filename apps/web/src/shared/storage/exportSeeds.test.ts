import { describe, expect, it } from "vitest";
import { packAxsp, unpackAxsp } from "@axiforge/editor-core";
import type { StoredCharacter } from "@axiforge/editor-core";
import { setApiBase } from "@/shared/api/client";
import { exportProjectAsAxsp } from "./index";
import { HttpStorageProvider } from "./httpStorageProvider";

/**
 * 官方示范作种子导出（构建期工具，非测试）。
 *
 * 默认跳过；显式开启时从**在线后端**导出公开示范作为 `.axsp` v2，落到
 * `apps/web/public/seeds/` 随前端资源一起打进桌面包。之所以复用应用自身的导出
 * 路径而不是另写一份映射：`ProjectResponse → ProjectBundle` 只允许有一处权威。
 *
 * 导出后必须再走 `attachPortraitToSeeds`：官方立绘现在随应用分发为 `/media/...` 直链，
 * 包里只写这条引用，并把上一版内嵌立绘的孤儿字节清掉——官方剧本导入因此不需要
 * 触碰本地素材落盘（桌面素材存储不可用时也不会卡在 `io`）。
 *
 * 用法（需后端在跑）：
 *   AXIFORGE_EXPORT_SEEDS=1 pnpm --filter @axiforge/web exec vitest run \
 *     src/shared/storage/exportSeeds.test.ts
 *
 * 只把已有包改成直链引用（不需要后端）：
 *   AXIFORGE_ATTACH_STARTER_PORTRAIT=1 pnpm --filter @axiforge/web exec vitest run \
 *     src/shared/storage/exportSeeds.test.ts
 */
const RUN = process.env.AXIFORGE_EXPORT_SEEDS === "1";
const ATTACH = process.env.AXIFORGE_ATTACH_STARTER_PORTRAIT === "1";
const API = process.env.AXIFORGE_API ?? "http://localhost:8000/api/v1";
const OUT_DIR = new URL("../../../public/seeds/", import.meta.url);
const PORTRAIT_REF = "/media/characters/yansha/neutral.png";
const CATALOG = new URL(
  "../../../../../content/starter-catalog/manifest.json",
  import.meta.url,
);
const EXPORTER_ID = "axiforge-seed-export";

interface CatalogCharacter {
  key: string;
  name: string;
  character_data?: { avatar?: Record<string, unknown> };
}

async function attachPortraitToSeeds(files: readonly string[]): Promise<void> {
  const { readFileSync, writeFileSync } = await import("node:fs");
  const catalog = JSON.parse(readFileSync(CATALOG, "utf8")) as {
    version: string;
    characters: CatalogCharacter[];
  };

  for (const file of files) {
    const bytes = new Uint8Array(readFileSync(new URL(file, OUT_DIR)));
    const unpacked = unpackAxsp(bytes);
    if (!unpacked.ok) throw new Error(`${file} 解包失败：${unpacked.error.code}`);

    let attached = false;
    const characters: StoredCharacter[] = unpacked.data.characters.map((c) => {
      const entry = catalog.characters.find(
        (e) =>
          c.catalogKey === e.key ||
          (c.authorId === "axiforge-official" && c.name === e.name),
      );
      if (!entry) return c;
      attached = true;
      const current = (c.characterData as { sprites?: Record<string, string> }).sprites;
      return {
        ...c,
        catalogKey: entry.key,
        catalogVersion: catalog.version,
        imagePath: PORTRAIT_REF,
        characterData: {
          ...c.characterData,
          sprites: { ...current, neutral: PORTRAIT_REF },
          ...(entry.character_data?.avatar ? { avatar: entry.character_data.avatar } : {}),
        },
      };
    });
    if (!attached) continue;

    // 只剩角色真正引用的素材：官方包改用直链后，旧的内嵌字节全是孤儿
    const referenced = new Set<string>();
    for (const c of characters) {
      if (c.imagePath) referenced.add(c.imagePath);
      const sprites = (c.characterData as { sprites?: Record<string, string> }).sprites;
      for (const ref of Object.values(sprites ?? {})) referenced.add(ref);
    }
    const assets = Object.fromEntries(
      Object.entries(unpacked.data.assets).filter(([ref]) => referenced.has(ref)),
    );

    const repacked = packAxsp({
      project: unpacked.data.project,
      characters,
      assets,
    });
    if (!repacked.ok) throw new Error(`${file} 重新打包失败：${repacked.error.code}`);
    writeFileSync(new URL(file, OUT_DIR), repacked.data);
    console.log(`[seeds] ${file} ← 官方立绘 ${PORTRAIT_REF} (${repacked.data.byteLength}B)`);
  }
}

// Node 里没有同源相对路径可解析，Provider 需要绝对基址
setApiBase(API);

describe.skipIf(!RUN)("示范作种子导出", () => {
  it("seed 响应即权威清单 → 逐包导出 → public/seeds/", async () => {
    const { existsSync, mkdirSync, writeFileSync } = await import("node:fs");

    const seeded = await fetch(`${API}/editor/projects/seed/showcase`, { method: "POST" });
    expect(seeded.ok, `播种示范作失败 ${seeded.status}`).toBe(true);
    // 播种端点自己返回 { projects: [{id, title}] }——以它为唯一清单，
    // 不走 discover（那会把库里其它 is_public 的历史测试工程一起灌进新用户首启）
    const payload = (await seeded.json()) as {
      projects: { id: string; title: string }[];
    };
    expect(payload.projects).toHaveLength(3);
    const projects = [...payload.projects].sort((a, b) =>
      a.title.localeCompare(b.title, "zh"),
    );

    mkdirSync(OUT_DIR, { recursive: true });
    const provider = new HttpStorageProvider(EXPORTER_ID);
    const files: string[] = [];
    for (let i = 0; i < projects.length; i += 1) {
      const packed = await exportProjectAsAxsp(provider, String(projects[i].id));
      if (!packed.ok) {
        console.error("[seeds] 导出失败", projects[i], packed.error);
      }
      expect(packed.ok, `${projects[i].title} 导出失败`).toBe(true);
      if (!packed.ok) return;
      expect([packed.data[0], packed.data[1]]).toEqual([0x50, 0x4b]);
      const name = `showcase-${i + 1}.axsp`;
      writeFileSync(new URL(name, OUT_DIR), packed.data);
      files.push(name);
      console.log(`[seeds] ${name} ← ${projects[i].title} (${packed.data.byteLength}B)`);
    }
    await attachPortraitToSeeds(files);
    // 教程包不由后端导出，但不能被这一轮的清单覆盖掉
    const manifestFiles = existsSync(new URL("tutorial-echo.axsp", OUT_DIR))
      ? ["tutorial-echo.axsp", ...files]
      : files;
    writeFileSync(new URL("manifest.json", OUT_DIR), JSON.stringify(manifestFiles, null, 2));
    expect(files).toEqual(["showcase-1.axsp", "showcase-2.axsp", "showcase-3.axsp"]);
  }, 180_000);
});

describe.skipIf(!ATTACH)("把官方立绘补进已分发的示范作", () => {
  it("逐包重写：本地 ref + 字节 + 官方目录身份（重复运行幂等）", async () => {
    const { readdirSync } = await import("node:fs");
    const files = readdirSync(OUT_DIR)
      .filter((file) => file.endsWith(".axsp"))
      .sort();
    await attachPortraitToSeeds(files);
  }, 120_000);
});
