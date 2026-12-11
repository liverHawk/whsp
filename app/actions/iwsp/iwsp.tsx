import { Document } from "../document.tsx";
import { Iwsp as IwspPage } from "./public/IwspPage.tsx";

export function Iwsp() {
  return () => (
    <Document
      head={
        <>
          <link rel="stylesheet" href="/iwsp/iwsp.css" />
        </>
      }
    >
      <IwspPage />
    </Document>
  );
}
