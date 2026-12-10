(function (global) {
  "use strict";

  const NS = (global.RuleStacker = global.RuleStacker || {});

  function hashString(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getTodayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  let currentFn = Math.random;
  let currentSeedLabel = "";

  const RNG = {
    getTodayKey,
    setSeed(seedStr) {
      if (!seedStr) {
        currentFn = Math.random;
        currentSeedLabel = "";
      } else {
        currentFn = mulberry32(hashString(String(seedStr)));
        currentSeedLabel = String(seedStr);
      }
    },
    getSeedLabel() {
      return currentSeedLabel;
    },
    next() {
      return currentFn();
    },
    range(min, max) {
      return min + currentFn() * (max - min);
    },
    int(min, max) {
      return Math.floor(min + currentFn() * (max - min + 1));
    },
    pick(arr) {
      return arr[Math.floor(currentFn() * arr.length)];
    },
    shuffle(arr) {
      const copy = arr.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(currentFn() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }
  };

  NS.RNG = RNG;
})(window);
