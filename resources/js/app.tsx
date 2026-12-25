import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/instrument-sans";
import "@fontsource/montecarlo";
import "../css/app.css";
import { createInertiaApp, router } from "@inertiajs/react";

import AppBackground from "@/shared/components/AppBackground";
import NavigationFocus from "@/shared/components/NavigationFocus";

void createInertiaApp({
  serverHead: true,
  progress: {
    color: "var(--foreground)",
  },
  withApp: (app) => (
    <>
      <AppBackground />
      <NavigationFocus />
      {app}
    </>
  ),
});

if (import.meta.env.DEV && typeof document !== "undefined") {
  document.addEventListener("laravel:restarted", (event) => {
    event.preventDefault();
    router.reload();
  });
}
