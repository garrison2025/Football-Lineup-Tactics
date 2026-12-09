const publisher = "pub-1528586776567779";
export const ADSENSE_SCRIPT = `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-${publisher}" crossorigin="anonymous"></script>`;
export const ADSENSE_SELLER = `google.com, ${publisher}, DIRECT, f08c47fec0942fa0`;

export function verifyAdSense(html, expected) {
  const occurrences = html.split(ADSENSE_SCRIPT).length - 1;
  const scriptIsInHead = html.slice(html.indexOf("<head>"), html.indexOf("</head>")).includes(ADSENSE_SCRIPT);
  if (occurrences !== Number(expected) || (expected && !scriptIsInHead)) {
    throw new Error("AdSense script placement or count mismatch");
  }
}
