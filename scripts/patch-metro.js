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
