import { useEffect, useLayoutEffect, useState } from "react";
import { useStore } from "./lib/store";
import { isDue } from "./lib/srs";
import { applyTheme } from "./lib/theme";
import type { Route } from "./routes";
import { Icon } from "./components/ui";
import Library from "./views/Library";
import Editor from "./views/Editor";
import Practice from "./views/Practice";
import Review from "./views/Review";
import Folders from "./views/Folders";
import Circles from "./views/Circles";
import Stats from "./views/Stats";
import Appearance from "./views/Appearance";
import SettingsPanel from "./views/Settings";

export default function App() {
  const { state } = useStore();
  const [route, setRoute] = useState<Route>({ name: "library" });
  const [settingsOpen, setSettingsOpen] = useState(false);

  const dueCount = state.memos.filter((memo) => isDue(memo)).length;
  const mastered = state.memos.filter((memo) => memo.mastery >= 90).length;

  // Apply the saved palette before the browser paints, so a custom theme never flashes.
  useLayoutEffect(() => {
    applyTheme(state.settings.theme);
  }, [state.settings.theme]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [route]);

  const activeKey = route.name === "practice" || route.name === "edit" ? "library" : route.name;

  const nav = [
    { key: "library", label: "Library", icon: "library" as const, count: state.memos.length },
    { key: "review", label: "Review", icon: "clock" as const, count: dueCount },
    { key: "folders", label: "Folders", icon: "folder" as const, count: state.folders.length },
    { key: "circles", label: "Circles", icon: "users" as const, count: state.circles.length },
    { key: "stats", label: "Progress", icon: "chart" as const, count: null },
    { key: "appearance", label: "Appearance", icon: "sparkle" as const, count: null },
  ];

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">❧</span>
          <span className="brand-text">
            <strong>By Heart</strong>
            <em>free edition</em>
          </span>
        </div>

        <nav className="nav" aria-label="Main">
          {nav.map((item) => (
            <button
              key={item.key}
              className={`nav-item ${activeKey === item.key ? "active" : ""}`}
              onClick={() => setRoute({ name: item.key } as Route)}
            >
              <Icon name={item.icon} size={17} />
              <span>{item.label}</span>
              {item.count !== null && item.count > 0 && <span className="nav-count">{item.count}</span>}
            </button>
          ))}
          <button className="nav-item nav-settings" onClick={() => setSettingsOpen(true)}>
            <Icon name="gear" size={17} />
            <span>Settings</span>
          </button>
        </nav>

        {state.folders.length > 0 && (
          <div className="side-folders">
            <p className="side-label">Folders</p>
            {state.folders.slice(0, 8).map((folder) => (
              <button
                key={folder.id}
                className="side-folder"
                onClick={() => setRoute({ name: "library", folderId: folder.id })}
              >
                <span className="folder-dot" style={{ background: folder.color }} />
                {folder.name}
              </button>
            ))}
          </div>
        )}

        <footer className="sidebar-foot">
          <a
            className="donate-btn"
            href="https://buymeacoffee.com/ac1dst4r"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Donate to the cause"
            title="Donate to the cause"
          >
            <Icon name="coffee" size={15} />
            <span>Donate to the cause</span>
          </a>
          <div className="free-note">
            <Icon name="sparkle" size={15} />
            <span>Every premium feature is on. No card, ever.</span>
          </div>
          <p className="sidebar-meta">
            {state.memos.length} texts · {mastered} mastered
          </p>
        </footer>
      </aside>

      <main className="main">
        {route.name === "library" && (
          <Library key={route.folderId ?? "all"} navigate={setRoute} folderId={route.folderId} />
        )}
        {route.name === "practice" && <Practice navigate={setRoute} id={route.id} />}
        {route.name === "edit" && <Editor navigate={setRoute} id={route.id} />}
        {route.name === "review" && <Review navigate={setRoute} />}
        {route.name === "folders" && <Folders navigate={setRoute} />}
        {route.name === "circles" && <Circles navigate={setRoute} id={route.id} />}
        {route.name === "stats" && <Stats navigate={setRoute} />}
        {route.name === "appearance" && <Appearance />}
      </main>

      {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}
