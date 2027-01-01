'use strict';
/* 村民的家。洛克住帳篷，店員住店裡，其他 13 位各有一間。
   at 想蓋的位置（已經有人蓋東西就往旁邊找空地，見 island.js 的 placeHomes）
   out 外觀：[大小, 牆面, [零件, x, y, 顏色]…]，寫法跟 house.js 一樣
   room 裡面：[地板, 壁紙, [家具, x, y, 方向]…]，寫法跟 room.js 一樣，作物寫成 ['crop', x, y, 0, 哪一種]，魚缸最後面是養的魚 */
const ABODE = (() => {
  const LIST = {
    /* ---------- 城堡前面 ---------- */
    土豆: { at: [159, -39],
      out: ['s', 'plaster', ['thatch', 0, -28], ['vine', -22, -4], ['archdoor', 0, -3, 'yellow'], ['window', -16, -14], ['window', 16, -14], ['flowerbox', -16, -8], ['flowerbox', 16, -8], ['path', 0, 32], ['garden', -24, 15], ['garden', -24, 30], ['planter', 20, 14], ['planter', 30, 14], ['gnome', 24, 28]],
      room: ['oak', 'leaf', ['window', 1, -3], ['garland', 4, -2], ['bed', 0, 0], ['drawers', 1, 0], ['vase', 1, 0], ['table', 4, 0], ['crop', 4, 0, 0, 'strawberry'], ['vase', 5, 0], ['plant', 6, 0], ['plant', 7, 0], ['rug', 3, 2], ['sidetable', 6, 3], ['crop', 6, 3, 0, 'sunflower'], ['stool', 5, 3], ['plant', 0, 4], ['plant', 7, 4]] },
    雪球: { at: [153, -36],
      out: ['s', 'pink', ['bigroof', 0, -30, 'pink'], ['roundwin', 0, -37], ['door', 0, -6, 'red'], ['window', -17, -15], ['window', 17, -15], ['wreath', 0, -17], ['path', 0, 32], ['mailbox', -14, 24], ['mailbox', -26, 26], ['mailbox', -36, 23], ['crop', 17, 17, 0, 'carrot'], ['crop', 24, 20, 0, 'carrot'], ['lamp', 34, 31]],
      room: ['carpet', 'flower', ['window', 1, -3], ['portrait', 3, -2], ['portrait', 4, -2], ['clock', 6, -2], ['bed', 0, 0], ['desk', 3, 0], ['lantern', 4, 0], ['shelf', 5, 0], ['drawers', 7, 0], ['tablelamp', 7, 0], ['table', 4, 3], ['crop', 4, 3, 0, 'carrot'], ['crop', 5, 3, 0, 'carrot'], ['stool', 3, 3], ['mat', 1, 1], ['plant', 0, 5]] },
    楓糖: { at: [157, -30],
      out: ['m', 'wood', ['aframe', 0, -36, 'red'], ['roundwin', 0, -48], ['archdoor', 0, -3, 'yellow'], ['widewin', -23, -17], ['widewin', 23, -17], ['flags', 0, -28], ['path', 0, 32], ['stump', -36, 28], ['planter', -26, 12], ['barrel', 40, 20], ['planter', 28, 14], ['oillamp', 13, -20]],
      room: ['logs', 'wood', ['window', 1, -3], ['picture', 4, -3], ['portrait', 6, -2], ['picture', 7, -3], ['picture', 8, -2], ['sled', 10, -3], ['bed', 0, 0], ['crate', 1, 0], ['lantern', 1, 0], ['bookshelf', 4, 0], ['drawers', 7, 0], ['vase', 7, 0], ['floorlamp', 9, 0], ['plaidrug', 4, 3], ['logtable', 2, 4], ['vase', 2, 4], ['logstool', 1, 4], ['crate', 10, 5], ['crate', 9, 6], ['plant', 0, 7]] },
    波波: { at: [151, -29],
      out: ['s', 'white', ['dome', 0, -28, 'violet'], ['starlamp', 0, -50], ['door', 0, -6, 'blue'], ['roundwin', -17, -14], ['roundwin', 17, -14], ['path', 0, 32], ['bench', 24, 30], ['planter', -20, 14], ['lamp', -28, 28]],
      room: ['dark', 'star', ['window', 1, -3], ['scroll', 4, -3], ['walllamp', 6, -2], ['bed', 0, 0], ['sidetable', 1, 0], ['lantern', 1, 0], ['romestand', 3, 0], ['crop', 3, 0, 0, 'starflower'], ['floorlamp', 5, 0], ['shelf', 7, 0], ['bluerug', 2, 2], ['desk', 5, 4], ['tablelamp', 6, 4], ['stool', 4, 4], ['plant', 0, 5]] },
    蛤蜊婆婆: { at: [158, -23],
      out: ['s', 'stone', ['bigroof', 0, -30, 'blue'], ['smoker', 17, -42], ['door', 0, -6, 'blue'], ['window', -17, -15], ['window', 17, -15], ['flowerbox', -17, -9], ['path', 0, 32], ['bench', -24, 30], ['planter', 22, 14], ['barrel', 30, 26]],
      room: ['white', 'stripe', ['window', 1, -3], ['picture', 5, -2], ['logbed', 0, 0], ['drawers', 1, 0], ['tablelamp', 1, 0], ['wardrobe', 3, 0], ['fireplace', 6, 0], ['fur', 3, 2], ['armchair', 5, 2, 3], ['stool', 3, 3], ['bear', 2, 0], ['sidetable', 7, 3], ['vase', 7, 3], ['plant', 0, 5]] },
    盾盾: { at: [169, -38],
      out: ['m', 'ashlar', ['crenel', 0, -36], ['tower', 32, -3], ['cone', 32, -88, 'blue'], ['archdoor', 0, -3, 'red'], ['archwin', -24, -15], ['crest', 0, -24], ['path', 0, 32], ['lamp', -20, 28], ['lamp', 20, 28], ['doghouse', -40, 20]],
      room: ['stone', 'brick', ['window', 1, -3], ['banner', 4, -3], ['clock', 6, -2], ['banner', 7, -3], ['bed', 0, 0], ['drawers', 1, 0], ['lantern', 1, 0], ['armor', 4, 0], ['armor', 7, 0], ['wardrobe', 9, 0], ['plaidrug', 4, 2], ['table', 4, 5], ['lantern', 5, 5], ['chair', 3, 5, 1], ['crate', 10, 4], ['firewood', 0, 6]] },
    老錨: { at: [174, -30],
      out: ['m', 'log', ['logroof', 0, -36, 'blue'], ['roundwin', 0, -44], ['logporch', 0, 3], ['logdoor', 0, -3], ['roundwin', -24, -14], ['roundwin', 24, -14], ['oillamp', 13, -18], ['path', 0, 32], ['barrel', -40, 26], ['barrel', -29, 30], ['bench', 36, 30]],
      room: ['logs', 'log', ['window', 1, -3], ['picture', 4, -2], ['clock', 6, -2], ['picture', 7, -2], ['walllamp', 10, -2], ['logbed', 0, 0], ['crate', 1, 0], ['lantern', 1, 0], ['ironstove', 10, 0], ['crate', 7, 0], ['tankS', 7, 0, 0, [{ k: 'sardine' }, { k: 'sardine' }, { k: 'shrimp' }]], ['shelf', 9, 0], ['hinamat', 3, 2], ['logtable', 4, 4], ['lantern', 5, 4], ['logstool', 3, 4], ['logstool', 6, 4], ['crate', 9, 6], ['crate', 10, 6], ['firewood', 0, 6]] },
    阿速: { at: [168, -28],
      out: ['s', 'brick', ['longroof', 0, -31, 'gold'], ['flags', 0, -24], ['door', 0, -6, 'red'], ['window', -17, -14], ['clock', 18, -14], ['path', 0, 32], ['barrel', -32, 24], ['bench', 26, 30], ['planter', -22, 14]],
      room: ['tile', 'stripe', ['window', 1, -3], ['garland', 3, -3], ['clock', 7, -3], ['bed', 0, 0], ['drawers', 1, 0], ['trophy', 3, 0], ['trophy', 5, 0], ['fridge', 7, 0], ['mat', 3, 2], ['mat', 4, 2], ['table', 5, 3], ['crop', 5, 3, 0, 'banana'], ['stool', 4, 3], ['plant', 0, 5]] },
    /* ---------- 城鎮 ---------- */
    小橘: { at: [23, 15],
      out: ['s', 'white', ['longroof', 0, -31, 'red'], ['glassdoor', 0, -6, 'yellow'], ['window', -18, -13], ['window', 18, -13], ['awning', 0, -24, 'gold'], ['board', 0, -37], ['path', 0, 32], ['planter', -18, 14], ['bench', 26, 28], ['planter', -28, 14]],
      room: ['oak', 'cream', ['window', 1, -3], ['window', 4, -3], ['garland', 5, -1], ['bed', 0, 0], ['sidetable', 1, 0], ['vase', 1, 0], ['drawers', 7, 0], ['bear', 7, 0], ['rug', 3, 1], ['zabuton', 5, 0], ['zabuton', 6, 1], ['zabuton', 7, 2], ['sofa', 3, 3], ['sidetable', 5, 3], ['tablelamp', 5, 3], ['plant', 0, 4], ['plant', 7, 4]] },
    栗子: { at: [29, 14],
      out: ['s', 'wood', ['bigroof', 0, -30, 'bark'], ['chimney', 16, -42], ['door', 0, -6, 'teal'], ['window', -17, -15], ['window', 17, -15], ['walllamp', 11, -18], ['path', 0, 32], ['bench', -25, 30], ['planter', 21, 14], ['gnome', 30, 24]],
      room: ['dark', 'leaf', ['window', 1, -3], ['clock', 7, -3], ['bed', 0, 0], ['drawers', 1, 0], ['lantern', 1, 0], ['bookshelf', 3, 0], ['bookshelf', 5, 0], ['shelf', 7, 0], ['rug', 3, 2], ['armchair', 3, 2], ['floorlamp', 5, 2], ['desk', 0, 4], ['tablelamp', 1, 4], ['shelf', 7, 4]] },
    阿布: { at: [27, 26],
      out: ['s', 'log', ['aframe', 0, -28, 'green'], ['rockchim', 20, -32], ['logdoor', 0, -3], ['shutterwin', -17, -13], ['oillamp', 12, -16], ['path', 0, 32], ['woodpile', -28, 14], ['stump', -28, 30], ['barrel', 30, 26]],
      room: ['logs', 'log', ['window', 1, -3], ['wallshelf', 4, -2], ['sled', 7, -3], ['bigbed', 0, 0], ['logtable', 3, 0], ['lantern', 3, 0], ['crate', 5, 0], ['ironstove', 6, 0], ['firewood', 7, 0], ['plaidrug', 3, 2], ['logtable', 5, 4], ['bear', 5, 4], ['bear', 6, 4], ['logstool', 2, 2], ['crate', 0, 4]] },
    呱呱: { at: [8, -7],
      out: ['s', 'plaster', ['dome', 0, -28, 'green'], ['shojidoor', 0, -3], ['shojiwin', -19, -12], ['shojiwin', 19, -12], ['chochin', 29, -10], ['path', 0, 32], ['bamboo', -32, 16], ['tsukubai', -26, 31], ['toro', 30, 26]],
      room: ['tatami', 'washi', ['shojiwall', 1, -3], ['scroll', 5, -3], ['futon', 0, 0], ['andon', 1, 0], ['tansu', 4, 0], ['bonsai', 4, 0], ['plant', 7, 0], ['hinamat', 3, 2], ['chabudai', 3, 3], ['lantern', 4, 3], ['zabuton', 2, 3], ['zabuton', 5, 3], ['andon', 7, 4], ['plant', 0, 5]] },
    阿海: { at: [-2, -13],
      out: ['s', 'wood', ['longroof', 0, -31, 'slate'], ['porch', 0, 1], ['door', 0, -9, 'blue'], ['window', -17, -15], ['roundwin', 17, -14], ['board', 0, -36], ['oillamp', 9, -18], ['path', 0, 32], ['barrel', -32, 22], ['barrel', -24, 30], ['bench', 26, 30]],
      room: ['white', 'wood', ['window', 1, -3], ['picture', 4, -2], ['walllamp', 7, -2], ['bed', 0, 0], ['crate', 1, 0], ['lantern', 1, 0], ['tankM', 3, 0, 0, [{ k: 'bream', w: 1.2 }, { k: 'mackerel', w: .4 }, { k: 'sardine' }, { k: 'crab' }]], ['shelf', 5, 0], ['stove', 6, 0], ['crate', 7, 0], ['hinamat', 3, 2], ['logtable', 5, 4], ['lantern', 6, 4], ['logstool', 4, 4], ['plant', 0, 5]] },
  };
  const item = ([k, x, y, r = 0, i]) => Array.isArray(i) ? { k, x, y, r, f: LIFE.cleanTank(k, i) } : i ? { k, i, x, y } : { k, x, y, r };
  for (const q of Object.values(LIST)) {
    const [size, wall, ...parts] = q.out, [floor, paper, ...items] = q.room;
    q.style = HOUSE.clean({ v: 2, size, wall, parts: parts.map(([k, x, y, c, i]) => i ? { k, i, x, y } : { k, x, y, c }) });
    q.room = { floor, paper, lock: false, items: items.map(item) };
    q.dim = { ...q.style, parts: q.style.parts.filter(o => o.k === 'crop' || !HOUSE.PARTS[o.k].glow) }; // 睡覺時只留門口的燈
    q.bed = q.room.items.find(o => o.k !== 'crop' && ROOM.ITEMS[o.k].bed);
  }
  return LIST;
})();
