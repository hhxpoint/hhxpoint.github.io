// worker/judge.js — module Worker：本地离线 Pyodide 判题内核
// 消息协议：
//   main -> worker:
//     {type:'warm'}                                              预热加载 Python 运行时
//     {type:'run', id, code, funcName, tests:[{in:[...], out, hasExpect}]}
//   worker -> main:
//     {type:'ready'} | {type:'progress', stage}
//     {type:'result', id, results:[{ok, got, expect, err, input, stdout, hasExpect}], ms, firstFail}
//     {type:'loadError', id, msg}
// 超时与死循环由主线程 terminate() 本 Worker 处理，主线程随后自动重建并重新预热。

let pyodide = null;
let loading = null;

async function ensurePyodide() {
  if (pyodide) return pyodide;
  if (!loading) {
    loading = (async () => {
      await import('../vendor/pyodide.js');
      pyodide = await self.loadPyodide({
        indexURL: new URL('../vendor/', import.meta.url).href,
        stdLibURL: new URL('../vendor/python_stdlib.zip', import.meta.url).href,
      });
      return pyodide;
    })();
  }
  return loading;
}

function cleanErr(e) {
  const raw = String(e && e.message ? e.message : e);
  const lines = raw.split('\n').map(s => s.trim()).filter(Boolean);
  const errLine = [...lines].reverse().find(l => /^[A-Za-z_]*Error[:：]/.test(l)) || lines[lines.length - 1] || '未知错误';
  // 用户代码包在 with 块内，比原代码多 1 行偏移；SyntaxError 也单独找 lineno
  let m = [...lines].reverse().find(l => l.includes('File "<exec>"'));
  let lineNo = m ? Number((m.match(/line (\d+)/) || [])[1]) : 0;
  if (lineNo) lineNo = Math.max(1, lineNo - 1);
  if (!lineNo) {
    const l2 = lines.find(l => /line \d+/.test(l));
    if (l2) lineNo = Number((l2.match(/line (\d+)/) || [])[1]);
  }
  return (errLine + (lineNo ? `（第 ${lineNo} 行）` : '')).slice(0, 400);
}

function deepEq(a, b) {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!deepEq(a[i], b[i])) return false;
    return true;
  }
  return false;
}

self.onmessage = async e => {
  const msg = e.data || {};
  if (msg.type === 'warm') {
    try {
      await ensurePyodide();
      pyodide.runPython('pass');
      self.postMessage({ type: 'ready' });
    } catch (err) {
      self.postMessage({ type: 'loadError', msg: String(err).slice(0, 300) });
    }
    return;
  }
  if (msg.type !== 'run') return;

  const t0 = performance.now();
  try {
    await ensurePyodide();
    pyodide.globals.clear();
    pyodide.runPython(`
import json as _json, io as _io, contextlib as _ctx, traceback as _tb
_buf = _io.StringIO()
`);
    const buf = pyodide.globals.get('_buf');

    // 1. 执行定义代码（导入 + def），捕获语法错误与顶层运行错误
    try {
      pyodide.runPython(`with _ctx.redirect_stdout(_buf):\n` + indent4(msg.code));
    } catch (err) {
      const stdout = String(buf.getvalue());
      buf.seek(0); buf.truncate(0);
      const results = msg.tests.map(t => ({
        ok: false, got: null, expect: t.out, hasExpect: t.hasExpect,
        err: cleanErr(err), input: t.in, stdout,
      }));
      self.postMessage({ type: 'result', id: msg.id, results, ms: Math.round(performance.now() - t0), firstFail: 0, compileError: true });
      return;
    }

    // 2. 逐个测试用例执行（全部跑完，好让 5 个封印各自显示通过/失败）
    const results = [];
    let firstFail = -1;
    for (const t of msg.tests) {
      buf.seek(0); buf.truncate(0);
      pyodide.globals.set('_args_json', JSON.stringify(t.in || []));
      pyodide.globals.set('_fname', msg.funcName);
      let r = { ok: false, got: null, err: '' };
      try {
        const resJson = pyodide.runPython(`
def _call_one():
    try:
        _fn = globals().get(_fname)
        if _fn is None or not callable(_fn):
            return _json.dumps({"ok": False, "got": None, "err": "找不到函数 " + str(_fname) + "，请检查函数名是否与题目签名一致"}, ensure_ascii=False)
        with _ctx.redirect_stdout(_buf):
            _got = _fn(*_json.loads(_args_json))
        return _json.dumps({"ok": True, "got": _json.loads(_json.dumps(_got, default=str))}, ensure_ascii=False)
    except Exception as _e:
        _fs = [f for f in _tb.extract_tb(_e.__traceback__) if "<exec>" in f.filename or "<string>" in f.filename]
        _ln = ("（第 %d 行）" % max(1, _fs[-1].lineno - 1)) if _fs else ""
        return _json.dumps({"ok": False, "got": None, "err": _tb.format_exception_only(type(_e), _e)[-1].strip() + _ln}, ensure_ascii=False)
_call_one()
`);
        r = JSON.parse(resJson);
      } catch (err) {
        r = { ok: false, got: null, err: cleanErr(err) };
      }
      const stdout = String(buf.getvalue()).slice(0, 1500);
      const ok = r.ok && (!t.hasExpect || deepEq(r.got, t.out));
      if (!ok && firstFail < 0) firstFail = results.length;
      results.push({
        ok, got: r.got, expect: t.out, hasExpect: t.hasExpect,
        err: r.err || '', input: t.in, stdout,
      });
    }
    pyodide.globals.delete('_buf'); pyodide.globals.delete('_args_json'); pyodide.globals.delete('_fname');
    self.postMessage({ type: 'result', id: msg.id, results, ms: Math.round(performance.now() - t0), firstFail: firstFail < 0 ? 0 : firstFail });
  } catch (err) {
    self.postMessage({ type: 'loadError', id: msg.id, msg: String(err).slice(0, 400) });
  }
};

function indent4(code) {
  return String(code || '').split('\n').map(l => '    ' + l).join('\n');
}
