async function checkGoogleSafeBrowsing(urlToCheck) {
    const apiKey = process.env.SAFE_BROWSING_KEY;
    if (!apiKey) return { verified: false, source: null };
  
    try {
      const endpoint = `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${apiKey}`;
      const body = {
        client: { clientId: "linkguard", clientVersion: "1.0.0" },
        threatInfo: {
          threatTypes: ["MALWARE", "SOCIAL_ENGINEERING", "UNWANTED_SOFTWARE"],
          platformTypes: ["ANY_PLATFORM"],
          threatEntryTypes: ["URL"],
          threatEntries: [{ url: urlToCheck }],
        },
      };
  
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
  
      if (!res.ok) {
        console.error("Safe Browsing API error:", res.status);
        return { verified: false, source: null };
      }
  
      const data = await res.json();
      const isMalicious = Array.isArray(data.matches) && data.matches.length > 0;
      return {
        verified: isMalicious,
        source: isMalicious ? "google_safe_browsing" : null,
      };
    } catch (err) {
      console.error("Safe Browsing check failed:", err.message);
      return { verified: false, source: null };
    }
  }
  
  module.exports = { checkGoogleSafeBrowsing };