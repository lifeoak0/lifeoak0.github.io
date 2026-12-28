import { Html, Head, Main, NextScript } from "next/document";
import Document from "next/document";
export default class SiteDoc extends Document {
  render() {
    const lang = this.props.__NEXT_DATA__.props.pageProps?.lang;
    return (
      <Html lang={lang === "en" ? "en" : "zh-CN"}>
        <Head>
          <script
            dangerouslySetInnerHTML={{
              __html: `try{
 const theme=localStorage.getItem("theme")||"light";
 document.documentElement.dataset.theme=theme==="system"?(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):theme;
 if(location.pathname==="/"&&localStorage.getItem("lang")==="en")location.replace("/en/"+location.search+location.hash)
 }catch{}`,
            }}
          />
        </Head>
        <body>
          <Main />
          <NextScript />
        </body>
      </Html>
    );
  }
}
