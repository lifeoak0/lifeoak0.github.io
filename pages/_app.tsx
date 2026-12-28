import type { AppProps } from "next/app";
import "../styles/global.css";
import "../styles/ui.css";
import "../styles/folio.css";
export default function App({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />;
}
