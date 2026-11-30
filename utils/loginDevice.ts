/**
 * The device of a login. The API mostly sends "Unknown" for the system, so it
 * is read from the user agent; undefined when that doesn't say either.
 */
export const readDevice = (userAgent?: string) => {
  const ua = userAgent && userAgent !== "Unknown" ? userAgent : "";
  const android = ua.match(/Android (\d+(?:\.\d+)?)(?:; ([^;)]+?))?(?: Build\/[^;)]*)?[;)]/);
  const ios = ua.match(/\((iPhone|iPad)[^)]*? OS (\d+(?:_\d+)?)/);
  // With the model hidden, the version is a fixed "10" as well.
  const system = android ? (android[2] === "K" ? "Android" : `Android ${android[1]}`)
    : ios ? `iOS ${ios[2].replace("_", ".")}`
    : /Windows NT/.test(ua) ? "Windows"
    : /Macintosh/.test(ua) ? "macOS"
    : /CrOS/.test(ua) ? "ChromeOS"
    : /Linux/.test(ua) ? "Linux"
    : undefined;
  // Chrome hides the model on Android behind the letter K.
  const model = android?.[2] && android[2] !== "K" && android[2] !== "wv" ? android[2].trim() : ios?.[1];
  const found = ua.match(/(Edg|OPR|SamsungBrowser|Firefox|Chrome|CriOS|FxiOS)[A-Za-z]*\/(\d+)/g) ?? [];
  const pick = ["Edg", "OPR", "SamsungBrowser", "Firefox", "FxiOS", "CriOS", "Chrome"]
    .map((name) => found.find((item) => item.startsWith(name)))
    .find(Boolean);
  const names: Record<string, string> = { Edg: "Edge", OPR: "Opera", SamsungBrowser: "Samsung Internet", FxiOS: "Firefox", CriOS: "Chrome" };
  const [name, version] = pick?.split("/") ?? [];
  const safari = !pick && /Safari\//.test(ua) ? ua.match(/Version\/(\d+)/) : null;
  const browser = name ? `${names[name.replace(/(Edg).*/, "$1")] ?? name} ${version}` : safari ? `Safari ${safari[1]}` : undefined;
  return { system, model, browser };
};

/** "::ffff:127.0.0.1" → "127.0.0.1" */
export const readIp = (ip?: string) => (ip && ip !== "Unknown" ? ip.replace(/^::ffff:/, "") : undefined);
