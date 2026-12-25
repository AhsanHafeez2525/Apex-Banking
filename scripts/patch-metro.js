#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

function patchFile(filePath, searchStr, replaceStr, label) {
  if (!fs.existsSync(filePath)) {
    return;
  }
  let content = fs.readFileSync(filePath, 'utf8');
  if (content.includes(replaceStr)) {
    console.log(`[patch] ${label}: already patched.`);
    return;
  }
  if (!content.includes(searchStr)) {
    console.warn(`[patch] ${label}: target pattern not found.`);
    return;
  }
  content = content.replace(searchStr, replaceStr);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`[patch] ${label}: successfully patched.`);
}

// 1. Find all DependencyGraph.js files in node_modules
function findFiles(dir, fileName, results = []) {
  if (!fs.existsSync(dir)) return results;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== '.git') {
        findFiles(fullPath, fileName, results);
      }
    } else if (entry.name === fileName) {
      results.push(fullPath);
    }
  }
  return results;
}

const rootNodeModules = path.join(__dirname, '..', 'node_modules');

// Patch Metro DependencyGraph.js
const depGraphFiles = findFiles(rootNodeModules, 'DependencyGraph.js');
depGraphFiles.forEach((file) => {
  patchFile(
    file,
    `  _onHasteChange({ changes, rootDir }) {
    this._resolutionCache = new Map();
    [
      ...changes.addedFiles,
      ...changes.modifiedFiles,
      ...changes.removedFiles,
    ].forEach(([canonicalPath]) =>
      this.#packageCache.invalidate(
        _nodePath.default.join(rootDir, canonicalPath),
      ),
    );
    this._createModuleResolver();
    this.emit("change");
  }`,
    `  _onHasteChange(changeEvent) {
    this._resolutionCache = new Map();
    const changes = changeEvent && changeEvent.changes;
    const rootDir = (changeEvent && changeEvent.rootDir) || "";
    if (changes) {
      const added = changes.addedFiles ? (changes.addedFiles instanceof Map ? Array.from(changes.addedFiles.entries()) : changes.addedFiles) : [];
      const modified = changes.modifiedFiles ? (changes.modifiedFiles instanceof Map ? Array.from(changes.modifiedFiles.entries()) : changes.modifiedFiles) : [];
      const removed = changes.removedFiles ? (changes.removedFiles instanceof Map ? Array.from(changes.removedFiles.entries()) : changes.removedFiles) : [];
      [
        ...added,
        ...modified,
        ...removed,
      ].forEach(([canonicalPath]) =>
        this.#packageCache.invalidate(
          _nodePath.default.join(rootDir, canonicalPath),
        ),
      );
    }
    this._createModuleResolver();
    this.emit("change");
  }`,
    `Metro DependencyGraph (${path.relative(rootNodeModules, file)})`
  );
});

// Patch react-native-css metro index files
const rncSearch = `                  watcher.emit("change", {
                    eventsQueue: nativeInjectionFilepaths.map(filePath => ({
                      filePath,
                      metadata: {
                        modifiedTime: Date.now(),
                        size: 1,
                        // Can be anything
                        type: "virtual" // Can be anything
                      },
                      type: "change"
                    }))
                  });`;

const rncReplace = `                  watcher.emit("change", {
                    eventsQueue: nativeInjectionFilepaths.map(filePath => ({
                      filePath,
                      metadata: {
                        modifiedTime: Date.now(),
                        size: 1,
                        // Can be anything
                        type: "virtual" // Can be anything
                      },
                      type: "change"
                    })),
                    changes: {
                      addedFiles: new Map(),
                      modifiedFiles: new Map(nativeInjectionFilepaths.map(fp => [fp, { modifiedTime: Date.now(), isSymlink: false }])),
                      removedFiles: new Map(),
                    },
                    rootDir: "",
                  });`;

const rncFiles = findFiles(rootNodeModules, 'index.js').filter((f) =>
  f.includes('react-native-css') && f.includes('metro')
);

rncFiles.forEach((file) => {
  patchFile(
    file,
    rncSearch,
    rncReplace,
    `react-native-css metro (${path.relative(rootNodeModules, file)})`
  );
});

// Patch react-native-css metro-transformer.js for Expo 52 (@expo/metro-config lacks unstable_transformerPath)
const rncTransformers = findFiles(rootNodeModules, 'metro-transformer.js').filter((f) =>
  f.includes('react-native-css') && f.includes('metro')
);

const expoTransformerFallback = `(() => { try { return require.resolve("@expo/metro-config/build/transform-worker/transform-worker"); } catch { return require.resolve("metro-transform-worker"); } })()`;

rncTransformers.forEach((file) => {
  if (fs.existsSync(file)) {
    let txt = fs.readFileSync(file, 'utf8');
    if (txt.includes('@expo/metro-config/build/transform-worker/metro-transform-worker')) {
      txt = txt.replace(
        /@expo\/metro-config\/build\/transform-worker\/metro-transform-worker/g,
        '@expo/metro-config/build/transform-worker/transform-worker'
      );
      fs.writeFileSync(file, txt, 'utf8');
      console.log(`[patch] updated transformer fallback in ${path.relative(rootNodeModules, file)}`);
    }
  }
  patchFile(
    file,
    `require(_metroConfig.unstable_transformerPath);`,
    `require(_metroConfig.unstable_transformerPath || ${expoTransformerFallback});`,
    `react-native-css metro-transformer cjs (${path.relative(rootNodeModules, file)})`
  );
  patchFile(
    file,
    `require(unstable_transformerPath);`,
    `require(unstable_transformerPath || ${expoTransformerFallback});`,
    `react-native-css metro-transformer esm (${path.relative(rootNodeModules, file)})`
  );
});

// Patch react-native-css selector-builder.js for RN 0.76 Paper (Old Architecture):
// Map logical inline/block props (which are no-ops on Paper) to Horizontal/Vertical equivalents
const rncSelectorBuilders = findFiles(rootNodeModules, 'selector-builder.js').filter((f) =>
  f.includes('react-native-css') && f.includes('compiler')
);

const oldToRN = `function toRNProperty(str) {
  return str.replace(/^-rn-/, "").replace(/-./g, x => x[1]?.toUpperCase() ?? "");
}`;

const newToRN = `const PAPER_PROP_MAP = {
  paddingInline: "paddingHorizontal",
  paddingBlock: "paddingVertical",
  paddingInlineStart: "paddingStart",
  paddingInlineEnd: "paddingEnd",
  paddingBlockStart: "paddingTop",
  paddingBlockEnd: "paddingBottom",
  marginInline: "marginHorizontal",
  marginBlock: "marginVertical",
  marginInlineStart: "marginStart",
  marginInlineEnd: "marginEnd",
  marginBlockStart: "marginTop",
  marginBlockEnd: "marginBottom",
  insetInline: "left",
  insetInlineStart: "start",
  insetInlineEnd: "end",
  insetBlockStart: "top",
  insetBlockEnd: "bottom"
};
function toRNProperty(str) {
  const camel = str.replace(/^-rn-/, "").replace(/-./g, x => x[1]?.toUpperCase() ?? "");
  return PAPER_PROP_MAP[camel] || camel;
}`;

rncSelectorBuilders.forEach((file) => {
  patchFile(
    file,
    oldToRN,
    newToRN,
    `react-native-css selector-builder (${path.relative(rootNodeModules, file)})`
  );
});
