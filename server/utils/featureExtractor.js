const FEATURE_NAMES = [
    "url_length",
    "hostname_length",
    "path_length",
    "query_length",
    "count_dots",
    "count_hyphens",
    "count_at",
    "count_question",
    "count_percent",
    "count_slash",
    "count_equals",
    "count_digits",
    "count_special",
    "digit_ratio",
    "letter_ratio",
    "has_ip_address",
    "subdomain_depth",
    "has_port",
    "is_shortener",
    "hostname_entropy",
    "url_entropy",
    "suspicious_keyword_count",
    "has_suspicious_tld",
  ];
  
  const SHORTENERS = new Set([
    "bit.ly", "tinyurl.com", "goo.gl", "t.co", "ow.ly",
    "is.gd", "buff.ly", "adf.ly", "bit.do", "shorte.st",
    "cutt.ly", "rb.gy", "tiny.cc",
  ]);
  
  const SUSPICIOUS_KEYWORDS = [
    "login", "signin", "verify", "update", "secure", "account",
    "bank", "paypal", "confirm", "wallet", "password", "auth",
    "webscr", "ebay", "admin", "support", "billing", "unlock",
  ];
  
  const SUSPICIOUS_TLDS = [
    ".xyz", ".top", ".tk", ".ml", ".ga", ".cf", ".gq",
    ".zip", ".click", ".loan", ".work", ".club", ".info", ".ru",
  ];
  
  const IPV4_PATTERN = /^(?:\d{1,3}\.){3}\d{1,3}$/;
  
  function shannonEntropy(text) {
    if (!text) return 0.0;
    const counts = {};
    for (const ch of text) {
      counts[ch] = (counts[ch] || 0) + 1;
    }
    const len = text.length;
    let entropy = 0;
    for (const ch in counts) {
      const p = counts[ch] / len;
      entropy -= p * Math.log2(p);
    }
    return entropy;
  }
  
  function safeParseUrl(rawUrl) {
    const url = String(rawUrl).trim();
    const hasScheme = /^https?:\/\//i.test(url);
    const parseTarget = hasScheme ? url : `http://${url}`;
    try {
      return { url, parsed: new URL(parseTarget) };
    } catch {
      const cleaned = parseTarget.replace(/[\[\]]/g, "");
      try {
        return { url, parsed: new URL(cleaned) };
      } catch {
        return { url, parsed: null };
      }
    }
  }
  

  function extractFeatures(rawUrl) {
    const { url: originalUrl, parsed } = safeParseUrl(rawUrl);
  
    // Normalize scheme & www. to remove malicious_phish.csv scheme bias
    const url = originalUrl
      .replace(/^https?:\/\//i, "")
      .replace(/^www\./i, "");
    const urlLower = url.toLowerCase();


  
  
    const hostname = parsed ? parsed.hostname.toLowerCase() : "";
    const path = parsed ? parsed.pathname || "" : "";
    const query = parsed && parsed.search ? parsed.search.slice(1) : "";
  
    const urlLen = url.length;
    const hostnameLen = hostname.length;
    const pathLen = path.length;
    const queryLen = query.length;
  
    const countChar = (ch) => url.split(ch).length - 1;
    const countDigits = (url.match(/\d/g) || []).length;
    const countLetters = (url.match(/[a-zA-Z]/g) || []).length;
    const countSpecial = (url.match(/[^a-zA-Z0-9]/g) || []).length;
  
    const digitRatio = urlLen > 0 ? Number((countDigits / urlLen).toFixed(4)) : 0;
    const letterRatio = urlLen > 0 ? Number((countLetters / urlLen).toFixed(4)) : 0;
  
    const hasIpAddress = IPV4_PATTERN.test(hostname) ? 1 : 0;
    const hostDots = (hostname.match(/\./g) || []).length;
    const subdomainDepth = hasIpAddress ? 0 : Math.max(0, hostDots - 1);
    const hasPort = parsed && parsed.port ? 1 : 0;
  
    const cleanHost = hostname.startsWith("www.") ? hostname.slice(4) : hostname;
    const isShortener = SHORTENERS.has(cleanHost) ? 1 : 0;
  
    const hostnameEntropy = Number(shannonEntropy(hostname).toFixed(4));
    const urlEntropy = Number(shannonEntropy(url).toFixed(4));
  
    const matchedKeywords = SUSPICIOUS_KEYWORDS.filter((kw) => urlLower.includes(kw));
    const hasSuspiciousTld = SUSPICIOUS_TLDS.some((tld) => hostname.endsWith(tld)) ? 1 : 0;
  
    const features = {
      url_length: urlLen,
      hostname_length: hostnameLen,
      path_length: pathLen,
      query_length: queryLen,
      count_dots: countChar("."),
      count_hyphens: countChar("-"),
      count_at: countChar("@"),
      count_question: countChar("?"),
      count_percent: countChar("%"),
      count_slash: countChar("/"),
      count_equals: countChar("="),
      count_digits: countDigits,
      count_special: countSpecial,
      digit_ratio: digitRatio,
      letter_ratio: letterRatio,
      has_ip_address: hasIpAddress,
      subdomain_depth: subdomainDepth,
      has_port: hasPort,
      is_shortener: isShortener,
      hostname_entropy: hostnameEntropy,
      url_entropy: urlEntropy,
      suspicious_keyword_count: matchedKeywords.length,
      has_suspicious_tld: hasSuspiciousTld,
    };
  
    const triggeredFlags = [];
    if (hasIpAddress) triggeredFlags.push("Uses raw IP address instead of a domain name");
    if (countChar("@") > 0) triggeredFlags.push("Contains '@' symbol (often used to mask real domain)");
    if (subdomainDepth >= 3) triggeredFlags.push(`Deep subdomain nesting (${subdomainDepth} levels)`);
    if (hostnameEntropy >= 3.5) triggeredFlags.push(`High domain randomness/entropy (${hostnameEntropy})`);
    if (isShortener) triggeredFlags.push("URL shortener detected (hides final destination)");
    if (hasSuspiciousTld) triggeredFlags.push("Uses a commonly abused top-level domain (TLD)");
    if (matchedKeywords.length > 0) {
      triggeredFlags.push(`Suspicious keywords found: ${matchedKeywords.join(", ")}`);
    }
    if (urlLen > 100) triggeredFlags.push(`Unusually long URL (${urlLen} characters)`);
    if (hasPort) triggeredFlags.push("Specifies a non-standard port number");
  
    return {
      domain: hostname,
      features,
      vector: FEATURE_NAMES.map((name) => features[name]),
      triggeredFlags,
    };
  }
  
  module.exports = { FEATURE_NAMES, extractFeatures };