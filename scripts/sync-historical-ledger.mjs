import fs from 'node:fs';
import path from 'node:path';
import {
  fetchBenchmarksWithCache,
  mergeModelListsIncrementally,
} from '../src/services/benchmarkApi';

async function main() {
  const outDir = path.resolve(process.cwd(), 'public/data');
  const outFile = path.join(outDir, 'historical-ledger.json');
  fs.mkdirSync(outDir, { recursive: true });

  let existingModels = [];
  let prevRevision = 0;

  if (fs.existsSync(outFile)) {
    try {
      const raw = fs.readFileSync(outFile, 'utf8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.models)) {
        existingModels = parsed.models;
        prevRevision = parsed.revisionCount || 0;
      }
    } catch {
      // Start fresh if malformed
    }
  }

  const liveResult = await fetchBenchmarksWithCache(60, true);
  const mergedModels = mergeModelListsIncrementally(
    liveResult.models,
    existingModels
  );

  const benchmarkedCount = mergedModels.filter(
    (m) => m.hasVerifiedBenchmarks !== false || m.isCustomLocal
  ).length;

  const ledgerPayload = {
    schemaVersion: '1.0.0',
    lastUpdatedIso: new Date().toISOString(),
    revisionCount: prevRevision + 1,
    totalModels: mergedModels.length,
    benchmarkedModels: benchmarkedCount,
    models: mergedModels,
  };

  fs.writeFileSync(outFile, JSON.stringify(ledgerPayload, null, 2), 'utf8');
  console.log(
    `[historical-ledger.json] Revision #${ledgerPayload.revisionCount} saved: ${ledgerPayload.totalModels} total models (${ledgerPayload.benchmarkedModels} with verified benchmarks).`
  );
}

main().catch((err) => {
  console.error('Failed to sync historical ledger:', err);
  process.exit(1);
});
