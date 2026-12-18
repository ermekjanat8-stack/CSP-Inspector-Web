import BlackHoleHeroSection from "./components/ui/blackhole-hero-section.tsx";
import {loadProfiles} from './profiles.js';
import {SiteDetail} from './DemoSites.jsx';
import {SiteHeaders} from './SiteHeaders.jsx';
import React, { useState, useEffect, useRef } from "react";
import { names, serialize, explain } from "../builder.mjs";
import { browserAudit } from "./browser-audit.js";
import { directiveHelp, sourceHelp } from "./csp-help.js";
import {
  HashRouter,
  useLocation,
  Routes,
  Route,
  NavLink,
  Link,
  Navigate,
} from "react-router-dom";
import { DomainForm, HashForm, Lab } from "./Practice.jsx";
export function DirectiveCard({ name, values, onChange }) {
  const help = directiveHelp[name];
  const options = ["'self'", "'none'", "'unsafe-inline'", "*"];
  function toggle(value, checked) {
    let next = checked
      ? value === "'none'"
        ? [value]
        : [...(values || []).filter((v) => v !== "'none'"), value]
      : values.filter((v) => v !== value);
    onChange(next.length ? next : ["'none'"]);
  }
  return (
    <section className="panel directive">
      <h3>{name}</h3>
      <p className="directive-help-title">{help.title}</p>
      <p className="directive-help-text">{help.text}</p>
      <details className="directive-example">
        <summary>Пример и действие правила</summary>
        <pre>{help.example}</pre>
        <p>{help.effect}</p>
      </details>
      <label className="option">
        <input
          type="checkbox"
          checked={values !== null}
          onChange={(e) => onChange(e.target.checked ? ["'self'"] : null)}
        />
        Включена
      </label>
      <p className="directive-help-text">
        {values === null
          ? help.off
          : "«Включена» — правило добавлено в готовый заголовок."}
      </p>
      <div className="options">
        {options.map((value) => (
          <label className="option" key={value}>
            <input
              type="checkbox"
              checked={values?.includes(value) || false}
              disabled={
                values === null ||
                (value === "'unsafe-inline'" &&
                  !["default-src", "script-src", "style-src"].includes(name))
              }
              onChange={(e) => toggle(value, e.target.checked)}
            />
            <span>
              <code>{value}</code>
              <small>{sourceHelp(name, value)}</small>
            </span>
          </label>
        ))}
      </div>
      {values && <DomainForm name={name} values={values} onChange={onChange} />}
      <div className="chips">
        {(values || [])
          .filter((v) => !options.includes(v))
          .map((v) => (
            <button
              key={v}
              onClick={() => {
                const next = values.filter((x) => x !== v);
                onChange(next.length ? next : ["'none'"]);
              }}
            >
              {v} ×
            </button>
          ))}
      </div>
    </section>
  );
}
function BuilderReference() {
  const directives = [
    [
      "default-src",
      "Запасное правило для типов ресурсов без собственной директивы. Например, помогает ограничить шрифты, медиа и другие не перечисленные типы. Не является запасным правилом для frame-ancestors.",
    ],
    [
      "script-src",
      "Разрешённые источники JavaScript: внешние скрипты и, при небезопасном разрешении, встроенные скрипты.",
    ],
    [
      "style-src",
      "Разрешённые источники CSS: внешние таблицы стилей и встроенные стили.",
    ],
    ["img-src", "Источники изображений."],
    [
      "connect-src",
      "Адреса для fetch, XMLHttpRequest, WebSocket и других соединений из страницы.",
    ],
    [
      "frame-ancestors",
      "Каким сайтам разрешено встраивать эту страницу в frame/iframe. Не наследуется от default-src и задаётся HTTP-заголовком, не meta-тегом.",
    ],
  ];
  const values = [
    [
      "'self'",
      "Только текущий origin: совпадают схема, домен и порт. Например, https://site.example и http://site.example — разные origin.",
    ],
    [
      "'none'",
      "Самостоятельно запрещает все источники для директивы. Конструктор очищает другие значения при выборе none; в ручной CSP сочетание none с другими источниками не даёт запрета — none игнорируется.",
    ],
    [
      "'unsafe-inline'",
      "Разрешает встроенный JavaScript или CSS. Включайте только при реальной необходимости: для script-src это существенно ослабляет защиту от XSS.",
    ],
    [
      "*",
      "Широкое разрешение сетевых источников. Это не «любой безопасный ресурс»; использовать без необходимости не следует.",
    ],
  ];
  return (
    <details className="panel builder-reference">
      <summary>Подробно: что означает каждое правило и значение</summary>
      <h3>Директивы конструктора</h3>
      <dl>
        {directives.map(([name, description]) => (
          <div key={name}>
            <dt>
              <code>{name}</code>
            </dt>
            <dd>{description}</dd>
          </div>
        ))}
      </dl>
      <h3>Значения источников</h3>
      <dl>
        {values.map(([name, description]) => (
          <div key={name}>
            <dt>
              <code>{name}</code>
            </dt>
            <dd>{description}</dd>
          </div>
        ))}
      </dl>
      <h3>Как читать готовую строку</h3>
      <p>
        <code>Content-Security-Policy:</code> — имя HTTP-заголовка. Дальше
        каждая директива записывается как имя, пробел и список источников. Точка
        с запятой <code>;</code> разделяет директивы; пробел разделяет значения
        внутри правила. Ключевые слова <code>'self'</code>, <code>'none'</code>{" "}
        и <code>'unsafe-inline'</code> пишутся в одинарных кавычках, а домены —
        без кавычек.
      </p>
      <h3>Пример небольшой CSP</h3>
      <pre>
        default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self';
        connect-src 'self'; frame-ancestors 'none'
      </pre>
      <ul>
        <li>
          <code>default-src 'self'</code> задаёт безопасную основу для типов
          ресурсов без отдельного правила.
        </li>
        <li>
          <code>script-src 'self'</code>, <code>style-src 'self'</code>,{" "}
          <code>img-src 'self'</code> и <code>connect-src 'self'</code>{" "}
          разрешают соответствующие ресурсы только с этого же origin.
        </li>
        <li>
          <code>frame-ancestors 'none'</code> запрещает встраивать страницу на
          другие сайты.
        </li>
      </ul>
      <p className="builder-guide__tip">
        Это учебный пример. Перед установкой проверьте, какие CDN, API,
        аналитика и другие ресурсы реально нужны сайту. CSP создаёт ограничения,
        поэтому неверно подобранные источники могут сломать функции страницы.
      </p>
    </details>
  );
}
export function PolicyBuilder({
  profiles,
  state,
  setState,
  profile,
  setProfile,
}) {
  const [message, setMessage] = useState("");
  const policy = serialize(state);
  const meta =
    '<meta http-equiv="Content-Security-Policy" content="' +
    policy
      .split("; ")
      .filter((s) => !s.startsWith("frame-ancestors "))
      .join("; ") +
    '">';
  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      setMessage("Скопировано.");
    } catch {
      setMessage("Буфер недоступен. Скопируйте текст вручную.");
    }
  }
  return (
    <>
      <section className="panel builder-guide">
        <h2>Как пользоваться конструктором</h2>
        <ol>
          <li>
            <b>Выберите профиль</b> как основу: строгий, для сайта с аналитикой
            или учебный плохой пример. Профиль можно менять дальше.
          </li>
          <li>
            <b>Настройте директивы.</b> Оставьте нужные включёнными; отметьте{" "}
            <code>'self'</code> для ресурсов с этого же сайта или{" "}
            <code>'none'</code>, чтобы запретить их. Для JavaScript и CSS
            избегайте <code>'unsafe-inline'</code>, если можно обойтись без
            него.
          </li>
          <li>
            <b>Введите домен под нужной директивой и нажмите «Добавить».</b>
            Источники отображаются в карточках директив. Лишний источник
            можно удалить кнопкой ×. Для ручной настройки полного списка
            используйте вкладку «Аудит».
          </li>
          <li>
            <b>Проверьте итог.</b> В блоке «Разрешения» прочитайте, что политика
            разрешает, а в «Аудит и ML» — замечания. Лаборатория использует
            отдельные фиксированные примеры.
          </li>
          <li>
            <b>Скопируйте и установите</b> заголовок на своём сервере. Копируйте
            meta-тег только если подходит установка через HTML:{" "}
            <code>frame-ancestors</code> работает исключительно в
            HTTP-заголовке.
          </li>
        </ol>
        <p className="builder-guide__tip">
          <b>Важно:</b> не выбирайте <code>*</code> без необходимости. Если
          выключить директиву, для большинства типов ресурсов будет применяться{" "}
          <code>default-src</code>, а <code>frame-ancestors</code> не наследует
          его.
        </p>
      </section>
      <BuilderReference />
      <section className="panel">
        <h2>Профили</h2>
        <div className="profilegrid">
          {profiles.map((p) => (
            <button
              key={p.id}
              aria-pressed={profile === p.id}
              onClick={() => {
                setProfile(p.id);
                setState(structuredClone(p.directives));
              }}
            >
              {p.name}
            </button>
          ))}
        </div>
        <p>
          {profiles.find((p) => p.id === profile)?.description ||
            "Свой вариант"}
        </p>
      </section>
      <div className="directivegrid">
        {names.map((name) => (
          <DirectiveCard
            key={name}
            name={name}
            values={state[name]}
            onChange={(values) => {
              setProfile("");
              setState((s) => ({ ...s, [name]: values }));
            }}
          />
        ))}
      </div>
      <HashForm
        add={(hash) => {
          setProfile("");
          setState((s) => ({
            ...s,
            "script-src": [
              ...new Set([
                ...(s["script-src"] || []).filter(
                  (v) => v !== "'none'" && v !== "'unsafe-inline'",
                ),
                hash,
              ]),
            ],
          }));
        }}
      />
      <section className="panel">
        <h2>Готовый заголовок</h2>
        <pre>Content-Security-Policy: {policy}</pre>
        <div className="actions">
          <button onClick={() => copy("Content-Security-Policy: " + policy)}>
            Копировать заголовок
          </button>
          <button onClick={() => copy(meta)}>Копировать meta</button>
          <Link to="/lab">Лаборатория примеров</Link>
        </div>
        <p role="status">{message}</p>
        <details>
          <summary>Meta-тег и проверка в браузере</summary>
          <pre>{meta}</pre>
          <p>
            Вставьте в начало head своего index.html. В демонстрации откройте
            F12 → Console. frame-ancestors работает только в HTTP-заголовке и
            исключён из meta.
          </p>
        </details>
      </section>
      <section className="panel">
        <h2>Разрешения</h2>
        {names.map((name) => (
          <div className="permission" key={name}>
            <b>{name}</b>
            <p>{explain(state, name)}</p>
          </div>
        ))}
      </section>
    </>
  );
}
export function MLResult({ ml, info }) {
  return (
    <section className="ml-panel">
      <h3>Учебная ML-оценка</h3>
      <p>
        Модель обучена на синтетических примерах с метками обычного аудита.
        Может ошибаться; реальную XSS не доказывает.
      </p>
      <b>{ml?.label || ml?.message || "Модель недоступна"}</b>
      {ml?.disagrees && (
        <p className="ml-disagreement">
          ML и аудит расходятся. Учитывайте предупреждения ниже.
        </p>
      )}
      <ul>
        {ml?.drivers?.map((d) => (
          <li key={d.feature}>{d.text}</li>
        ))}
        {ml?.reasons?.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      {ml?.scores && (
        <details>
          <summary>Баллы модели</summary>
          <pre>{JSON.stringify(ml.scores, null, 2)}</pre>
          <p>Это относительные баллы, не вероятность атаки.</p>
        </details>
      )}
      {info && (
        <details>
          <summary>Обучение и проверка</summary>
          <p>
            {info.algorithm}. Тест: {info.evaluation.test.count} примеров;
            согласие с синтетическими метками{" "}
            {(info.evaluation.test.accuracy * 100).toFixed(1)}%.
          </p>
          <p>{info.evaluation.labelSource}</p>
        </details>
      )}
    </section>
  );
}
export function AuditResults({ result }) {
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(result, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "csp-report.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <section id="results">
      <div className="resulthead">
        <h2>Аудит и ML</h2>
        <button onClick={download}>Скачать JSON</button>
      </div>
      {result.url && (
        <div className="summary">
          <p>
            {result.url} · HTTP {result.status}
          </p>
          {result.status >= 400 && (
            <p>
              Получена страница ошибки: её политика может отличаться от
              основной.
            </p>
          )}
          {result.redirects?.length > 0 && (
            <p>Перенаправлений: {result.redirects.length}</p>
          )}
        </div>
      )}
      {!result.policies.length && (
        <aside>
          CSP в HTTP-заголовках не найдена. Настройте её на сервере либо
          проверьте meta в HTML. ML-модели нечего оценивать; это не означает
          безопасность сайта.
        </aside>
      )}
      {result.policies.map((p, i) => (
        <article className="policy" key={p.id}>
          <h3>
            Политика {i + 1} ·{" "}
            {p.mode === "report" ? "Report-Only — не блокирует" : "Enforced"}
          </h3>
          <pre>{p.raw || "(пустая политика)"}</pre>
          <MLResult ml={p.ml} info={result.mlInfo} />
          {!p.findings.length && (
            <p>
              По реализованным правилам замечаний нет. Это не гарантия
              безопасности.
            </p>
          )}
          {p.findings.map((f, j) => (
            <div className="finding" key={JSON.stringify(f)}>
              <span className={"badge " + f.level}>
                {
                  {
                    high: "Высокий приоритет",
                    medium: "Требует внимания",
                    low: "Улучшение",
                    info: "Информация",
                  }[f.level]
                }
              </span>
              <h3>{f.title}</h3>
              <p>{f.detail}</p>
              <p className="fix">{f.fix}</p>
            </div>
          ))}
        </article>
      ))}
      <aside>
        <h3>Границы проверки</h3>
        <ul>
          {result.limitations.map((s, i) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </aside>
    </section>
  );
}
function Report({ policy, reportOnly = false }) {
  if (!policy.trim())
    return <p role="status">Добавьте хотя бы одну директиву.</p>;
  try {
    return (
      <AuditResults
        result={browserAudit({ mode: "text", policy, reportOnly })}
      />
    );
  } catch (error) {
    return <p role="alert">{error.message}</p>;
  }
}
function Workspace({ profiles }) {
  const [state, setState] = useState(profiles[0].directives),
    [profile, setProfile] = useState(profiles[0].id);
  const [text, setText] = useState(null),
    [reportOnly, setReportOnly] = useState(false);
  const policy = serialize(state),
    draft = text ?? policy;
  return (
    <Routes>
      <Route
        path="/"
        element={
          <>
            <PolicyBuilder
              {...{ profiles, state, setState, profile, setProfile }}
            />
            <Report policy={policy} />
          </>
        }
      />
      <Route
        path="/audit"
        element={
          <>
            <section className="panel">
              <h2>Аудит политики</h2>
              <label htmlFor="policy">
                Вставьте CSP или возьмите настройки конструктора. Проверка идёт
                сразу.
              </label>
              <textarea
                id="policy"
                rows={6}
                maxLength={16384}
                value={draft}
                onChange={(e) => setText(e.target.value)}
              />
              <div className="actions">
                <button onClick={() => setText(null)}>Из конструктора</button>
                <label className="option">
                  <input
                    type="checkbox"
                    checked={reportOnly}
                    onChange={(e) => setReportOnly(e.target.checked)}
                  />
                  Report-Only
                </label>
              </div>
            </section>
            <Report policy={draft} reportOnly={reportOnly} />
          </>
        }
      />
      <Route path="/site/:id" element={<SiteDetail Results={AuditResults} />} />
      <Route path="/site" element={<SiteHeaders Results={AuditResults} />} />
      <Route path="/lab" element={<Lab />} />
      <Route path="*" element={<Navigate replace to="/" />} />
    </Routes>
  );
}
function showTools() {
  requestAnimationFrame(() => document.getElementById('workspace')?.scrollIntoView())
}

function VisitTracker() {
  const location = useLocation()
  const last = useRef(null)
  useEffect(() => {
    if (last.current === location) return
    last.current = location
    window.dispatchEvent(new CustomEvent('csp-route', {detail:location.pathname}))
  }, [location])
  return null
}

export default function App() {
  useEffect(() => {
    if (window.location.hash.startsWith("#/")) showTools()
  }, [])
  const [profileSource,setProfileSource] = useState("");
  const [profiles, setProfiles] = useState(null),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    loadProfiles(controller.signal)
      .then(({data,source}) => {
        if (
          !Array.isArray(data) ||
          new Set(data.map((p) => p.id)).size !== data.length ||
          !data.every(
            (p) =>
              typeof p.id === "string" &&
              typeof p.name === "string" &&
              typeof p.description === "string" &&
              names.every(
                (n) =>
                  p.directives[n] === null ||
                  (Array.isArray(p.directives[n]) &&
                    p.directives[n].every(
                      (s) => typeof s === "string" && !/[<>"\\;,\s]/.test(s),
                    )),
              ),
          )
        )
          throw Error("Неверный формат профилей");
        if (!controller.signal.aborted) { setProfileSource(source); setProfiles(data); }
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      });
    return () => controller.abort();
  }, [retry]);
  return (
    <HashRouter>
      <VisitTracker />
      <header>
        <a className="brand" href="./">CSP Inspector</a>
        <span>Конструктор · Аудит · ML</span>
      </header>
      <section className="launch" aria-labelledby="launch-title">
<BlackHoleHeroSection className="launch__canvas" focus={[0.72,0.5]} scrim="left" scrimStrength={0.92} elevation={-6} roll={-18} glow={0.95} steps={220} resolution={0.62}>
<div className="launch__content">
<p className="launch__eyebrow">CSP INSPECTOR · WEB SECURITY</p>
<h1 id="launch-title">Увидьте слабые<br/>места в CSP.</h1>
<p className="launch__description">Сравните защиту двух учебных сайтов, разберите риски и соберите более строгую политику.</p>
<div className="launch__actions">
<Link className="launch__primary" to="/site" onClick={showTools}>Проверить сайт <span aria-hidden="true">↓</span>
</Link>
<Link className="launch__secondary" to="/" onClick={showTools}>Открыть конструктор</Link>
</div>
<p className="launch__note">Учебная версия · Проверка выполняется в браузере.</p>
</div>
<div className="launch__scroll" aria-hidden="true">ПРОКРУТИТЕ ДЛЯ ПРОВЕРКИ <span>↓</span>
</div>
</BlackHoleHeroSection>
</section>
<main id="workspace">
<p className="eyebrow">ИНСТРУМЕНТЫ CSP</p>
<h2 className="workspace-title">Проверка и настройка политики</h2>
<p className="intro">Проверка учебных сайтов, аудит директив и конструктор политики безопасности.</p>
<p>
<a className="button" href="./csp-lab/">Учебные атаки: сравнить слабую и строгую CSP</a>
</p>
      <nav className="tabs" aria-label="Инструменты">
          {[
            ["/", "Конструктор"],
            ["/audit", "Аудит"], ["/site", "CSP сайта"],
            ["/lab", "Лаборатория"],
          ].map(([to, label]) => (
            <NavLink key={to} to={to}>
              {label}
            </NavLink>
          ))}
        </nav>
        {error || profiles?.length === 0 ? (
          <section role="alert">
            {error
              ? "Ошибка загрузки профилей. " + error
              : "Список профилей пуст."}{" "}
            <button
              onClick={() => {
                setProfiles(null);
                setError("");
                setRetry((n) => n + 1);
              }}
            >
              Повторить
            </button>
          </section>
        ) : profiles ? (
          <>
            <p className="profile-source">Источник профилей — {profileSource}</p>
            <Workspace profiles={profiles} />
          </>
        ) : (
          <p role="status">Загрузка профилей…</p>
        )}
      </main>
      <footer>Учебный проект · React + Vite · В Firestore сохраняются случайный ID браузера, тип устройства, раздел, площадка и время перехода. ID хранится в браузере.</footer>
    </HashRouter>
  );
}


