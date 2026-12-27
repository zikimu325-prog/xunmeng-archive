import type { ArchiveDataset, QuickEntityRef } from '../types/world';

/**
 * 构建全局双向链接 [[词条名]] 解析索引
 * 独立于 src/data/index.ts 以便公开版构建时彻底 Tree-Shake 掉创作者密级源数据
 */
export function buildEntityLookup(
  dataset: ArchiveDataset
): Map<string, QuickEntityRef> {
  const map = new Map<string, QuickEntityRef>();

  for (const lore of dataset.loreEntries) {
    map.set(lore.title, { kind: 'lore', id: lore.id });
    map.set(lore.code, { kind: 'lore', id: lore.id });
  }

  for (const fac of dataset.factions) {
    map.set(fac.name, { kind: 'faction', id: fac.id });
    if (fac.westernProperName) {
      map.set(fac.westernProperName, { kind: 'faction', id: fac.id });
    }
  }

  for (const worldMap of dataset.maps) {
    for (const marker of worldMap.markers) {
      map.set(marker.name, { kind: 'marker', id: marker.id, mapId: worldMap.id });
      const shortName = marker.name.split(/[（(·]/)[0].trim();
      if (shortName && !map.has(shortName)) {
        map.set(shortName, { kind: 'marker', id: marker.id, mapId: worldMap.id });
      }
      if (marker.westernName) {
        map.set(marker.westernName, { kind: 'marker', id: marker.id, mapId: worldMap.id });
      }
    }
  }

  for (const char of dataset.characters) {
    map.set(char.name, { kind: 'character', id: char.id });
    if (char.alias) {
      map.set(char.alias, { kind: 'character', id: char.id });
    }
    if (char.symbolName) {
      map.set(char.symbolName, { kind: 'character', id: char.id });
    }
    if (char.archiveCode) {
      map.set(char.archiveCode, { kind: 'character', id: char.id });
    }
  }

  return map;
}
