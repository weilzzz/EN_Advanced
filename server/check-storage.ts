import { readData, storageInfo } from './fileStore.js';

const data = await readData();

console.log(
  JSON.stringify({
    ok: true,
    storage: storageInfo.writePath,
    dataPath: storageInfo.dataPath,
    users: data.users.length,
    practiceAttempts: data.practiceAttempts.length,
    reviewItems: data.reviewItems.length,
    wordProgress: data.wordProgress.length,
  }),
);
