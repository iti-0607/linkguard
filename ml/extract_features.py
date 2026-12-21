import json
import math
import re
from collections import Counter
from urllib.parse import urlparse

# Ordered list of features — both Python (training) and Node.js (inference)
# MUST feed features to the model in this exact order.
FEATURE_NAMES = [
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
]

SHORTENERS = {
    "bit.ly", "tinyurl.com", "goo.gl", "t.co", "ow.ly",
    "is.gd", "buff.ly", "adf.ly", "bit.do", "shorte.st",
    "cutt.ly", "rb.gy", "tiny.cc",
}

SUSPICIOUS_KEYWORDS = [
    "login", "signin", "verify", "update", "secure", "account",
    "bank", "paypal", "confirm", "wallet", "password", "auth",
    "webscr", "ebay", "admin", "support", "billing", "unlock",
]

SUSPICIOUS_TLDS = {
    ".xyz", ".top", ".tk", ".ml", ".ga", ".cf", ".gq",
    ".zip", ".click", ".loan", ".work", ".club", ".info", ".ru",
}

IPV4_PATTERN = re.compile(r"^(?:\d{1,3}\.){3}\d{1,3}$")


def shannon_entropy(text: str) -> float:
    """Measures randomness in a string. Higher = more random/obfuscated."""
    if not text:
        return 0.0
    counts = Counter(text)
    length = len(text)
    return -sum((c / length) * math.log2(c / length) for c in counts.values())

def safe_parse_url(raw_url: str):
  """Safely parses URLs even when scheme is missing or brackets are malformed."""
  url = str(raw_url).strip()
  if not re.match(r"^https?://", url, re.IGNORECASE):
    parse_target = "http://" + url
  else:
    parse_target = url
  try:
    return url, urlparse(parse_target)
  except ValueError:
    cleaned = parse_target.replace("[", "").replace("]", "")
    return url, urlparse(cleaned)


def extract_features(raw_url: str) -> dict:
    """Extracts lexical, structural, and entropy features from a raw URL string."""
    url, parsed = safe_parse_url(raw_url)
    url_lower = url.lower()

    hostname = (parsed.hostname or "").lower()
    path = parsed.path or ""
    query = parsed.query or ""

    url_len = len(url)
    hostname_len = len(hostname)
    path_len = len(path)
    query_len = len(query)

    # Character counts
    count_dots = url.count(".")
    count_hyphens = url.count("-")
    count_at = url.count("@")
    count_question = url.count("?")
    count_percent = url.count("%")
    count_slash = url.count("/")
    count_equals = url.count("=")
    count_digits = sum(c.isdigit() for c in url)
    count_letters = sum(c.isalpha() for c in url)
    count_special = sum(not c.isalnum() for c in url)

    # Ratios (avoid division by zero)
    digit_ratio = count_digits / url_len if url_len > 0 else 0.0
    letter_ratio = count_letters / url_len if url_len > 0 else 0.0

    # Domain structure flags
    has_ip_address = 1 if IPV4_PATTERN.match(hostname) else 0
    subdomain_depth = max(0, hostname.count(".") - 1) if not has_ip_address else 0
    try:
      has_port = 1 if parsed.port is not None else 0
    except ValueError:
      has_port = 0

    clean_host = hostname[4:] if hostname.startswith("www.") else hostname
    is_shortener = 1 if clean_host in SHORTENERS else 0

    # Entropy
    hostname_entropy = round(shannon_entropy(hostname), 4)
    url_entropy = round(shannon_entropy(url), 4)

    # Social-engineering keywords & TLD check
    suspicious_keyword_count = sum(1 for kw in SUSPICIOUS_KEYWORDS if kw in url_lower)
    has_suspicious_tld = 1 if any(hostname.endswith(tld) for tld in SUSPICIOUS_TLDS) else 0

    return {
        "url_length": url_len,
        "hostname_length": hostname_len,
        "path_length": path_len,
        "query_length": query_len,
        "count_dots": count_dots,
        "count_hyphens": count_hyphens,
        "count_at": count_at,
        "count_question": count_question,
        "count_percent": count_percent,
        "count_slash": count_slash,
        "count_equals": count_equals,
        "count_digits": count_digits,
        "count_special": count_special,
        "digit_ratio": round(digit_ratio, 4),
        "letter_ratio": round(letter_ratio, 4),
        "has_ip_address": has_ip_address,
        "subdomain_depth": subdomain_depth,
        "has_port": has_port,
        "is_shortener": is_shortener,
        "hostname_entropy": hostname_entropy,
        "url_entropy": url_entropy,
        "suspicious_keyword_count": suspicious_keyword_count,
        "has_suspicious_tld": has_suspicious_tld,
    }


def extract_feature_vector(raw_url: str) -> list:
    """Returns features strictly ordered according to FEATURE_NAMES."""
    feats = extract_features(raw_url)
    return [feats[name] for name in FEATURE_NAMES]


if __name__ == "__main__":
    # Quick sanity check + save feature order for Node.js later
    test_urls = [
        "https://www.google.com/search?q=machine+learning",
        "http://192.168.1.45:8080/login/verify-account?paypal=update",
        "signin.eby.de.zukruygxctzmmqi.civpro.co.za",
        "https://bit.ly/3xK9mZp",
    ]
    for u in test_urls:
        print(f"\nURL: {u}")
        print(extract_features(u))

    with open("feature_order.json", "w") as f:
        json.dump(FEATURE_NAMES, f, indent=2)
    print("\nSaved feature_order.json")