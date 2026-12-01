export type Route =
  | { name: "library"; folderId?: string | null }
  | { name: "review" }
  | { name: "folders" }
  | { name: "circles"; id?: string }
  | { name: "stats" }
  | { name: "appearance" }
  | { name: "practice"; id: string }
  | { name: "edit"; id?: string };

export type Navigate = (route: Route) => void;
