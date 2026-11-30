import { useEffect, useState } from "react";
import { normalizeSplitRules, type SplitRules } from "../../../shared/conversion/splitRules";
import { SettingsGroup, SettingsRow } from "./settingsControls";

const describe = (rules: SplitRules) => JSON.stringify(rules, null, 2);

/** Edit the rules used to recognize questions, answers and non-question text on conversion. */
export function SplitRulesSettings() {
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    let current = true;
    const api = window.chalkLee;
    if (typeof api.getSplitRules !== "function") { setText(describe(normalizeSplitRules(undefined))); return () => { current = false; }; }
    api.getSplitRules().then(rules => { if (current) { setText(describe(rules)); setDirty(false); } })
      .catch(error => { if (current) setMessage(error instanceof Error ? error.message : "读取规则失败"); });
    return () => { current = false; };
  }, []);

  const save = async () => {
    try {
      const rules = normalizeSplitRules(JSON.parse(text));
      if (typeof window.chalkLee.saveSplitRules !== "function") throw new Error("当前环境不支持保存规则");
      await window.chalkLee.saveSplitRules(rules);
      setText(describe(rules)); setDirty(false); setMessage("已保存，下次转换与导出即按此规则生效。");
    } catch (error) {
      setMessage(error instanceof Error ? `规则未保存：${error.message}` : "规则未保存");
    }
  };

  return <SettingsGroup title="试题切割标记">
    <SettingsRow id="general-split-rules" label="识别规则（JSON）" description="正则中的 # 表示题号数字；规则同时作用于本地转换、AI 转换切题与 Markdown 导出。留空数组表示禁用该类识别。">
      <div className="settings-split-rules">
        <textarea className="settings-input settings-textarea" aria-label="试题切割规则" value={text} spellCheck={false}
          onChange={event => { setText(event.target.value); setDirty(true); setMessage(""); }} />
        <div className="settings-split-rules-actions">
          <button type="button" disabled={!dirty} onClick={() => void save()}>保存规则</button>
          <span role="status">{message}</span>
        </div>
      </div>
    </SettingsRow>
  </SettingsGroup>;
}
