// 同一玩家、同一作品的互动内容实例共用一份云档。restore 先校验整份数据，再与本局合并。
export function createCloudProgress(snapshot, restore) {
  const interval = 3000;
  let loaded = false;
  let loading = false;
  let saving = false;
  let dirty = false;
  let nextRead = 0;
  let nextWrite = 0;
  let timer = null;
  let retryDelay = interval;
  let savedText = null;
  let disposed = false;

  function schedule() {
    if (disposed || !loaded || !dirty || saving || timer !== null) return;
    timer = setTimeout(save, Math.max(0, nextWrite - performance.now()));
  }

  async function save() {
    timer = null;
    saving = true;
    try {
      const text = JSON.stringify(snapshot());
      if (text !== savedText) {
        if (typeof dy === 'undefined' || typeof dy?.saveArchive !== 'function') {
          throw new Error('dy.saveArchive 不可用');
        }
        const result = await dy.saveArchive(text);
        if (!result || !result.ok) throw new Error(String(result?.message || '云存档保存失败'));
        savedText = text;
        nextWrite = performance.now() + interval;
      }
      // 请求在途时玩家仍可继续操作。只确认已提交的那份快照。
      dirty = JSON.stringify(snapshot()) !== savedText;
      retryDelay = interval;
    } catch (error) {
      console.warn('[云存档] 保存失败，将重试', error);
      nextWrite = performance.now() + retryDelay;
      retryDelay = Math.min(60000, retryDelay * 2);
    } finally {
      saving = false;
      schedule();
    }
  }

  async function start() {
    if (disposed || loaded || loading || performance.now() < nextRead) return;
    loading = true;
    try {
      if (typeof dy === 'undefined' || typeof dy?.loadArchive !== 'function') {
        throw new Error('dy.loadArchive 不可用');
      }
      const result = await dy.loadArchive();
      if (!result || !result.ok) throw new Error(String(result?.message || '云存档读取失败'));
      if (result.exist) {
        try {
          restore(JSON.parse(result.archive));
          savedText = result.archive;
        } catch (parseErr) {
          console.warn('[云存档] 远端存档数据损坏，将使用本地进度覆盖', parseErr);
          dirty = true;
        }
      }
      loaded = true;
      schedule();
    } catch (error) {
      console.warn('[云存档] 暂时无法恢复进度', error);
    } finally {
      nextRead = performance.now() + interval;
      loading = false;
    }
  }

  function changed() {
    dirty = true;
    if (loaded) schedule();
    else void start();
  }

  function flush() {
    if (disposed || !loaded || !dirty || saving) return;
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    void save();
  }

  function dispose() {
    disposed = true;
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  }

  return { start, changed, flush, dispose };
}

// 最高分可直接按较大值合并，包括云档返回前刚刚完成的一局。
export function createBestScore(onRestore) {
  let best = 0;
  const cloud = createCloudProgress(() => ({ best }), record => {
    if (!Number.isSafeInteger(record?.best) || record.best < 0) throw new Error('无效的最高分');
    if (record.best > best) {
      best = record.best;
      onRestore?.();
    }
  });
  return {
    get best() { return best; },
    start: cloud.start,
    record(score) {
      if (!Number.isSafeInteger(score) || score <= best) return;
      best = score;
      cloud.changed();
    },
  };
}
