import React, { useState } from "react";
import { domainSource } from "../builder.mjs";
export function DomainForm({ name, values, onChange }) {
  const [input, setInput] = useState(""),
    [error, setError] = useState("");
  function submit(e) {
    e.preventDefault();
    try {
      const source = domainSource(input);
      if (values.includes(source)) throw Error("Источник уже добавлен.");
      onChange([...values.filter((v) => v !== "'none'"), source]);
      setInput("");
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <form onSubmit={submit}>
      <label htmlFor={name}>Разрешённый домен</label>
      <div className="actions">
        <input
          id={name}
          value={input}
          maxLength={255}
          placeholder="cdn.example"
          onChange={(e) => {
            setInput(e.target.value);
            setError("");
          }}
        />
        <button>Добавить</button>
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
export function HashForm({ add }) {
  const [code, setCode] = useState("console.log('CSP demo')"),
    [hash, setHash] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function compute(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (!code.trim() || /<\/?script\b/i.test(code))
        throw Error("Введите только содержимое скрипта без тегов.");
      const bytes = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(code),
      );
      setHash(
        "'sha256-" + btoa(String.fromCharCode(...new Uint8Array(bytes))) + "'",
      );
    } catch (err) {
      setError(
        crypto.subtle ? err.message : "Откройте через HTTPS или localhost.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="panel" onSubmit={compute}>
      <h2>Хеш встроенного скрипта</h2>
      <label htmlFor="code">
        Точный текст между тегами script. Важны даже пробелы. Введённый код не
        запускается.
      </label>
      <textarea
        rows={3}
        id="code"
        disabled={busy}
        value={code}
        onChange={(e) => {
          setCode(e.target.value);
          setHash("");
          setError("");
        }}
      />
      <button disabled={busy}>Рассчитать SHA-256</button>
      {error && <p role="alert">{error}</p>}
      {hash && (
        <>
          <pre>{hash}</pre>
          <button type="button" onClick={() => add(hash)}>
            Добавить в script-src
          </button>
          <p>
            При добавлении убираются 'none' и 'unsafe-inline'. Ранее добавленные
            хеши можно удалить в карточке script-src.
          </p>
        </>
      )}
    </form>
  );
}
function HeaderCheck() {
  const [status,setStatus]=useState("Читаю заголовок…")
  React.useEffect(()=>{
    const controller=new AbortController()
    fetch("./index.html",{method:"HEAD",signal:controller.signal,cache:"no-store"})
      .then(response=>{
        if(!response.ok)throw Error()
        const header=response.headers.get("Content-Security-Policy")||""
        const rule=header.split(";").map(s=>s.trim()).find(s=>/^frame-ancestors\b/i.test(s))
        setStatus(rule ? "Заголовок главной страницы — "+rule : "В заголовке главной страницы нет frame-ancestors.")
      }).catch(()=>{if(!controller.signal.aborted)setStatus("Заголовок проверить не удалось.")})
    return ()=>controller.abort()
  },[])
  return <p role="status">{status}</p>
}
export function Lab() {
  const [run, setRun] = useState(0);
  return (
    <section className="panel">
      <h2>Что пропускает браузер?</h2>
      <p>
        Запустите фиксированный тест и откройте F12 → Console. Браузер сравнит
        два скрипта, проверит стиль, картинку, соединение и резервное правило.
        Настройки конструктора здесь не применяются.
      </p>
      <div className="actions">
        <button className="primary" onClick={() => setRun((n) => n + 1)}>
          Запустить тест
        </button>
        <a href="./csp-lab/index.html">Комментарий и журнал XSS →</a>
      </div>
      {run > 0 && (
        <iframe
          className="proof"
          key={run}
          title="Журнал ресурсов"
          src="./proof.html"
        />
      )}
      <h3>Как проверить frame-ancestors</h3><HeaderCheck/>
      <p>
        В Network откройте запрос главной страницы и найдите
        Content-Security-Policy в Response Headers. В режиме npm start и в
        конфигурации Netlify задано frame-ancestors 'none'. Это запрещает
        встраивание главной страницы. Через meta такая проверка невозможна.
      </p>
    </section>
  );
}


