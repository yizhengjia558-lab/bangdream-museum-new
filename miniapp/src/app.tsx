import { PropsWithChildren } from "react";
import { PrefsProvider } from "./lib/prefs";
import "./app.scss";

function App({ children }: PropsWithChildren) {
  return <PrefsProvider>{children}</PrefsProvider>;
}

export default App;
